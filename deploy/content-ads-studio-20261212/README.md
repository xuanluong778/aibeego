# Content Ads Studio — local release 12/12/2026

Deployed to the existing local website. Open [Content Ads Studio](http://localhost:8080/content?tab=create&section=facebook-check) after signing in. API liveness/readiness return HTTP 200; Studio routes return 401 without authentication.

Release images:

- Web: `aibeego-web:local-content-ads-studio-20261212`, image ID `sha256:e7b6a0314ff62e9318b9bd6a6993562edbb962f2eff201f253483d62c2664868`.
- API: `aibeego-api:local-content-ads-studio-20261212`, image ID `sha256:bf5d61aefe017bcc5e4ba4177dca43bb91de4d7d5e85665f4c609c807b97351f`.

Both images layer only the reviewed feature onto the immutable images captured from the running site. No full dirty-worktree build was promoted. The web patch replaces the standalone checker render boundary and adds a query-gated Ads draft reader. New chunk/runtime names avoid overwriting old cached chunks; all 231 original static files remain byte-identical. The API adds the new compiled folder and changes only the parent module registration; 1,237 other original API files remain byte-identical. Existing shared checker drawers remain intact.

`apply-local.py` retained exact web/API environment, ports, commands, entrypoints and existing mounts. It recreated only web/API; worker, nginx, PostgreSQL and Redis container IDs were preserved. No migration/DB restore was run. Private media persists at `apps/api/uploads-private/content-ads-studio`, mounted at `/app/uploads-private/content-ads-studio`, outside public uploads. The API image includes ffmpeg/ffprobe.

Release verification in [Test Lab](http://127.0.0.1:4318):

| Suite | Run | Cases | Result | Cleanup |
| --- | --- | ---: | --- | --- |
| Production web candidate | `3cba0bc23ec2` | 9 | PASS | PASS |
| Compiled production API + isolated Redis/HTTP/media | `8dd842e94bd2` | 13 | PASS | PASS |
| Deployed local UI + Ads draft regression | `864382567a60` | 10 | PASS | PASS |
| Live local HTTP/config/private media/worker | `062ad17923b2` | 4 | PASS | PASS |

These are release checks/reruns of feature contracts, not 36 additional independent feature contracts. Chromium tests intercept API/provider traffic; the API artifact suite uses isolated Redis and provider fixtures. The four local runtime checks use actual local HTTP and read-only Docker/Redis inspection, without website DB writes or model calls. Actual paid-provider accuracy and conversion results were not evaluated.

The earlier post-deployment run `6e77335fc3d4` remains FAILED/cleanup PASS. Its media assertion read before the asynchronous result was rendered; the failure screenshot already shows the expected incomplete state. The adapter now waits for that state with a timeout before asserting the same expected value. No production source, expected value or fixture data was changed to resolve this synchronization issue. The final run adds an Ads draft regression.

Rollback, retaining the database and media directory:

```powershell
python deploy/content-ads-studio-20261212/apply-local.py --rollback
```

Rollback images `aibeego-web:before-content-ads-studio-20261212` and `aibeego-api:before-content-ads-studio-20261212` retain the captured pre-release image IDs. The script verifies HTTP health after rollback. `tmp/content-ads-studio/deploy-base/rollout.json` records the release; `runtime-private.json` is a private local runtime snapshot containing configuration secrets and must not be committed or shared. Generated override YAML uses process environment references instead of storing secret values.

The promotion script is specific to this captured baseline. Fresh promotion requires recapturing and rebuilding from the then-current runtime; it refuses a different running baseline. Container restart uses Docker's existing `unless-stopped` policy and does not require this script.

This is an additive feature under `/api/v1/content-marketing/content-ads-studio`. The standalone `facebook-check` tab uses the new client. Legacy FacebookPolicy engines, endpoints, shared drawer and bridges retain their original bytes. The Ads page adds a draft reader that is invisible unless an explicit `contentAdsDraft` query parameter is present; it does not create or run campaigns.

Runtime requirements:

- Existing Redis; the feature owns `content-ads-studio:v1:*`, `content-ads-studio:asset-cache:*` and the dedicated BullMQ queue `content-ads-studio-media-v1` under the configured queue prefix.
- Existing OpenAI configuration for textual and visual review. Provider failure remains incomplete, and locally generated creative templates are labelled as templates.
- `ffmpeg` and `ffprobe` in the API runtime, optionally set by `FFMPEG_PATH` and `FFPROBE_PATH`. No change is made to the shared transcription worker.
- A writable private directory configured by `CONTENT_ADS_STUDIO_STORAGE_DIR`; default `uploads-private/content-ads-studio` under the API working directory. Keep it outside public uploads and mount it privately when promoting this feature. Originals are removed after processing; temporary frames/audio are removed in finally. Stored checks, asset metadata and versions expire after 24 hours.
- Audio transcription requires the explicit UI choice. It uses existing `video.transcribe` credit pricing and the paid-feature reservation/commit mechanism; tests never use real credits.

No Prisma schema or database migration is introduced. The module has independent queue/error handling; failure to initialize media storage is reported as unavailable rather than intentionally failing all API modules.

Test Lab gates:

```powershell
node scripts/test-lab/run.cjs studio-stage-01
# Continue stages 02..10 only after the current gate and cleanup pass.
node scripts/test-lab/run.cjs studio-final-regression
node scripts/test-lab/run.cjs studio-production-build
```

Build artifacts and logs are under `tmp/content-ads-studio/build`: API compiled JS and an isolated Next.js production build for the feature page and its imported dependencies. This preliminary feature build is not a full application image. The deployed release packages those reviewed sources into the captured production runtime using `prepare-release.cjs`, `Dockerfile.web` and `Dockerfile.api`; `release-manifest.json` records the source and artifact hashes. Do not replace the running application with unrelated dirty working-tree changes.

The checker provides risk signals, not a Meta approval guarantee. Transparency sources not accessible during review are explicitly marked for further review. Video uses temporal sampling; it does not inspect every frame. Music/image licences and product permissions require evidence beyond the uploaded creative. Live model accuracy and conversion improvement require separate evaluation with actual provider results and campaign data.
