"""Unit checks for the design dependency planner; no product I/O or database calls."""
import copy
from pathlib import Path
import sys
import unittest

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from design import compile_design, dag_order, impact_plan, simulate, validate


class DependencyPolicyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest = compile_design()
        cls.cases = {c['id']:c for c in cls.manifest['cases']}

    def test_original_77_and_nine_new_flows_have_independent_business_cases(self):
        found = {c['flowId'] for c in self.manifest['cases'] if c['type']=='DOMAIN'}
        self.assertEqual(found, {f'FLOW-{n:03}' for n in range(1,87)})

    def test_independent_failure_does_not_propagate_logical_edges(self):
        result = simulate(self.manifest, failed=['TC-003-001'])['cases']
        self.assertEqual(result['TC-003-001']['status'], 'FAILED')
        for key in ['TC-004-001','TC-067-001','TC-011-001']:
            self.assertEqual(result[key]['status'], 'READY')

    def test_e2e_failure_blocks_only_hard_descendants_with_original_root(self):
        result = simulate(self.manifest, passed=['TC-E04-001'], failed=['TC-E04-002'])['cases']
        for i in range(3,10):
            row = result[f'TC-E04-{i:03}']
            self.assertEqual(row['status'], 'BLOCKED')
            self.assertEqual(row['rootCauses'], ['TC-E04-002'])
        self.assertEqual(result['TC-E05-001']['status'],'READY')
        self.assertEqual(result['TC-064-001']['status'],'READY')

    def test_missing_results_never_become_passed(self):
        result = simulate(self.manifest)
        self.assertNotIn('PASSED',result['summary'])
        self.assertEqual(result['cases']['TC-E04-001']['status'],'READY')
        self.assertEqual(result['cases']['TC-E04-002']['status'],'WAITING')

    def test_fixture_error_blocks_consumers_but_not_unrelated_case(self):
        result = simulate(self.manifest, fixture_errors=['FX-STOCK'])['cases']
        self.assertEqual(result['TC-036-001']['status'],'BLOCKED')
        self.assertEqual(result['TC-036-001']['rootCauses'],['FX-STOCK'])
        self.assertEqual(result['TC-005-001']['status'],'READY')

    def test_missing_dependency_rejected(self):
        with self.assertRaisesRegex(ValueError,'Missing dependencies'):
            dag_order({'A':['B']})

    def test_cycle_and_self_dependency_rejected(self):
        for graph in [{'A':['A']},{'A':['B'],'B':['A']}]:
            with self.subTest(graph=graph), self.assertRaises(ValueError):
                dag_order(graph)

    def test_hard_dependency_cannot_cross_scenario(self):
        bad = copy.deepcopy(self.manifest)
        row = next(c for c in bad['cases'] if c['id']=='TC-E04-002')
        row['requiresPass'] = ['TC-E05-001']
        with self.assertRaisesRegex(ValueError,'inside one scenario'):
            validate(bad)

    def test_independent_test_cannot_depend_on_another_test_execution(self):
        bad = copy.deepcopy(self.manifest)
        row = next(c for c in bad['cases'] if c['id']=='TC-067-001')
        row['requiresPass'] = ['TC-058-001']
        with self.assertRaisesRegex(ValueError,'Independent case'):
            validate(bad)

    def test_duplicate_case_and_false_automation_claim_rejected(self):
        duplicate = copy.deepcopy(self.manifest)
        duplicate['cases'].append(copy.deepcopy(duplicate['cases'][0]))
        with self.assertRaisesRegex(ValueError,'Duplicate'):
            validate(duplicate)
        bad = copy.deepcopy(self.manifest)
        bad['cases'][0]['executionStatus']='PASSED'
        with self.assertRaisesRegex(ValueError,'claim product test results'):
            validate(bad)

    def test_unknown_changed_source_selects_all(self):
        plan = impact_plan(self.manifest, changed=['new-module/unknown.ts'])
        self.assertEqual(len(plan['selectedFlows']),86)
        self.assertEqual(plan['selectedCaseCount'],len(self.manifest['cases']))

    def test_credit_change_selects_downstream_without_runtime_gating(self):
        plan = impact_plan(self.manifest, selected_flows=['FLOW-011'])
        for fid in ['FLOW-011','FLOW-038','FLOW-070','FLOW-074']:
            self.assertIn(fid,plan['selectedFlows'])
        self.assertEqual(self.cases['TC-070-001']['requiresPass'],[])
        ids = set(plan['caseIds'])
        for key in ids:
            self.assertTrue(set(self.cases[key]['requiresPass']) <= ids)

    def test_and_dependency_requires_all_prerequisites(self):
        cases = [{'id':'A','requiresPass':[],'fixtureClosure':[]},
                 {'id':'B','requiresPass':[],'fixtureClosure':[]},
                 {'id':'C','requiresPass':['A','B'],'fixtureClosure':[]}]
        sample = {'cases':cases,'fixtures':{}}
        state = simulate(sample,passed=['A'])['cases']['C']
        self.assertEqual(state['status'],'WAITING')
        state = simulate(sample,passed=['A'],failed=['B'])['cases']['C']
        self.assertEqual(state['status'],'BLOCKED')
        self.assertEqual(state['rootCauses'],['B'])
        state = simulate(sample,passed=['A','B'])['cases']['C']
        self.assertEqual(state['status'],'READY')
        state = simulate(sample,failed=['A','B'])['cases']['C']
        self.assertEqual(state['status'],'BLOCKED')
        self.assertEqual(state['rootCauses'],['A','B'])

    def test_failed_and_passed_inputs_must_respect_prerequisites(self):
        with self.assertRaises(ValueError):
            simulate(self.manifest, passed=['TC-E04-002'])
        with self.assertRaises(ValueError):
            simulate(self.manifest, failed=['TC-E04-002'])
        with self.assertRaises(ValueError):
            simulate(self.manifest, failed=['TC-003-001'],passed=['TC-003-001'])

    def test_all_http_declarations_have_contract_design_dataset(self):
        unique_ops = {(r['controller'],r['method'],r['path']) for r in self.manifest['apiTrace']}
        self.assertEqual(len(unique_ops),self.manifest['sourceCounts']['httpDeclarations'])
        for row in self.manifest['apiTrace']:
            self.assertEqual(self.cases[row['caseId']]['type'],'API_CONTRACT_PARAMETERIZED')
            self.assertTrue(row['requiresEndpointSpecificAdapter'])

    def test_supplement_missing_source_or_unknown_technique_is_rejected(self):
        for field, value, message in [('sourceRefs', ['missing-file.ts'], 'source ref'),
                                      ('designTechniques', ['MADE_UP'], 'design techniques')]:
            bad = copy.deepcopy(self.manifest)
            row = next(c for c in bad['cases'] if c['id'] == 'TC-023-101')
            row[field] = value
            with self.subTest(field=field), self.assertRaisesRegex(ValueError, message):
                validate(bad)

    def test_new_scenario_failure_blocks_only_its_own_remaining_steps(self):
        result = simulate(self.manifest, passed=['TC-E09-001'], failed=['TC-E09-002'])['cases']
        for key in ['TC-E09-003', 'TC-E09-004', 'TC-E09-005', 'TC-E09-006']:
            self.assertEqual(result[key]['status'], 'BLOCKED')
            self.assertEqual(result[key]['rootCauses'], ['TC-E09-002'])
        self.assertEqual(result['TC-E10-001']['status'], 'READY')
        self.assertEqual(result['TC-046-102']['status'], 'READY')

    def test_supplement_source_selects_case_and_entire_related_scenario(self):
        plan = impact_plan(self.manifest, changed=['packages/shared/src/messaging-quiet-hours.ts'])
        self.assertIn('TC-015-101', plan['caseIds'])
        self.assertIn('TC-E09-001', plan['caseIds'])
        self.assertIn('TC-E09-006', plan['caseIds'])
        self.assertFalse(any('Unknown source' in reason['reason'] for reason in plan['reasons']))

    def test_new_content_cases_are_design_only_and_independent(self):
        own_all = [c for c in self.manifest['cases'] if int(c['flowId'][-3:]) >= 78 and not c['scenarioId']]
        own_1212 = [c for c in own_all if c.get('reviewDate') != '16/12/2026']
        self.assertEqual(len(own_1212), 54)  # 45 domain cases + nine operation contracts from 12/12.
        self.assertEqual(len(own_all), 55)   # Includes TC-079-101 (16/12 Haravan/WP revoke).
        for case in own_all:
            self.assertEqual(case['requiresPass'],[])
            self.assertEqual(case['executionStatus'],'DESIGNED')
            self.assertEqual(case['automationStatus'],'NOT_IMPLEMENTED')
            self.assertTrue(case['fixtureClosure'])

    def test_ads_scenario_failure_blocks_its_descendants_only(self):
        state = simulate(self.manifest, passed=['TC-E16-001'], failed=['TC-E16-002'])['cases']
        for n in range(3,9):
            self.assertEqual(state[f'TC-E16-{n:03}']['status'],'BLOCKED')
            self.assertEqual(state[f'TC-E16-{n:03}']['rootCauses'],['TC-E16-002'])
        self.assertEqual(state['TC-E15-001']['status'],'READY')
        self.assertEqual(state['TC-085-002']['status'],'READY')

    def test_new_component_changes_select_known_content_flows(self):
        for source, required in [
            ('apps/web/src/components/content-seo/content-ai-workspace.tsx', {'FLOW-080','FLOW-081','FLOW-082','FLOW-083','FLOW-084'}),
            ('apps/web/src/components/content-marketing/content-ads-studio/content-ads-studio.tsx', {'FLOW-085','FLOW-086'}),
        ]:
            plan = impact_plan(self.manifest, changed=[source])
            self.assertTrue(required <= set(plan['selectedFlows']))
            self.assertFalse(any('Unknown source' in r['reason'] for r in plan['reasons']))

    def test_dec16_updated_shared_modules_resolve_targeted_flows_not_all_86(self):
        for source, expected_flow in [
            ('packages/shared/src/reporting-kpi-contract.ts', 'FLOW-059'),
            ('packages/shared/src/source-attribution.ts', 'FLOW-043'),
            ('packages/shared/src/admin-gifts.ts', 'FLOW-062'),
            ('packages/shared/src/workspace-readiness.ts', 'FLOW-007'),
            ('packages/shared/src/vertical-template-pack.ts', 'FLOW-025'),
            ('packages/shared/src/post-purchase-care.ts', 'FLOW-045'),
        ]:
            plan = impact_plan(self.manifest, changed=[source])
            self.assertIn(expected_flow, plan['selectedFlows'])
            self.assertLess(len(plan['selectedFlows']), 86)
            self.assertFalse(any('Unknown source' in r['reason'] for r in plan['reasons']))

    def test_dec16_supplemental_cases_present_and_design_only(self):
        added_dec16 = [c for c in self.manifest['cases'] if c.get('reviewDate') == '16/12/2026']
        self.assertEqual(len(added_dec16), 18)
        for case in added_dec16:
            self.assertEqual(case['requiresPass'], [])
            self.assertEqual(case['executionStatus'], 'DESIGNED')
            self.assertEqual(case['automationStatus'], 'NOT_IMPLEMENTED')
            self.assertTrue(case['sourceRefs'])

    def test_dec17_landing_page_supplements_and_impact_map(self):
        added_dec17 = [c for c in self.manifest['cases'] if c.get('reviewDate') == '17/12/2026']
        self.assertEqual(len(added_dec17), 11)
        for case in added_dec17:
            self.assertIn(case['flowId'], {'FLOW-023', 'FLOW-024', 'FLOW-026', 'FLOW-027'})
            self.assertEqual(case['requiresPass'], [])
            self.assertEqual(case['executionStatus'], 'DESIGNED')
            self.assertEqual(case['automationStatus'], 'NOT_IMPLEMENTED')
            self.assertTrue(case['sourceRefs'])
        for source, expected_flow in [
            ('apps/web/src/app/(app)/landing-pages/templates/layout.tsx', 'FLOW-023'),
            ('apps/web/src/app/p/[slug]/page.tsx', 'FLOW-027'),
            ('apps/web/src/app/api/landing-pages/revalidate/route.ts', 'FLOW-026'),
            ('apps/api/src/landing-pages/landing-page-platform-domain.ts', 'FLOW-026'),
        ]:
            plan = impact_plan(self.manifest, changed=[source])
            self.assertIn(expected_flow, plan['selectedFlows'])
            self.assertLess(len(plan['selectedFlows']), 86)
            self.assertFalse(any('Unknown source' in r['reason'] for r in plan['reasons']))


if __name__ == '__main__':
    unittest.main(verbosity=2)
