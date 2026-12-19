"""Inventory source routes and maintain the Flow traceability tables (stdlib only).

Run from any directory: python <this-file> --write, then --check.
This is a static documentation check, not an API or end-to-end test.
"""
from pathlib import Path
import argparse
import re
import sys
from urllib.parse import quote, unquote

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

FLOW = Path(__file__).resolve().parents[1]
ROOT = FLOW.parents[1]
BEGIN = '<!-- BEGIN CODE COVERAGE -->'
END = '<!-- END CODE COVERAGE -->'


def uncomment(text):
    # Preserve strings, offsets and line numbers, including URL literals.
    token = r'''('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|//[^\n]*|/\*[\s\S]*?\*/)'''
    return re.sub(token, lambda m: re.sub(r'[^\n]', ' ', m[0]) if m[0].startswith(('//', '/*')) else m[0], text)


def literal(raw):
    raw = raw.strip()
    if not raw:
        return ''
    if re.fullmatch(r'''['"][^'"\n]*['"]''', raw):
        return raw[1:-1]
    raise ValueError('Decorator không phải đường dẫn tĩnh: ' + raw)


def api_flows(file, path, verb):
    name = file.name
    module = file.relative_to(ROOT / 'apps/api/src').parts[0]
    p = path.removeprefix('/api/v1/')
    if module == 'auth':
        tail = p.removeprefix('auth/')
        if tail.startswith('register'): return [3, 64] if 'otp' in tail else [3]
        if tail.startswith('sessions'): return [63]
        if tail in ['login', 'google', 'refresh']: return [4]
        if tail in ['forgot-password', 'reset-password', 'verify-email', 'resend-verification']: return [5]
        return [6]
    if module == 'organizations':
        if 'readiness' in p: return [7, 42]
        if 'vertical-templates' in p: return [7, 25, 45]
        return [8] if '/branches' in p else [7]
    if module == 'billing':
        if p.startswith('admin/'): return [12, 62]
        if 'credit-orders' in p: return [11, 12]
        if 'sepay' in p or re.search(r'billing/orders/.+', p): return [12]
        return [10]
    if module == 'credit': return [11]
    if module == 'work-management':
        by_file = {'work-ai.controller.ts': 70, 'work-plan.controller.ts': 71,
                   'work-assignment.controller.ts': 72, 'work-integration.controller.ts': 73,
                   'work-report.controller.ts': 74, 'work-operations.controller.ts': 75,
                   'work-automation.controller.ts': 69}
        if name in by_file: return [by_file[name]]
        if name == 'work-workspace.controller.ts':
            return [66] if re.search(r'/(inbox|my-work|projects)(/|$)', p) else [64]
        if '/template' in p: return [68]
        if '/responsibility' in p or '/access' in p: return [65]
        if '/workflow' in p or re.search(r'/(move|submit-review|approve|request-fix|status-history|review-events)$', p): return [67]
        if re.search(r'/(my-work|calendar|dashboard|notifications|employees|reports|export-report|audit-logs)(/|$)', p): return [66]
        if re.search(r'/(checklist|time|time-logs|comments|files)(/|$)', p): return [58]
        return [57]
    if module == 'sales':
        if name in ['product-import.controller.ts', 'woocommerce.controller.ts']: return [18]
        tail = p.removeprefix('sales/')
        if tail.startswith('reports'): return [59, 61]
        if tail.startswith(('products', 'categories')): return [17]
        if tail.startswith(('suppliers', 'purchase-orders')): return [20, 21] if tail.endswith('/receive') else [20]
        if tail.startswith('stocktakes') or tail.startswith('stock/reconcile'): return [22]
        if tail.startswith('stock'): return [21]
        if tail.startswith('returns'): return [37]
        if tail.endswith(('/payments', '/refunds')): return [35]
        if tail.endswith(('/status', '/export')): return [36]
        return [34]
    if module == 'landing-pages':
        if p.startswith('landing-pages/public/'):
            if '/domains/' in p or '/preview/' in p or p.endswith('/cache-scope'): return [26]
            if '/template-' in p: return [23]
            return [27]
        tail = p.removeprefix('landing-pages/')
        if tail.startswith('business-profile'): return [7]
        if tail in ['overview', 'analytics']: return [61]
        if tail == 'domains' or re.search(r'(domain|publication|publish|preview-token|public-cache)', tail): return [26]
        if re.search(r'(autosave|recover-draft|upload-|/media|ai-suggest-field)', tail) or (tail == ':id' and verb == 'PATCH'): return [24]
        return [23]
    if module == 'appointments':
        if p.endswith('/services'): return [19]
        return [32] if re.search(r'/(status|reschedule|remind)$', p) or verb == 'DELETE' else [31]
    if module == 'finance':
        if 'metrics-contract' in p: return [59, 61]
        if 'transaction-events' in p: return [33, 59]
        return [59] if re.search(r'/(dashboard|expenses)(/|$)', p) else [33]
    if module == 'crm':
        if 'assignment-rules' in p or p.endswith('/claim'): return [29]
        if '/customers' in p or p.endswith('/journey'): return [28]
        return [30]
    if module == 'leads':
        if p.endswith('/assign'): return [29]
        return [28, 30]
    if module in ['customers', 'messaging-identity']: return [28]
    if module == 'content-marketing':
        if p.startswith('content-marketing/content-ads-studio/'):
            tail = p.removeprefix('content-marketing/content-ads-studio/')
            return [86] if tail.startswith(('optimize', 'creative', 'handoff', 'versions')) else [85]
        return [39] if 'teleprompter' in p or p.endswith('/analyze-video') else [38]
    if module == 'seo-settings':
        if name == 'wordpress-plugin.controller.ts' or p.startswith('wordpress-plugin/') or '/publishing-sites' in p: return [79]
        if '/knowledge-bases' in p: return [84]
        return [78, 79] if p.endswith('/bootstrap') else [78]
    if module == 'content-ai':
        tail = p.removeprefix('content-ai/')
        if tail.startswith(('knowledge/', 'topical-maps', 'skills')): return [84]
        if tail.startswith('bulk/'): return [82]
        if tail.startswith('auto-update/'): return [83]
        if tail.startswith(('seo-score', 'seo-autofix', 'internal-links/', 'web-images/')): return [81]
        if tail == 'publish-wordpress': return [79, 80]
        if tail.startswith('jobs/'): return [80, 82]
        return [80]
    if module == 'auto-post':
        if '/data-deletion' in p or p.endswith('/deauthorize'): return [77, 13]
        return [13] if '/facebook/' in p and not p.endswith('/meta-metrics') else [40]
    if module == 'meta-fanpage': return [40]
    if module == 'email-marketing':
        if '/domains' in p or p.endswith('/ses-events'): return [16]
        if 'automations' in p or 'post-purchase' in p: return [45]
        if 'quote-followup' in p: return [30, 45]
        return [45] if '/automations' in p else [44]
    if module == 'affiliate':
        if '/payout' in p: return [53]
        if re.search(r'/(track|referrals|commissions|fraud|clicks)(/|$)', p): return [52]
        return [51]
    if module == 'hrm':
        if 'shift-' in p: return [55]
        if '/audit' in p: return [61]
        return [56] if re.search(r'/(attendance|leave-requests|overtime-requests|timesheet-periods)', p) else [54]
    if module == 'chatbot-cskh':
        if name == 'chatbot-facebook-webhook.controller.ts' or '/facebook/' in p: return [13, 48]
        return [49] if re.search(r'/(public|inbox|leads)(/|$)', p) else [48]
    if module == 'marketing': return [76]
    if module == 'campaigns': return [76]
    if module == 'zalo-marketing': return [46] if re.search(r'/(campaigns|test|reports|overview)(/|$)', p) else [15]
    if module == 'messaging': return [49, 15] if 'webhooks' in p else [15, 46]
    if module == 'webhooks': return [16] if 'brevo' in name else [15]
    single = {'health': 1, 'ad-performance': 14, 'integrations': 14, 'employees': 54,
              'automation': 45, 'business-goals': 60, 'assistant': 50,
              'ai-ads-manager': 41, 'ads-actions': 41, 'marketing-autopilot': 42,
              'video-transcription': 39, 'rag-kb': 47, 'funnel-builder': 25,
              'messaging-campaign': 46, 'zalo': 15, 'platform-admin': 62}
    if module == 'attribution': return [43, 61] if 'metrics-contract' in p else [43]
    if module in single: return [single[module]]
    raise ValueError('Controller chưa phân loại: ' + str(file))


