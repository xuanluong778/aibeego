"""Generate/check designs and plan dependencies. Never executes product tests or writes a DB.

python review-code/Test-Design/tools/design.py build
python review-code/Test-Design/tools/design.py check
python review-code/Test-Design/tools/design.py plan --changed apps/api/src/work-management/work-access.ts
python review-code/Test-Design/tools/design.py simulate --failed TC-003-001 TC-E04-001
"""
from __future__ import annotations

import argparse
from collections import Counter, deque
import hashlib
import json
from pathlib import Path
import re
import runpy
import sys
from urllib.parse import quote, unquote

sys.dont_write_bytecode = True
from catalog import FLOW_CASES, FLOW_DEPENDENCIES
from fixtures import FIXTURES, FLOW_FIXTURES, SCENARIOS
from supplements import CASES as SUPPLEMENT_CASES, REVIEW_DATE, TECHNIQUES
import content_20261212 as content_extension

# Extend the catalog; keep all existing IDs and their execution status intact.
FLOW_CASES.update(content_extension.FLOW_CASES)
FLOW_DEPENDENCIES.update(content_extension.FLOW_DEPENDENCIES)
FIXTURES.update(content_extension.FIXTURES)
FLOW_FIXTURES.update(content_extension.FLOW_FIXTURES)
SCENARIOS.update(content_extension.SCENARIOS)
REVIEW_DATE = '17/12/2026'

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
sys.dont_write_bytecode = True
BASE = Path(__file__).resolve().parents[1]
ROOT = BASE.parents[1]
FLOW = ROOT / 'review-code/Flow'
DATE = REVIEW_DATE


def dag_order(graph):
    """Dependencies precede consumers. Reject missing refs/self edges/cycles."""
    refs = set(graph)
    reverse = {key: [] for key in graph}
    degree = {}
    for key, parents in graph.items():
        if len(parents) != len(set(parents)):
            raise ValueError('Duplicate dependency: ' + key)
        if key in parents:
            raise ValueError('Self dependency: ' + key)
        if set(parents) - refs:
            raise ValueError(f'Missing dependencies in {key}: {set(parents)-refs}')
        degree[key] = len(parents)
        for parent in parents:
            reverse[parent].append(key)
    ready = deque(sorted(key for key, count in degree.items() if not count))
    order = []
    while ready:
        key = ready.popleft()
        order.append(key)
        for consumer in sorted(reverse[key]):
            degree[consumer] -= 1
            if degree[consumer] == 0:
                ready.append(consumer)
    if len(order) != len(graph):
        raise ValueError('Cycle: ' + ', '.join(sorted(k for k, n in degree.items() if n)))
    return order


def fixture_closure(ids):
    found = set()
    def add(key):
        if key not in FIXTURES:
            raise ValueError('Unknown fixture: ' + key)
        if key not in found:
            found.add(key)
            for parent in FIXTURES[key][0]:
                add(parent)
    for key in ids:
        add(key)
    order = dag_order({key: value[0] for key, value in FIXTURES.items()})
    return [key for key in order if key in found]


def source_inventory():
    inventory = runpy.run_path(str(FLOW / 'tools/sync-coverage.py'))
    return inventory['endpoints'](), inventory['pages'](), inventory['workers']()


def flow_records():
    records = {}
    for path in sorted(FLOW.glob('FLOW-*.md')):
        n = int(path.name[5:8])
        body = path.read_text(encoding='utf-8-sig')
        if n in records:
            raise ValueError('Duplicate Flow ID')
        records[n] = {'id': f'FLOW-{n:03}', 'number': n,
                      'title': body.splitlines()[0].split('] ', 1)[1],
                      'sourceFlow': path.relative_to(ROOT).as_posix(),
                      'sourceHash': hashlib.sha256(body.encode()).hexdigest(),
                      'designFile': f'flows/TD-{path.name[5:]}'}
    if set(records) != set(FLOW_CASES) or set(records) != set(FLOW_FIXTURES) or set(records) != set(FLOW_DEPENDENCIES):
        raise ValueError('Flow catalog/fixtures/dependencies do not match source Flows')
    return records


def case_priority(n, text):
    p0 = ['tenant', 'quyền', 'tiền', 'credit', 'signature', 'token', 'trùng', 'đồng thời',
          'ledger', 'ssrf', 'ngân sách', 'khóa', 'thu hồi', 'snapshot', 'phụ thuộc']
    return 'P0' if n in [9, 11, 12, 35, 36, 37, 53, 65, 67, 75] or any(k in text.lower() for k in p0) else 'P1'


def make_case(case_id, flow, title, given, steps, expected, fixtures, logical=None,
              requires=None, scenario=None, exports=None, case_type='DOMAIN'):
    return {
        'id': case_id, 'flowId': f'FLOW-{flow:03}', 'title': title,
        'type': case_type, 'priority': case_priority(flow, title + ' ' + given + ' ' + (' '.join(expected) if isinstance(expected,list) else expected)),
        'layer': 'E2E' if scenario or flow in [24, 27] else 'INTEGRATION',
        'automationStatus': 'NOT_IMPLEMENTED', 'executionStatus': 'DESIGNED',
        'given': given, 'steps': steps if isinstance(steps, list) else [steps],
        'expected': expected if isinstance(expected, list) else [expected],
        'fixtures': fixtures, 'fixtureClosure': fixture_closure(fixtures),
        'logicalDependsOn': logical or [], 'requiresPass': requires or [],
        'scenarioId': scenario,
        'isolation': {'scope': 'SCENARIO' if scenario else 'CASE',
                      'key': 'runId/workerId/' + (scenario or case_id) + '/attempt',
                      'mutableSharedAcrossCases': bool(scenario),
                      'consumesTestOutputs': requires or []},
        'exports': exports or [],
        'cleanup': 'Cuối scenario: dừng/drain job và dọn namespace; không dùng lại artifact ở retry giữa chuỗi.' if scenario
                   else 'finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.',
        'onPrerequisiteFailure': 'BLOCKED_WITH_ROOT_CAUSE',
        'onLogicalDependencyFailure': 'RUN_WITH_OWN_FIXTURES',
        'onAssertionFailure': 'FAILED_KEEP_EVIDENCE',
    }


