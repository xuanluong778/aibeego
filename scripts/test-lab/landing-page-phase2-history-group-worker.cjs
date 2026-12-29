// --cleanup-only is handled by the underlying UI worker with its saved baseline.
process.env.LP_UI_CASE = 'LP-UI-14';
delete process.env.LP_UI_GROUP;
require('./landing-page-ui-worker.cjs');