def pages():
    result = []
    for file in sorted((ROOT / 'apps/web/src/app').rglob('*.tsx')):
        if file.name != 'page.tsx': continue
        parts = file.parent.relative_to(ROOT / 'apps/web/src/app').parts
        route = '/' + '/'.join(p for p in parts if not p.startswith('('))
        top = route.split('/')[1]
        by_top = {'': [77], 'login': [4, 63], 'register': [3, 64], 'settings': [6, 7, 8, 78, 79, 84],
                  'privacy': [77], 'privacy-policy': [77], 'terms': [77], 'facebook': [77], 'data-deletion': [77], 'facebook-integration': [13, 77],
                  'payment-policy': [10, 12, 77], 'refund-policy': [10, 12, 77],
                  'email-unsubscribe': [44], 'lp-agency-pilot': [24], 'lp-template-shot': [23],
                  'p': [26, 27], 'f': [25, 27], 'admin': [62], 'ai': [50],
                  'work-management': [57, 65, 67, 68, 69, 70, 71, 72, 73, 75],
                  'pricing': [10, 12], 'finance-billing': [10, 12], 'credits': [11],
                  'crm': [28, 29, 30], 'leads': [28, 29, 30], 'customers': [28],
                  'content': [38, 40, 85, 86], 'content-marketing': [38, 39, 85, 86], 'content-seo': [80, 81, 82, 83, 84], 'teleprompter': [39],
                  'auto-post': [13, 40, 86], 'ads': [14, 41, 86], 'advertising': [14, 41, 76],
                  'marketing-autopilot': [42], 'attribution': [43], 'email-marketing': [16, 44, 45],
                  'automation': [15, 45, 46], 'messaging': [15, 46, 49], 'messages': [49, 66],
                  'zalo-marketing': [15, 46], 'knowledge-base': [47], 'chatbot-cskh': [48, 49],
                  'affiliate': [51, 52, 53], 'employees': [54], 'hrm': [54, 55, 56],
                  'finance': [33, 59], 'appointments': [19, 31, 32], 'sales': [17, 18, 20, 21, 22, 34, 35, 36, 37, 59],
                  'business-goals': [60], 'overview': [61], 'reports': [61],
                  'landing-pages': [23, 24, 26, 27, 61], 'funnel': [25]}
        ids = by_top.get(top)
        if ids is None: raise ValueError('Màn hình chưa phân loại: ' + route)
        if top == 'work-management' and len(parts) > 2: ids = [66, 74] if route.endswith('/dashboard') else [66]
        # Route groups have already been removed; use the URL for subpages.
        if route in ['/work-management/my', '/work-management/calendar']: ids = [66]
        if route == '/work-management/dashboard': ids = [66, 74]
        if top == 'sales':
            ids = {'products': [17, 18], 'purchases': [20], 'inventory': [21, 22],
                   'stock-movements': [21, 36], 'stocktake': [22],
                   'orders': [34, 35, 36, 37], 'reports': [59, 61]}.get(route.split('/')[-1], ids)
        if top == 'landing-pages':
            ids = [24] if '/builder/' in route else [26] if route.endswith('/domain') else [61] if route.endswith('/analytics') else [23]
        if top == 'hrm':
            ids = [56] if route.endswith(('/attendance', '/leave')) else [55] if route.endswith('/shifts') else [54, 56] if route == '/hrm' else [54]
        result.append({'source': file, 'path': route, 'flows': ids})
    for file in sorted((ROOT / 'apps/web/src/app').rglob('route.ts')):
        if file.relative_to(ROOT).as_posix() != 'apps/web/src/app/api/landing-pages/revalidate/route.ts':
            raise ValueError('Next API route chưa phân loại: ' + str(file))
        result.append({'source': file, 'path': '/api/landing-pages/revalidate (POST)', 'flows': [26]})
    return result