def compile_design():
    flows = flow_records()
    apis, pages, workers = source_inventory()
    cases = []
    api_rows = []
    for n, block in sorted(FLOW_CASES.items()):
        for line in block.strip().splitlines():
            parts = [part.strip() for part in line.split('|')]
            if len(parts) != 5:
                raise ValueError(f'FLOW-{n:03}: bad catalog row {line}')
            local_id, title, given, action, expected = parts
            if not re.fullmatch(r'\d{3}', local_id) or local_id == '900':
                raise ValueError('Invalid/reserved case ID: ' + local_id)
            key = f'TC-{n:03}-{local_id}'
            logical = [f'TC-{parent:03}-001' for parent in FLOW_DEPENDENCIES[n]] if local_id == '001' else [f'TC-{n:03}-001']
            cases.append(make_case(key, n, title, given,
                                  ['Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.', action,
                                   'Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.'],
                                  [expected, 'Không thay đổi records, ví, queue, file, cache hoặc session của context khác.'],
                                  FLOW_FIXTURES[n], logical=logical))
        own_api = [row for row in apis if n in row['flows']]
        if own_api:
            key = f'TC-{n:03}-900'
            case = make_case(key, n, 'Contract API theo từng operation ở Flow (tham số hóa)',
                'Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.',
                ['Với từng dataset, đọc handler/controller và khóa oracle cụ thể: status, DTO, state transition, quyền, response và side effect; không chấp nhận tập 2xx/4xx tùy ý.',
                 'Dựng fixture riêng ở đúng prestate. Gửi đúng method/path với actor/body/query/headers phù hợp; callback dùng chữ ký/secret test, không ép JWT cho API public.',
                 'Chạy biến thể hợp lệ và input bất hợp lệ theo DTO, thiếu/sai danh tính hoặc chữ ký tại nơi áp dụng; tham chiếu case nghiệp vụ trong file này cho nhánh sâu.',
                 'Đối chiếu schema/status/quyền và dữ liệu lưu/ledger/job/file/redirect/stream tương ứng; GET có lazy refresh phải kiểm tra side effect được tài liệu hóa.'],
                ['Response, status và thay đổi trạng thái khớp contract được khóa từ source cho đúng operation; không coi request không crash là PASS.',
                 'Tham số ID/query/body không đọc/ghi chéo tenant; public/callback không lộ secret và không dùng quyền client tự khai.',
                 'Input bị từ chối không tạo side effect nghiệp vụ trái thiết kế; mỗi biến thể có namespace riêng và cleanup riêng.'],
                FLOW_FIXTURES[n], logical=[f'TC-{n:03}-001'], case_type='API_CONTRACT_PARAMETERIZED')
            case['datasets'] = []
            for row in own_api:
                signature = f"{row['source'].relative_to(ROOT).as_posix()}:{row['verb']}:{row['path']}"
                dataset = {'id': 'OP-' + hashlib.sha256(signature.encode()).hexdigest()[:12],
                           'method': row['verb'], 'path': row['path'],
                           'controller': row['source'].relative_to(ROOT).as_posix(), 'line': row['line'],
                           'variants': ['VALID_CONTRACT', 'INVALID_INPUT_WHERE_APPLICABLE', 'ACCESS_OR_SIGNATURE_WHERE_APPLICABLE'],
                           'requiresEndpointSpecificAdapter': True,
                           'oracleAuthority': 'Handler DTO/guards/service/state rules at source, plus business assertions in this Flow.'}
                case['datasets'].append(dataset)
                api_rows.append({**dataset, 'caseId': key, 'flowId': f'FLOW-{n:03}'})
            cases.append(case)
    for spec in SUPPLEMENT_CASES:
        n = spec['flow']
        case = make_case(f'TC-{n:03}-{spec["localId"]}', n, spec['title'], spec['given'],
                         ['Dựng fixture riêng và snapshot response/state/side effect trước hành động.',
                          spec['action'], 'Đối chiếu oracle độc lập và giữ evidence trước cleanup.'],
                         [spec['expected'], 'Không thay đổi dữ liệu hoặc side effect của context khác.'],
                         FLOW_FIXTURES[n], logical=[f'TC-{n:03}-001'])
        for key in ['layer', 'priority', 'designTechniques', 'sourceRefs', 'reviewDate']:
            case[key] = spec[key]
        cases.append(case)
    for scenario_id, (title, fixtures, steps) in sorted(SCENARIOS.items()):
        previous = None
        for index, (flow, step_title, action, expected, exports) in enumerate(steps, 1):
            key = f'TC-{scenario_id}-{index:03}'
            requires = [previous] if previous else []
            # Explicit AND dependency: reporting requires both the accepted membership and approved task.
            if scenario_id == 'E04' and index == len(steps):
                requires = ['TC-E04-003', previous]
            cases.append(make_case(key, flow, step_title,
                                  ('Context scenario mới và fixture baseline đã sẵn sàng.' if not previous else
                                   'Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.'),
                                  [action, 'Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.'],
                                  [expected, 'Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.'],
                                  fixtures, logical=[f'TC-{flow:03}-001'], requires=requires,
                                  scenario=scenario_id, exports=exports, case_type='E2E_STEP'))
            previous = key
    source_map = {}
    for row in apis + pages + workers:
        rel = row['source'].relative_to(ROOT).as_posix()
        source_map.setdefault(rel, set()).update(f'FLOW-{n:03}' for n in row['flows'])
        # API service/helper changes in a controller's module conservatively select its Flow group.
        if rel.startswith('apps/api/src/'):
            prefix = '/'.join(rel.split('/')[:4]) + '/'
            source_map.setdefault(prefix, set()).update(f'FLOW-{n:03}' for n in row['flows'])
    for case in cases:
        for rel in case.get('sourceRefs', []):
            source_map.setdefault(rel, set()).add(case['flowId'])
    source_map.update({
        'packages/database/': {f'FLOW-{n:03}' for n in flows},
        'apps/api/src/common/': {f'FLOW-{n:03}' for n in flows},
        'apps/web/src/lib/': {f'FLOW-{n:03}' for n in flows},
        'apps/web/src/components/work-management/': {f'FLOW-{n:03}' for n in [57,58,*range(64,76)]},
        'apps/web/src/components/landing-pages/': {f'FLOW-{n:03}' for n in [23,24,25,26,27,61]},
        'apps/web/src/app/(app)/landing-pages/': {f'FLOW-{n:03}' for n in [23,24,26,61]},
        'apps/web/src/app/p/': {'FLOW-026','FLOW-027'},
        'apps/web/src/app/api/landing-pages/revalidate/route.ts': {'FLOW-026'},
        'apps/web/src/lib/landing-page-public-api.ts': {'FLOW-026','FLOW-027'},
        'apps/api/src/landing-pages/landing-page-chatbot': {'FLOW-024','FLOW-027'},
        'apps/api/src/landing-pages/landing-page-platform-domain.ts': {'FLOW-026'},
        'apps/api/src/landing-pages/landing-page-domain-manager.ts': {'FLOW-026','FLOW-027'},
        'apps/api/src/landing-pages/landing-page-public-cache.service.ts': {'FLOW-026'},
        'apps/web/src/components/finance/': {'FLOW-033','FLOW-059'},
        'apps/web/src/components/marketing-autopilot/': {'FLOW-042'},
        'apps/web/src/components/funnel/': {'FLOW-025','FLOW-028','FLOW-030'},
        'apps/web/src/components/business-goals/': {'FLOW-060'},
        'packages/shared/src/credit': {'FLOW-010','FLOW-011','FLOW-012','FLOW-070'},
        'packages/shared/src/marketing-autopilot': {'FLOW-042'},
        'packages/shared/src/customer-classification': {'FLOW-028'},
        'packages/shared/src/content-': {'FLOW-038','FLOW-039'},
        'packages/shared/src/transaction-': {'FLOW-030','FLOW-033','FLOW-045','FLOW-059'},
        'packages/shared/src/quote-followup': {'FLOW-030','FLOW-045'},
        'packages/shared/src/post-purchase-care.ts': {'FLOW-045'},
        'packages/shared/src/reporting-kpi-contract.ts': {'FLOW-059','FLOW-061'},
        'packages/shared/src/source-attribution.ts': {'FLOW-043','FLOW-061'},
        'packages/shared/src/sales-report-time.ts': {'FLOW-034','FLOW-059','FLOW-061'},
        'packages/shared/src/workspace-readiness.ts': {'FLOW-007','FLOW-042'},
        'packages/shared/src/vertical-template-pack.ts': {'FLOW-007','FLOW-025','FLOW-045'},
        'packages/shared/src/admin-gifts.ts': {'FLOW-062'},
        'packages/shared/src/landing-page-': {'FLOW-023','FLOW-024','FLOW-026','FLOW-027'},
        'packages/shared/src/funnel-': {'FLOW-025'},
        'packages/shared/src/google-ads-': {'FLOW-041'},
        'packages/shared/src/business-goal-planner.ts': {'FLOW-060'},
        'packages/shared/src/work-collaboration-policy.ts': {'FLOW-057','FLOW-065','FLOW-066'},
        'apps/web/src/components/content-seo/': {f'FLOW-{n:03}' for n in range(80,85)},
        'apps/web/src/components/seo-settings/': {'FLOW-078','FLOW-079','FLOW-084'},
        'apps/web/src/components/content-marketing/content-ads-studio/': {'FLOW-085','FLOW-086'},
    })
    fixture_records = {key: {'id': key, 'requiresFixtures': value[0], 'scope': value[1],
                             'contents': value[2], 'readiness': value[3], 'cleanup': value[4]}
                       for key, value in sorted(FIXTURES.items())}
    manifest = {'version': 1, 'designDate': DATE, 'initialDesignDate': '03/12/2026',
                'scope': f'{len(flows)} source Flows; design and planning only, no product test execution',
                'coverageClaim': 'DESIGN_TRACE_NOT_PROOF_OF_EXECUTED_BRANCH_COVERAGE',
                'flows': list(flows.values()), 'fixtures': fixture_records,
                'designTechniques': TECHNIQUES,
                'cases': cases, 'apiTrace': api_rows,
                'sourceImpactMap': {key: sorted(value) for key, value in sorted(source_map.items())},
                'scenarioTitles': {key: value[0] for key, value in SCENARIOS.items()},
                'sourceCounts': {'httpDeclarations': len(apis), 'pagesAndNextRoutes': len(pages),
                                 'backgroundAndSharedFiles': len(workers)}}
    validate(manifest)
    return manifest


