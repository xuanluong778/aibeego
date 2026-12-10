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

    def test_all_77_flows_have_independent_business_cases(self):
        found = {c['flowId'] for c in self.manifest['cases'] if c['type']=='DOMAIN'}
        self.assertEqual(found, {f'FLOW-{n:03}' for n in range(1,78)})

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
        self.assertEqual(len(plan['selectedFlows']),77)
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


if __name__ == '__main__':
    unittest.main(verbosity=2)