def endpoints():
    result = []
    for file in sorted((ROOT / 'apps/api/src').rglob('*.ts')):
        body = uncomment(file.read_text(encoding='utf-8-sig'))
        controllers = list(re.finditer(r'@Controller\s*\(([^)]*)\)', body))
        verbs = list(re.finditer(r'@(Get|Post|Patch|Put|Delete|Head|Options|All)\s*\(([^)]*)\)', body))
        if verbs and not controllers: raise ValueError('HTTP decorator thiếu Controller: ' + str(file))
        for i, ctrl in enumerate(controllers):
            end = controllers[i + 1].start() if i + 1 < len(controllers) else len(body)
            for match in verbs:
                if not ctrl.end() < match.start() < end: continue
                path = '/api/v1/' + '/'.join(p.strip('/') for p in [literal(ctrl[1]), literal(match[2])] if p)
                verb = match[1].upper()
                result.append({'source': file, 'line': body[:match.start()].count('\n') + 1,
                               'path': path, 'verb': verb, 'flows': api_flows(file, path, verb)})
    return result


def source_link(file, line=None):
    rel = file.relative_to(ROOT).as_posix()
    suffix = f'#L{line}' if line else ''
    return f'[{rel}](../../{quote(rel, safe="/")}{suffix})'


def workers():
    mapping = {
        'ad-url-analyze': [38], 'ads-action': [41], 'ads-auto-sync-scan': [14],
        'ads-autopilot': [41], 'ads-campaign-deploy': [41], 'ads-sync': [14],
        'affiliate-hold': [52], 'auto-post': [40], 'automation-run': [45],
        'customer-360-sync': [28], 'email-campaign-plan': [44],
        'email-campaign-scheduled-scan': [44], 'email-campaign-send': [44],
        'hrm-attendance': [56], 'jobs': [29, 32, 45, 61, 76],
        'marketing-autopilot-mission': [42], 'marketing-autopilot-outcome-scan': [42],
        'messaging-campaign-dispatch': [46], 'messaging-campaign-plan': [46],
        'messaging-campaign-scheduled-scan': [46], 'messaging-send': [45, 46],
        'messaging-webhook': [15, 49], 'offline-conversion': [43],
        'rag-source-sync': [47], 'rag-website-summary': [47],
        'video-transcription': [39], 'zalo-oa-token-refresh': [15],
    }
    rows = []
    for file in sorted((ROOT / 'apps/worker/src/processors').glob('*.ts')):
        if file.stem not in mapping: raise ValueError('Processor chưa phân loại: ' + file.name)
        rows.append({'source': file, 'flows': mapping[file.stem]})
    rows += [
        {'source': ROOT / 'apps/worker/src/index.ts', 'flows': [1]},
        {'source': ROOT / 'apps/worker/src/schedulers/register-jobs.ts', 'flows': [1, 29, 32, 41, 42, 44, 45, 46, 47, 52, 56]},
        {'source': ROOT / 'apps/api/src/work-management/work-scheduler.service.ts', 'flows': [68, 72, 73, 74, 75]},
        {'source': ROOT / 'apps/api/src/work-management/work-outbox.service.ts', 'flows': [64, 69, 71, 72, 73, 74, 75]},
        {'source': ROOT / 'apps/api/src/main.ts', 'flows': [1, 9]},
        {'source': ROOT / 'apps/api/src/events/events.gateway.ts', 'flows': [9, 29, 49, 66]},
        {'source': ROOT / 'apps/api/src/content-ai/content-ai.service.ts', 'flows': [79, 80, 81, 82, 83]},
        {'source': ROOT / 'apps/api/src/content-ai/content-ai-llm.service.ts', 'flows': [78, 80, 81, 82, 83, 84]},
        {'source': ROOT / 'apps/api/src/content-ai/content-ai-knowledge.service.ts', 'flows': [80, 82, 84]},
        {'source': ROOT / 'apps/api/src/content-ai/content-ai-skills.service.ts', 'flows': [80, 82, 84]},
        {'source': ROOT / 'apps/api/src/content-marketing/content-ads-studio/studio.service.ts', 'flows': [85, 86]},
        {'source': ROOT / 'apps/api/src/content-marketing/content-ads-studio/studio.video.ts', 'flows': [85]},
        {'source': ROOT / 'packages/database/src/customer-identity-contract.ts', 'flows': [28]},
        {'source': ROOT / 'packages/database/src/gift-credit.ts', 'flows': [11, 62]},
        {'source': ROOT / 'packages/database/src/gift-entitlements.ts', 'flows': [10, 62]},
        {'source': ROOT / 'packages/database/src/quote-followup-runtime.ts', 'flows': [30, 45]},
        {'source': ROOT / 'apps/api/src/platform-admin/admin-gifts.service.ts', 'flows': [62]},
        {'source': ROOT / 'apps/api/src/organizations/workspace-readiness.service.ts', 'flows': [7, 42]},
        {'source': ROOT / 'apps/api/src/organizations/vertical-template-pack.service.ts', 'flows': [7, 25, 45]},
        {'source': ROOT / 'apps/api/src/customers/customer-classification.service.ts', 'flows': [28]},
        {'source': ROOT / 'apps/api/src/automation/quote-followup.service.ts', 'flows': [30, 45]},
        {'source': ROOT / 'apps/api/src/automation/post-purchase-care.service.ts', 'flows': [45]},
        {'source': ROOT / 'apps/api/src/finance/transaction-events.service.ts', 'flows': [33, 59]},
        {'source': ROOT / 'apps/api/src/finance/reporting-contract.service.ts', 'flows': [59, 61]},
        {'source': ROOT / 'apps/api/src/attribution/source-attribution.service.ts', 'flows': [43]},
        {'source': ROOT / 'apps/api/src/content-marketing/content-context.service.ts', 'flows': [38]},
        {'source': ROOT / 'apps/api/src/content-marketing/content-demand.service.ts', 'flows': [38]},
        {'source': ROOT / 'apps/api/src/content-marketing/content-publish-tracking.service.ts', 'flows': [38, 40, 44]},
        {'source': ROOT / 'apps/api/src/marketing-autopilot/marketing-autopilot-autofill.service.ts', 'flows': [42]},
        {'source': ROOT / 'apps/api/src/marketing-autopilot/orchestrator/marketing-autopilot-execution-engine.service.ts', 'flows': [40, 42]},
    ]
    assert all(r['source'].exists() for r in rows), 'Source nền tảng không tồn tại'
    return rows


