// --cleanup-only is handled by the shared production worker.
process.argv.push('--sidebar');
require('./landing-page-text-resize-release-worker.cjs');