def validate(manifest):
    cases = manifest['cases']
    by_id = {c['id']: c for c in cases}
    if len(by_id) != len(cases):
        raise ValueError('Duplicate test case ID')
    flow_ids = {f['id'] for f in manifest['flows']}
    if flow_ids != {f'FLOW-{n:03}' for n in FLOW_CASES}:
        raise ValueError('Expected all catalog Flows, including the Content SEO / Ads extension')
    for case in cases:
        if case['flowId'] not in flow_ids or not case['given'] or not case['steps'] or not case['expected']:
            raise ValueError('Incomplete case: ' + case['id'])
        if case['requiresPass'] and not case['scenarioId']:
            raise ValueError('Independent case cannot consume another test: ' + case['id'])
        for parent in case['requiresPass']:
            if parent not in by_id or by_id[parent]['scenarioId'] != case['scenarioId']:
                raise ValueError('Hard dependency must remain inside one scenario: ' + case['id'])
        if not case['scenarioId'] and (case['exports'] or case['isolation']['mutableSharedAcrossCases']):
            raise ValueError('Independent case leaks shared outputs: ' + case['id'])
        if case['automationStatus'] != 'NOT_IMPLEMENTED' or case['executionStatus'] != 'DESIGNED':
            raise ValueError('Do not claim product test results in a design manifest')
        fixture_closure(case['fixtures'])
        if 'reviewDate' in case:
            if not re.fullmatch(r'TC-\d{3}-[1-8]\d{2}', case['id']):
                raise ValueError('Invalid supplemental case ID: ' + case['id'])
            techniques = case.get('designTechniques', [])
            if not techniques or len(techniques) != len(set(techniques)) or set(techniques) - set(TECHNIQUES):
                raise ValueError('Invalid design techniques: ' + case['id'])
            if not case.get('sourceRefs'):
                raise ValueError('Supplement missing source refs: ' + case['id'])
            for source in case['sourceRefs']:
                path = (ROOT / source).resolve()
                if not path.is_relative_to(ROOT) or not path.is_file():
                    raise ValueError('Missing/invalid source ref: ' + source)
    dag_order({c['id']: c['logicalDependsOn'] for c in cases})
    dag_order({c['id']: c['requiresPass'] for c in cases})
    dag_order({c['id']: sorted(set(c['logicalDependsOn'] + c['requiresPass'])) for c in cases})
    for flow in flow_ids:
        if not any(c['flowId'] == flow and c['type'] == 'DOMAIN' for c in cases):
            raise ValueError('Flow without domain cases: ' + flow)
    for row in manifest['apiTrace']:
        if row['caseId'] not in by_id or by_id[row['caseId']]['flowId'] != row['flowId']:
            raise ValueError('API mapping missing case')


