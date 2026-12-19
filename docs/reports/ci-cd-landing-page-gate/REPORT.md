# Unblock dev CI/CD: Landing Page test adapter

The previous release was stopped because the source-extraction harness requested
`blurInspectorEditors`, a function no longer present in the current Builder.
The current Builder uses `flushActiveEditorsForHistory`. The harness now loads
that real function; imported DOM gesture/history notifications use fixture effects.
No application source, existing autosave assertions, fixture input, schema, lock,
or assertion oracle changed. The old FAILED run remains in history.

Both CI workflows now execute the four existing Landing Page release scripts via
Test Lab. K3s checks must pass these gates before image build/deployment. Helpers
also trigger the Landing Page workflow. Failed/successful assertions and cleanup
are retained as separate CI artifacts. Timeout/spawn errors mark cleanup unconfirmed.

Local report: http://127.0.0.1:4362

| Run | Scope | Assertions | Cleanup |
| --- | --- | --- | --- |
| c6dcc040e717 | Reproduce original autosave failure | FAILED | PASS |
| 5ffc403cb086 | Autosave after adapter binding fix | PASS | PASS |
| d05eb5a6d910 | Four existing Landing Page CI scripts | 4/4 PASS | PASS |
| 19e87cee0fc8 | Existing K3s release contracts | 33/33 PASS | PASS |
| 7c1d4791f7cc | Final adapter process-error reporting | PASS | PASS |

SaaS-ready: 32/32 gates. Phase 2: PASS, ten SPA templates. Phase 3: PASS,
200 templates (20 existing similarity warnings). Catalog validators: PASS.
These are offline/fixture contracts, not the full product test design, provider
integration, a browser regression of every tab, or evidence of deployed version.
No website DB/Redis/provider was used. Source/schema/lock hashes are checked after
every test even on failure; fixture directories are removed and verified separately.
The final GitHub run and public smoke result are reported after the push; they are
not inferred from these local tests. Local logs stay under `tmp/test-lab/<runId>/`.
