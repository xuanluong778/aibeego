// --cleanup-only is handled by the shared worker, with process evidence for interrupted browser runs.
process.argv.push('--equal-columns');
require('./landing-page-text-resize-release-worker.cjs');