def simulate(manifest, failed=(), passed=(), fixture_errors=()):
    """Only simulate states; unknown tests remain READY/WAITING, never invented PASSED."""
    by_id = {c['id']: c for c in manifest['cases']}
    failed, passed, fixture_errors = set(failed), set(passed), set(fixture_errors)
    if failed & passed:
        raise ValueError('One case cannot be both failed and passed')
    if (failed | passed) - by_id.keys():
        raise ValueError('Unknown case in simulation')
    if fixture_errors - manifest['fixtures'].keys():
        raise ValueError('Unknown fixture in simulation')
    result = {}
    order = dag_order({key: value['requiresPass'] for key, value in by_id.items()})
    for key in order:
        case = by_id[key]
        broken_fixtures = sorted(fixture_errors & set(case['fixtureClosure']))
        hard_blockers = [p for p in case['requiresPass'] if result[p]['status'] in ['FAILED','BLOCKED']]
        unknown = [p for p in case['requiresPass'] if result[p]['status'] != 'PASSED']
        if key in failed:
            if unknown:
                raise ValueError('FAILED input inconsistent with unresolved hard prerequisites: ' + key)
            record = {'status':'FAILED','blockedBy':[],'rootCauses':[key]}
        elif key in passed:
            if broken_fixtures or unknown:
                raise ValueError('PASSED input inconsistent with failed/unresolved prerequisites: ' + key)
            record = {'status':'PASSED','blockedBy':[],'rootCauses':[]}
        elif broken_fixtures or hard_blockers:
            roots = set(broken_fixtures)
            for parent in hard_blockers:
                roots.update(result[parent]['rootCauses'])
            record = {'status':'BLOCKED','blockedBy':sorted(set(broken_fixtures + hard_blockers)),
                      'rootCauses':sorted(roots)}
        elif unknown:
            record = {'status':'WAITING','blockedBy':unknown,'rootCauses':[]}
        else:
            record = {'status':'READY','blockedBy':[],'rootCauses':[]}
        result[key] = record
    return {'simulationOnly': True, 'productTestsExecuted': False,
            'summary': dict(sorted(Counter(r['status'] for r in result.values()).items())), 'cases':result}


def impact_plan(manifest, changed=(), selected_flows=()):
    all_flows = {f['id'] for f in manifest['flows']}
    direct = set(selected_flows)
    reasons = []
    for raw in changed:
        path = raw.replace('\\','/')
        root_prefix = ROOT.as_posix().rstrip('/') + '/'
        if path.lower().startswith(root_prefix.lower()):
            path = path[len(root_prefix):]
        path = path.removeprefix('./')
        matches = [
            v for k, v in manifest['sourceImpactMap'].items()
            if path == k or (not k.endswith(('.ts', '.tsx', '.py', '.cjs', '.js')) and path.startswith(k))
        ]
        if matches:
            ids = set().union(*(set(m) for m in matches))
            direct.update(ids)
            reasons.append({'path':path,'reason':'Mapped source/module; include logical downstream regression','flows':sorted(ids)})
        else:
            direct.update(all_flows)
            reasons.append({'path':path,'reason':'Unknown source path: conservatively select all Flows','flows':sorted(all_flows)})
    if not changed and not selected_flows:
        direct = all_flows
    if direct - all_flows:
        raise ValueError('Unknown Flow selection')
    by_id = {c['id']:c for c in manifest['cases']}
    selected = {c['id'] for c in manifest['cases'] if c['flowId'] in direct}
    while True:
        before = set(selected)
        for case in manifest['cases']:
            if set(case['logicalDependsOn']) & selected:
                selected.add(case['id'])
        # A selected E2E step means run its complete isolated scenario from the beginning.
        scenarios = {by_id[key]['scenarioId'] for key in selected if by_id[key]['scenarioId']}
        selected.update(c['id'] for c in manifest['cases'] if c['scenarioId'] in scenarios)
        if before == selected:
            break
    order = dag_order({key: by_id[key]['requiresPass'] for key in selected})
    return {'planningOnly': True, 'productTestsExecuted': False, 'directFlows':sorted(direct),
            'selectedFlows':sorted({by_id[k]['flowId'] for k in selected}),
            'selectedCaseCount':len(selected), 'caseIds':order, 'reasons':reasons,
            'note':'Logical dependencies expand selection, not runtime failure propagation. Source impact is conservative guidance, not a complete import/call graph.'}


