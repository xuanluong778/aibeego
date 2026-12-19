// Full existing ESLint rules; no fixes, cache, suppression or source changes.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const project = process.argv[2];
const output = path.resolve(process.argv[3]);
if (!['api', 'worker', 'web'].includes(project)) throw Error('Unknown project');
const { ESLint } = require(require.resolve('eslint', { paths: [path.join(root, 'packages/config')] }));
(async () => {
  const linter = new ESLint({
    cwd: path.join(root, 'apps', project),
    fix: false,
    cache: false,
    errorOnUnmatchedPattern: true,
  });
  const patterns = project === 'api' ? ['{src,test}/**/*.ts']
    : project === 'web' ? ['src/**/*.{ts,tsx,js,jsx}'] : ['src/**/*.ts'];
  const results = await linter.lintFiles(patterns);
  const counts = { files: results.length, errors: 0, warnings: 0, fatal: 0, rules: {} };
  const diagnostics = results.map((r) => {
    counts.errors += r.errorCount;
    counts.warnings += r.warningCount;
    counts.fatal += r.fatalErrorCount;
    for (const m of r.messages) {
      const id = m.ruleId || 'parser/config';
      counts.rules[id] = (counts.rules[id] || 0) + 1;
    }
    return { file: path.relative(root, r.filePath).replaceAll('\\', '/'), messages: r.messages };
  });
  fs.writeFileSync(output, JSON.stringify({ project, patterns, fix: false, cache: false, counts, diagnostics }, null, 2));
  const formatter = await linter.loadFormatter('stylish');
  process.stdout.write(formatter.format(results));
  console.log('\nSTAGE1_LINT_SUMMARY ' + JSON.stringify(counts));
  process.exitCode = counts.errors ? 1 : 0;
})().catch((e) => {
  fs.writeFileSync(output, JSON.stringify({ project, blocked: true, error: e.stack }, null, 2));
  console.error(e.stack);
  process.exitCode = 2;
});