def flow_link(n, files):
    return f'[FLOW-{n:03}](./{files[n].name})'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    files = {int(p.name[5:8]): p for p in sorted(FLOW.glob('FLOW-*.md'))}
    assert len(files) == len(list(FLOW.glob('FLOW-*.md'))), 'Mã Flow bị trùng'
    assert set(files) == set(range(1, max(files) + 1)), 'Mã Flow bị thiếu'
    apis, ui, background = endpoints(), pages(), workers()
    keys = [(a['source'], a['verb'], a['path']) for a in apis]
    assert len(keys) == len(set(keys)), 'HTTP decorator trùng trong controller'
    for row in apis + ui + background:
        assert row['flows'] and all(n in files for n in row['flows']), 'Flow đích không tồn tại'
    out = ['# Đối chiếu mã nguồn với Flow', '',
           '> Mốc rà soát: 16/12/2026. Tạo bằng `python review-code/Flow/tools/sync-coverage.py --write`.', '',
           f'Kiểm kê tĩnh: **{len(files)} Flow**, **{len(ui)-1} màn hình**, **1 Next API route**, '
           f'**{len(set(a["source"] for a in apis))} file controller**, **{len(apis)} khai báo HTTP**.', '',
           'Mỗi đường dẫn được gắn Flow phụ trách và vị trí code. Đây là độ phủ danh mục source; '
           'không chứng minh tất cả nhánh đã chạy đúng hoặc đã triển khai trên máy chủ. '
           'API NestJS có tiền tố `/api/v1`; trang QA, alias và callback vẫn được liệt kê.', '',
           '## Màn hình và Next API route', '', '| Route | Flow | Source |', '| --- | --- | --- |']
    for row in ui:
        out.append(f'| `{row["path"]}` | {", ".join(flow_link(n, files) for n in row["flows"])} | {source_link(row["source"])} |')
    out += ['', '## Tác vụ nền, scheduler và điểm vào dùng chung', '',
            'Danh mục file xử lý nền không phải cam kết tác vụ nào cũng gửi provider thật; xem lưu ý FLOW-032/076.', '',
            '| Source | Flow |', '| --- | --- |']
    for row in background:
        out.append(f'| {source_link(row["source"])} | {", ".join(flow_link(n, files) for n in row["flows"])} |')
    for file in sorted(set(a['source'] for a in apis)):
        out += ['', '## ' + file.relative_to(ROOT / 'apps/api/src').as_posix(), '',
                '| Method / URL | Flow | Source |', '| --- | --- | --- |']
        for row in (a for a in apis if a['source'] == file):
            out.append(f'| `{row["verb"]} {row["path"]}` | {", ".join(flow_link(n, files) for n in row["flows"])} | {source_link(file, row["line"])} |')
    expected = {FLOW / 'MATRIX-CODE.md': '\n'.join(out) + '\n'}
    for n, file in files.items():
        body = file.read_text(encoding='utf-8-sig')
        section = [BEGIN, '## 8. Đối chiếu màn hình và API trong source', '',
                   'Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. '
                   'URL API đầy đủ có tiền tố `/api/v1`.', '']
        own_ui = [r for r in ui if n in r['flows']]
        section += ['**Màn hình / route web**: ' + ', '.join('`' + r['path'] + '`' for r in own_ui) + '.', ''] if own_ui else ['**Điểm vào**: API, hạ tầng hoặc kiểm soát dùng chung; không có trang độc lập được ánh xạ.', '']
        own_api = [r for r in apis if n in r['flows']]
        if own_api:
            section += ['| Method / URL | Khai báo trong source |', '| --- | --- |']
            for row in own_api:
                section.append(f'| `{row["verb"]} {row["path"]}` | {source_link(row["source"], row["line"])} |')
        else:
            section += ['Không có API độc lập được ánh xạ; xem các file nền tảng được dẫn ở mục 3.']
        own_background = [r for r in background if n in r['flows']]
        if own_background:
            section += ['', '**Xử lý nền / điểm vào dùng chung**:', '']
            section += ['- ' + source_link(row['source']) for row in own_background]
        section += ['', '[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).', END]
        generated = '\n'.join(section)
        if BEGIN in body:
            body = re.sub(re.escape(BEGIN) + r'[\s\S]*?' + re.escape(END), lambda _: generated, body)
        else:
            marker = '## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG'
            if marker in body: body = body.replace(marker, generated + '\n\n---\n\n' + marker)
            else: body = body.rstrip() + '\n\n' + generated + '\n'
        expected[file] = body
    stale = []
    for file, content in expected.items():
        if args.write: file.write_text(content, encoding='utf-8', newline='\n')
        elif not file.exists() or file.read_text(encoding='utf-8-sig') != content: stale.append(file.name)
    errors = []
    for file in [*files.values(), FLOW / 'README.md', FLOW / 'MATRIX-CODE.md', FLOW / 'CHANGELOG.md',
                 FLOW / 'TEST-CASE-FLOWS.md', ROOT / 'review-code/README.md']:
        if not file.exists(): errors.append('Thiếu file: ' + file.name); continue
        body = file.read_text(encoding='utf-8-sig')
        if body.count('```') % 2: errors.append('Code fence chưa đóng: ' + file.name)
        for target in re.findall(r'\]\(([^\n]+?)\)', body):
            if target.startswith(('https:', 'http:', '#', 'mailto:')): continue
            local = target.split('#')[0]
            if not (file.parent / unquote(local)).exists(): errors.append(file.name + ': link hỏng ' + target)
        if file.name.startswith('FLOW-'):
            for i in range(1, 9):
                if not re.search(rf'^## {i}\.', body, re.M): errors.append(file.name + f': thiếu mục {i}')
            def route_shape(url):
                return re.sub(r':[A-Za-z][\w]*', ':param', url.removeprefix('/api/v1').rstrip('/'))
            known = {(r['verb'], route_shape(r['path'])) for r in apis}
            prose = body.split(BEGIN)[0]
            for code in re.findall(r'`([^`]+)`', prose):
                match = re.fullmatch(r'(GET|POST|PATCH|PUT|DELETE) (/[^ ,]*)', code)
                if (match and not any(c in match[2] for c in '*|[]')
                        and (match[1], route_shape(match[2])) not in known):
                    errors.append(file.name + ': endpoint mô tả không tồn tại ' + code)
    if errors or stale:
        print('\n'.join(errors + ['Bảng chưa đồng bộ: ' + name for name in stale]))
        return 1
    print(f'PASS: {len(files)} Flow; {len(ui)-1} pages; 1 Next route; '
          f'{len(set(a["source"] for a in apis))} controller files; {len(apis)} HTTP declarations; '
          f'{len(background)} background/shared entry files; links OK.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