def md_link(label, path):
    return f'[{label}]({quote(path, safe="/#-_.")})'


def render(manifest):
    flows = {f['id']:f for f in manifest['flows']}
    cases = manifest['cases']
    by_id = {c['id']:c for c in cases}
    def case_link(key, location='root'):
        target = 'SCENARIOS.md' if by_id[key]['scenarioId'] else flows[by_id[key]['flowId']]['designFile']
        if location == 'flow': target = '../' + target
        return f'[{key}]({target}#{key.lower()})'
    def deps(values, location='root'):
        return ', '.join(case_link(key,location) for key in values) if values else 'Không ([])'
    generated = {}
    domain_count = sum(c['type']=='DOMAIN' for c in cases)
    contracts = sum(c['type']=='API_CONTRACT_PARAMETERIZED' for c in cases)
    scenario_steps = sum(c['type']=='E2E_STEP' for c in cases)
    for flow_id, flow in sorted(flows.items()):
        own = sorted((c for c in cases if c['flowId']==flow_id and not c['scenarioId']), key=lambda c: c['id'])
        scenario_own = [c for c in cases if c['flowId']==flow_id and c['scenarioId']]
        lines = [f'# Test design {flow_id}: {flow["title"]}', '',
                 f'> Thiết kế {DATE}. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.', '',
                 md_link('Flow nguồn', '../../Flow/' + Path(flow['sourceFlow']).name) + ' · '
                 + '[Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)', '',
                 '## Phạm vi và điều kiện chung', '',
                 'Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. '
                 'Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.', '',
                 '**Fixture trực tiếp**: ' + ', '.join(f'`{x}`' for x in FLOW_FIXTURES[flow['number']]) + '.', '',
                 'Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. '
                 'Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. '
                 'Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.', '',
                 '## Danh sách test case', '', '| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |',
                 '| --- | --- | --- | --- | --- |']
        for case in own:
            lines.append(f'| {case_link(case["id"],"flow")} | {case["priority"]} | {case["title"]} | {deps(case["logicalDependsOn"],"flow")} | {deps(case["requiresPass"],"flow")} |')
        for case in own:
            lines += ['', f'<a id="{case["id"].lower()}"></a>', '', f'## {case["id"]} — {case["title"]}', '',
                      f'- **Phụ thuộc nghiệp vụ**: {deps(case["logicalDependsOn"],"flow")}.',
                      '- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).',
                      '- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.',
                      f'- **Mức/lớp**: {case["priority"]} / {case["layer"]}; {case["type"]}.',
                      f'- **Given / dữ liệu đầu vào**: {case["given"]}',
                      f'- **Fixture đã resolve theo thứ tự dựng**: {", ".join(case["fixtureClosure"])}.',
                      f'- **Isolation**: `{case["isolation"]["key"]}`; không truyền artifact sang case khác.']
            if case.get('designTechniques'):
                lines += ['- **Kỹ thuật thiết kế**: ' + ', '.join(f'{key} ({TECHNIQUES[key]})' for key in case['designTechniques']) + '.',
                          '- **Nguồn đối chiếu**: ' + ', '.join(md_link(source, '../../../' + source) for source in case['sourceRefs']) + '.',
                          '- **Mốc bổ sung**: ' + case['reviewDate'] + '; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.']
            lines += ['', '**Các bước**:', '']
            lines += [f'{i}. {step}' for i, step in enumerate(case['steps'],1)]
            lines += ['', '**Expected / oracle**:', ''] + ['- ' + x for x in case['expected']]
            lines += ['', '**Cleanup**: ' + case['cleanup'], '',
                      '**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.']
            if case.get('datasets'):
                lines += ['', '**Dataset operation**: mỗi hàng và mỗi biến thể là một invocation độc lập (`caseId/operationId/variant/attempt`). '
                          'Adapter endpoint-specific phải khóa payload và oracle cụ thể từ source trước khi đánh dấu case đã tự động hóa. '
                          'Các hàng dưới là thiết kế tham số hóa, không phải bằng chứng đã chạy hết endpoint.', '',
                          '| Dataset | Method / URL | Oracle/source |', '| --- | --- | --- |']
                for row in case['datasets']:
                    lines.append(f'| `{row["id"]}` | `{row["method"]} {row["path"]}` | '
                                 + md_link(row['controller'], '../../../' + row['controller']) + f' (dòng {row["line"]}) |')
        lines += ['', '## Case E2E liên quan (có phụ thuộc thực thi)', '']
        if scenario_own:
            lines += ['| Case | requiresPass (AND) | Nếu prerequisite thất bại |', '| --- | --- | --- |']
            for case in scenario_own:
                lines.append(f'| {case_link(case["id"],"flow")} | {deps(case["requiresPass"],"flow")} | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |')
        else:
            lines += ['Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.']
        generated[BASE / flow['designFile']] = '\n'.join(lines) + '\n'
    lines = ['# Fixture catalog và thứ tự dựng', '', f'> Thiết kế {DATE}; factory hợp đồng, chưa phải code seed/database.', '',
             'Dựng theo DAG dưới đây cho chính case/scenario. A/B là hai tenant **riêng của context**, không phải tài khoản dùng chung toàn bộ suite. '
             'Namespace và teardown theo [EXECUTION-POLICY](./EXECUTION-POLICY.md).', '',
             '| Fixture | Phụ thuộc fixture (AND) | Scope |', '| --- | --- | --- |']
    for key in fixture_closure(list(FIXTURES)):
        value = manifest['fixtures'][key]
        lines.append(f'| [{key}](#{key.lower()}) | {", ".join(value["requiresFixtures"]) or "Không"} | {value["scope"]} |')
    for key, value in manifest['fixtures'].items():
        lines += ['', f'<a id="{key.lower()}"></a>', '', f'## {key}', '',
                  '**Phụ thuộc**: ' + (', '.join(value['requiresFixtures']) or 'Không') + '.', '',
                  '**Dữ liệu**: ' + value['contents'], '', '**assertReady**: ' + value['readiness'], '',
                  '**Cleanup**: ' + value['cleanup']]
    lines += ['', '## Quy tắc lỗi fixture', '',
              'Một lỗi FX-CREDIT trong context của TC-070-001 chỉ block invocation đó. Lỗi của một instance fixture không được đánh dấu cùng loại fixture đã hỏng toàn suite. '
              'Chỉ lỗi shared DB/schema thực sự được xác nhận mới block mọi consumer của instance đó. CLI `--fixture-error` mô phỏng outage toàn loại để kiểm tra chính sách, không phải cách bắt buộc báo mọi lỗi local.', '',
              'Giá tiền/ngày/role/quota thay đổi phải ghi seed recipe version. Khi case muốn thử chính schema/auth/provider, dựng đối tượng tiền điều kiện qua lớp thấp hơn độc lập; không thay sản phẩm bằng mock ở layer đang kiểm thử.']
    generated[BASE / 'FIXTURES.md'] = '\n'.join(lines) + '\n'
    lines = ['# E2E scenarios và phụ thuộc thực thi', '',
             '> DESIGNED / NOT_IMPLEMENTED. Mỗi scenario có context riêng; mọi requiresPass là AND. Chuỗi chỉ minh họa các đường kinh doanh quan trọng, không thay case độc lập.', '',
             'Khi một bước FAILED, các hậu duệ requiresPass BLOCKED, giữ root cause. Các scenario khác và case độc lập vẫn chạy. '
             'Retry từ đầu scenario với namespace/attempt mới; không dùng lại dữ liệu chuỗi lỗi.', '']
    for sid, title in manifest['scenarioTitles'].items():
        own = [c for c in cases if c['scenarioId']==sid]
        lines += [f'<a id="scenario-{sid.lower()}"></a>', '', f'## {sid}: {title}', '', '```mermaid', 'flowchart LR']
        for case in own:
            node = case['id'].replace('-','_')
            lines.append(f'  {node}["{case["id"]}"]')
            for parent in case['requiresPass']:
                lines.append(f'  {parent.replace("-","_")} --> {node}')
        lines += ['```', '', '| Case | Flow | Phụ thuộc nghiệp vụ | requiresPass |', '| --- | --- | --- | --- |']
        for case in own:
            lines.append(f'| {case_link(case["id"])} | {case["flowId"]} | {deps(case["logicalDependsOn"])} | {deps(case["requiresPass"])} |')
        for case in own:
            lines += ['', f'<a id="{case["id"].lower()}"></a>', '', f'### {case["id"]}: {case["title"]}', '',
                      '**Phụ thuộc nghiệp vụ**: ' + deps(case['logicalDependsOn']) + '.', '',
                      '**Phụ thuộc thực thi**: ' + deps(case['requiresPass']) + '.', '',
                      '**Given**: ' + case['given'], '', '**Fixture**: ' + ', '.join(case['fixtures']) + '.', '',
                      '**Isolation**: `' + case['isolation']['key'] + '`.', '', '**Bước**:', '']
            lines += [f'{i}. {s}' for i,s in enumerate(case['steps'],1)]
            lines += ['', '**Expected**:', ''] + ['- ' + s for s in case['expected']]
            lines += ['', '**Artifact xuất trong scenario**: ' + (', '.join(case['exports']) or 'Không') + '.', '',
                      '**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. '
                      'Không ghi một failure nghiệp vụ mới cho bước chưa chạy.']
    generated[BASE / 'SCENARIOS.md'] = '\n'.join(lines) + '\n'
    lines = [f'# Flow test case cho {len(flows)} Flow nghiệp vụ', '', f'> Rà soát {DATE}. DESIGNED / NOT_IMPLEMENTED; chưa chạy các case sản phẩm.', '',
             'Đọc điều kiện Flow → chọn case độc lập hoặc scenario → dựng fixture → thực hiện → đối chiếu oracle → lưu evidence → cleanup. '
             'Số Flow không phải thứ tự bắt buộc; chỉ requiresPass trong scenario tạo quan hệ thực thi.', '',
             '```mermaid', 'flowchart TD',
             '  S[Chọn case và phạm vi] --> F[Dựng fixture riêng]',
             '  F --> R{assertReady đạt?}', '  R -->|Không| B[BLOCKED và lỗi setup]',
             '  R -->|Có| A[Thực hiện hành động]', '  A --> O{Response và side effect đúng?}',
             '  O -->|Có| P[PASSED với evidence]', '  O -->|Không| E[FAILED với evidence]',
             '  P --> C[Cleanup đúng namespace]', '  E --> C', '  B --> C', '```', '',
             '## Chuỗi E2E được thiết kế', '', '| Scenario | Flow nghiệp vụ theo chuỗi | Số bước |', '| --- | --- | --- |']
    for sid, title in manifest['scenarioTitles'].items():
        own = [c for c in cases if c['scenarioId'] == sid]
        sequence = ' → '.join(c['flowId'].removeprefix('FLOW-') for c in own)
        lines.append(f'| [{sid}: {title}](../Test-Design/SCENARIOS.md#scenario-{sid.lower()}) | {sequence} | {len(own)} |')
    lines += ['', '## Tra cứu từng Flow', '',
              'Cột bổ sung chỉ đếm case mới đợt 10/12; cột case độc lập gồm cả nghiệp vụ và contract tham số hóa. '
              'Một case contract có nhiều dataset, không được cộng dataset thành số case sản phẩm đã chạy.', '',
              '| Flow nguồn | Test design | Case độc lập | Case mới đợt này | Scenario liên quan |', '| --- | --- | --- | --- | --- |']
    for fid, flow in sorted(flows.items()):
        own = [c for c in cases if c['flowId'] == fid]
        independent = sum(not c['scenarioId'] for c in own)
        added = sum(bool(c.get('reviewDate')) for c in own)
        scenarios = ', '.join(f'[{sid}](../Test-Design/SCENARIOS.md#scenario-{sid.lower()})'
                              for sid in sorted({c['scenarioId'] for c in own if c['scenarioId']})) or 'Case độc lập'
        lines.append(f'| [{fid}](./{Path(flow["sourceFlow"]).name}) | [TD-{flow["number"]:03}](../Test-Design/{flow["designFile"]}) | {independent} | {added} | {scenarios} |')
    lines += ['', '[Bảng quyết định và dữ liệu biên](../Test-Design/DESIGN-MATRICES.md) · '
              '[Rà soát và phần bổ sung](../Test-Design/REVIEW-2026-12-10.md) · '
              '[Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md)', '',
              'Không có scenario riêng không đồng nghĩa đã phủ E2E hoặc không cần E2E; các case độc lập vẫn là regression chính. '
              'Lỗi assertion thật giữ FAILED; chỉ hậu duệ requiresPass mất điều kiện mới BLOCKED.']
    generated[FLOW / 'TEST-CASE-FLOWS.md'] = '\n'.join(lines) + '\n'
    lines = ['# Ma trận phụ thuộc test case', '',
             '`logicalDependsOn` dùng để chọn regression, không truyền kết quả/dữ liệu. `requiresPass` là phụ thuộc thực thi cứng; consumer BLOCKED khi prerequisite FAILED/BLOCKED. '
             'Fixture/prestate chi tiết ở file case. Tất cả graph đã được kiểm tra không cycle/missing reference.', '',
             '| Test case | Loại | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi (AND) | Isolation |', '| --- | --- | --- | --- | --- |']
    for case in cases:
        lines.append(f'| {case_link(case["id"])} | {case["type"]} | {deps(case["logicalDependsOn"])} | {deps(case["requiresPass"])} | {case["scenarioId"] or "CASE riêng"} |')
    generated[BASE / 'DEPENDENCIES.md'] = '\n'.join(lines) + '\n'
    lines = ['# Traceability API → test design', '',
             f'> Source snapshot {DATE}: {manifest["sourceCounts"]["httpDeclarations"]} khai báo HTTP. '
             'Một operation có thể tham chiếu nhiều Flow; số hàng dưới có thể lớn hơn số khai báo duy nhất.', '',
             'Mỗi dòng là dataset của case contract tham số hóa, được kết hợp với các case nghiệp vụ cùng Flow. '
             'Đây là độ phủ **thiết kế/danh mục**, không phải branch coverage hoặc chứng cứ tự động hóa. '
             'Chưa có endpoint adapter trong bộ design; cần pin body/query/status/response/side effect theo handler khi hiện thực, không suy mọi endpoint trả200 hoặc mọi API đều yêu cầu JWT.', '',
             '| Case | Dataset | Method / path | Source |', '| --- | --- | --- | --- |']
    for row in manifest['apiTrace']:
        lines.append(f'| {case_link(row["caseId"])} | `{row["id"]}` | `{row["method"]} {row["path"]}` | '
                     + md_link(row['controller'], '../../' + row['controller']) + f' (dòng {row["line"]}) |')
    generated[BASE / 'API-TRACEABILITY.md'] = '\n'.join(lines) + '\n'
    lines = [f'# Test design cho {len(flows)} Flow AiBeego', '', f'> Thiết kế ngày **{DATE}**, đối chiếu bộ Flow/source hiện tại. Đây là thiết kế, chưa triển khai/chạy test ứng dụng.', '',
             f'Bộ tài liệu có **{domain_count} case nghiệp vụ độc lập**, **{contracts} case contract API tham số hóa**, '
             f'**{scenario_steps} bước E2E trong {len(SCENARIOS)} scenario**, tổng **{len(cases)} mã case**. '
             f'Contract datasets truy vết {manifest["sourceCounts"]["httpDeclarations"]} khai báo HTTP; nhiều Flow có thể cùng tham chiếu một operation.', '',
             'Điểm quan trọng: **phụ thuộc nghiệp vụ không phải phụ thuộc thứ tự chạy**. Case độc lập tự tạo fixture. '
             'Chỉ các bước nối tiếp trong cùng E2E scenario có requiresPass; khi bước trước lỗi, bước sau BLOCKED thay vì thất bại dây chuyền. '
             'Nếu case chạy độc lập mà sản phẩm vẫn sai, case đó vẫn FAILED; không che hồi quy bằng trạng thái BLOCKED.', '',
             '## Tài liệu sử dụng', '',
             '- [Quy tắc thực thi/isolation/trạng thái](./EXECUTION-POLICY.md).',
             '- [Fixture và dữ liệu tiền điều kiện](./FIXTURES.md).',
             '- [Ma trận từng case phụ thuộc case nào](./DEPENDENCIES.md).',
             '- [Scenario E2E, sơ đồ và hard dependencies](./SCENARIOS.md).',
             f'- [Flow thực hiện test và tra cứu {len(flows)} Flow](../Flow/TEST-CASE-FLOWS.md).',
             '- [Rà soát và tối ưu Landing Page ngày 17/12/2026](./REVIEW-2026-12-17.md).',
             '- [Rà soát và tối ưu ngày 16/12/2026 (Prompt 6–13, Admin Gifts, Báo cáo)](./REVIEW-2026-12-16.md).',
             '- [Bổ sung Content SEO / Content Ads ngày 12/12/2026](./REVIEW-2026-12-12.md).',
             '- [Kỹ thuật thiết kế, bảng quyết định và dữ liệu biên](./DESIGN-MATRICES.md).',
             '- [Rà soát các khoảng thiếu ngày 10/12/2026](./REVIEW-2026-12-10.md).',
             '- [Mẫu ghi kết quả một lượt chạy](./TEST-RUN-TEMPLATE.md).',
             '- [Traceability API → case/dataset](./API-TRACEABILITY.md).',
             '- [Manifest cho automation adapter](./manifest.json).',
             '- [Ví dụ lỗi và cô lập](./FAILURE-ISOLATION.md).',
             '- [Kết quả kiểm tra bộ thiết kế](./VALIDATION.md).',
             '- [Bộ Flow nguồn](../Flow/README.md).', '',
             '## Danh sách test design từng Flow', '',
             '| Flow | Nội dung | Case độc lập (gồm contract nếu có) | Bước E2E liên quan |', '| --- | --- | --- | --- |']
    for fid, flow in sorted(flows.items()):
        independent = sum(c['flowId']==fid and not c['scenarioId'] for c in cases)
        steps = sum(c['flowId']==fid and bool(c['scenarioId']) for c in cases)
        lines.append(f'| [{fid}](./{flow["designFile"]}) | {flow["title"]} | {independent} | {steps} |')
    lines += ['', '## Kiểm tra và chọn regression', '', '```powershell',
              'python review-code/Test-Design/tools/design.py check',
              'python review-code/Test-Design/tools/design.py plan --changed apps/api/src/work-management/work-access.ts',
              'python review-code/Test-Design/tools/design.py plan --flow FLOW-011',
              'python review-code/Test-Design/tools/design.py simulate --failed TC-003-001 TC-E04-001',
              'python review-code/Test-Design/tools/test_design.py', '```', '',
              'Các lệnh trên chỉ kiểm tra thiết kế/chọn case/mô phỏng trạng thái, **không gọi web app, database hoặc provider**. '
              'READY là có thể chạy, không phải PASSED. Mô phỏng fixture-error là outage fixture giả định toàn loại; lỗi fixture local cần gắn đúng instance/context.', '',
              'Sửa nguồn thiết kế trong `tools/catalog.py`, `tools/supplements.py`, `tools/fixtures.py` hoặc quy tắc generator, đọc lại tác động rồi chạy `design.py build` và `design.py check`. '
              'Không đánh lại ID case cũ. Thêm case bằng ID mới; nếu xóa/đổi ID phải cập nhật mọi dependency/adapter.', '',
              '## Điều kiện hoàn tất automation sau thiết kế', '',
              'Hiện toàn bộ case giữ DESIGNED/NOT_IMPLEMENTED; không nhận trạng thái các script cũ làm kết quả mới. '
              'Adapter cần payload/oracle và fixture factory đúng mỗi endpoint; runner cần report BLOCKED/root cause, cleanup và namespace theo hợp đồng. '
              'Thiết kế API contract là checklist tham số hóa; số dataset không được dùng để tuyên bố đã đạt functional/branch coverage. '
              'Impact map chọn bảo thủ theo module và logical dependency, không phải call graph hoàn chỉnh; file không nhận diện sẽ chọn toàn bộ regression.']
    generated[BASE / 'README.md'] = '\n'.join(lines) + '\n'
    generated[BASE / 'manifest.json'] = json.dumps(manifest, ensure_ascii=False, indent=2) + '\n'
    return generated


