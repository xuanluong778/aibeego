if (!process.argv.includes('--cleanup-only')) {
  process.env.LP_UI_GROUP = 'phase1';
}
if (!/^[a-f0-9]{12}$/.test(process.argv[2] || '') && /^[a-f0-9]{12}$/.test(process.argv[3] || '')) {
  process.argv.splice(2, 1);
}
require('./landing-page-ui-worker.cjs');
