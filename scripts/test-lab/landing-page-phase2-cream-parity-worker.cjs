process.env.LP_UI_CASE='LP-UI-15';
delete process.env.LP_UI_GROUP;
require('./landing-page-ui-worker.cjs');