def check_links(paths):
    errors = []
    for path in paths:
        if not path.exists():
            errors.append('Missing document: ' + str(path))
            continue
        if path.suffix != '.md':
            continue
        text = path.read_text(encoding='utf-8-sig')
        if text.count('```') % 2:
            errors.append(f'Unclosed code fence: {path.name}')
        for target in re.findall(r'\]\(([^\n]+?)\)', text):
            if target.startswith(('https:', 'http:', 'mailto:')):
                continue
            parts = target.split('#',1)
            dest = (path.parent / unquote(parts[0])).resolve() if parts[0] else path
            if not dest.exists():
                errors.append(f'Broken link {path.name}: {target}')
            elif len(parts)>1 and re.fullmatch(r'(tc|fx|scenario)-[\w-]+',parts[1]):
                if f'id="{parts[1]}"' not in dest.read_text(encoding='utf-8-sig'):
                    errors.append(f'Broken anchor {path.name}: {target}')
    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    sub.add_parser('build')
    sub.add_parser('check')
    p = sub.add_parser('plan')
    p.add_argument('--changed', nargs='*', default=[])
    p.add_argument('--flow', nargs='*', default=[])
    p = sub.add_parser('simulate')
    p.add_argument('--failed', nargs='*', default=[])
    p.add_argument('--passed', nargs='*', default=[])
    p.add_argument('--fixture-error', nargs='*', default=[])
    args = parser.parse_args()
    manifest = compile_design()
    if args.command == 'simulate':
        print(json.dumps(simulate(manifest,args.failed,args.passed,args.fixture_error),ensure_ascii=False,indent=2))
        return 0
    if args.command == 'plan':
        print(json.dumps(impact_plan(manifest,args.changed,args.flow),ensure_ascii=False,indent=2))
        return 0
    rendered = render(manifest)
    errors = []
    for path, content in rendered.items():
        if args.command == 'build':
            path.parent.mkdir(parents=True,exist_ok=True)
            path.write_text(content,encoding='utf-8',newline='\n')
        elif not path.exists() or path.read_text(encoding='utf-8-sig') != content:
            errors.append('Stale generated file: ' + path.relative_to(ROOT).as_posix())
    errors += check_links([*rendered.keys(), BASE/'EXECUTION-POLICY.md', BASE/'FAILURE-ISOLATION.md', BASE/'VALIDATION.md',
                           BASE/'DESIGN-MATRICES.md', BASE/'REVIEW-2026-12-10.md', BASE/'REVIEW-2026-12-12.md',
                           BASE/'REVIEW-2026-12-16.md', BASE/'REVIEW-2026-12-17.md', BASE/'TEST-RUN-TEMPLATE.md'])
    if errors:
        print('\n'.join(errors))
        return 1
    print(f'PASS design: {len(manifest["flows"])} Flows; {len(manifest["cases"])} case IDs; '
          f'{len(manifest["apiTrace"])} API-to-Flow dataset links; fixture/hard/logical DAGs valid; local links valid. '
          'Product tests executed: 0.')
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (ValueError, KeyError) as exc:
        print('DESIGN ERROR: ' + str(exc),file=sys.stderr)
        sys.exit(1)
