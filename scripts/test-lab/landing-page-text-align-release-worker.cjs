// --cleanup-only delegates resource verification to the shared production worker.
process.argv.push('--alignment');
require('./landing-page-text-resize-release-worker.cjs');
