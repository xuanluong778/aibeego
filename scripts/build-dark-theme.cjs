/* Generate the compatibility layer while older screens migrate to semantic tokens. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = path.join(root, 'apps/web/src');
const walk = (dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((item) =>
      item.isDirectory() ? walk(path.join(dir, item.name)) : [path.join(dir, item.name)],
    );
const files = walk(source).filter(
  (file) => /\.(tsx|ts|css)$/.test(file) && !file.endsWith('dark-theme-utilities.css'),
);
const tokens = new Set();
for (const file of files)
  for (const token of fs.readFileSync(file, 'utf8').match(/[^\s"'`<>{}]+/g) || [])
    tokens.add(token.replace(/[),;]+$/, ''));
const exclusions =
  ':not([data-theme-preserve], [data-theme-preserve] *, [data-lp-canvas-root], [data-lp-canvas-root] *, [data-lp-public-root], [data-lp-public-root] *, [data-email-preview], [data-email-preview] *)';
const escape = (token) => '.' + token.replace(/[^a-zA-Z0-9_-]/g, '\\$&');
const luminance = (hex) => {
  if (hex.length === 3)
    hex = hex
      .split('')
      .map((c) => c + c)
      .join('');
  if (hex.length !== 6) return null;
  const v = hex
    .match(/../g)
    .map((c) => parseInt(c, 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
};
const tone = (family) =>
  /red|rose/.test(family)
    ? 'danger'
    : /amber|yellow|orange/.test(family)
      ? 'warning'
      : /blue|sky|cyan|indigo/.test(family)
        ? 'info'
        : /purple|violet|fuchsia|pink/.test(family)
          ? 'purple'
          : /green|emerald|teal|lime/.test(family)
            ? 'success'
            : 'neutral';
function declaration(base) {
  const match = base.replace(/^!|!$/g, '').match(/^(bg|text|border)-(.*)$/);
  if (!match) return;
  const [, kind, value] = match;
  if (
    /^(?:white(?:\/(?:2[5-9]|[3-9]\d|100))?|\[(?:white|#fff(?:fff)?)\])$/i.test(value) &&
    kind === 'bg'
  )
    return 'background-color:var(--ui-surface)!important';
  if (kind === 'text' && /^(?:black(?:\/\d+)?|\[black\])$/.test(value))
    return `color:var(--ui-${value.includes('/') ? 'muted' : 'text'})!important`;
  if (kind === 'text' && /^white\/(?:[1-5]?\d|60)$/.test(value))
    return 'color:var(--ui-muted)!important';
  const named = value.match(
    /^(slate|gray|zinc|neutral|stone|red|rose|amber|yellow|orange|blue|sky|cyan|indigo|purple|violet|fuchsia|pink|green|emerald|teal|lime)-(\d+)(?:\/(\d+))?$/,
  );
  if (named) {
    const [, family, raw, alpha] = named,
      shade = Number(raw),
      group = tone(family);
    if (kind === 'bg' && shade <= 200)
      return `background-color:var(--ui-${group === 'neutral' ? 'raised' : group + '-bg'})!important`;
    if (kind === 'text' && shade >= 500)
      return `color:var(--ui-${group === 'neutral' ? (shade >= 800 ? 'text' : 'muted') : group})!important`;
    if (kind === 'border' && shade >= 100 && shade <= 300)
      return 'border-color:var(--ui-border)!important';
  }
  const hex = value.match(/^\[#([\da-fA-F]{3}|[\da-fA-F]{6})\](?:\/(\d+))?$/);
  if (hex) {
    const light = luminance(hex[1]);
    if (kind === 'bg' && light > 0.65 && (!hex[2] || Number(hex[2]) >= 80))
      return 'background-color:var(--ui-surface)!important';
    if (kind === 'text' && light < 0.25) return 'color:var(--ui-text)!important';
    if (kind === 'border' && light > 0.5) return 'border-color:var(--ui-border)!important';
  }
}
function selector(token) {
  let depth = 0,
    split = -1;
  for (let i = 0; i < token.length; i++) {
    if (token[i] === '[') depth++;
    else if (token[i] === ']') depth--;
    else if (token[i] === ':' && !depth) split = i;
  }
  const base = token.slice(split + 1),
    value = declaration(base);
  if (!value) return;
  const variants = token
    .slice(0, split < 0 ? 0 : split)
    .split(':')
    .filter(Boolean);
  let suffix = '',
    media = '',
    prefix = '';
  for (const variant of variants) {
    if (['hover', 'focus', 'focus-visible', 'active', 'disabled', 'checked'].includes(variant))
      suffix += ':' + variant;
    else if (variant === 'dark') continue;
    else if (variant === 'aria-selected') suffix += '[aria-selected="true"]';
    else if (variant.startsWith('data-[') && variant.endsWith(']'))
      suffix += '[' + variant.slice(6, -1) + ']';
    else if (variant === 'group-hover') prefix = '.group:hover ';
    else if ({ sm: 640, md: 768, lg: 1024, xl: 1280, '2xl': 1536 }[variant])
      media = `(min-width:${{ sm: 640, md: 768, lg: 1024, xl: 1280, '2xl': 1536 }[variant]}px)`;
    else return;
  }
  const rule = `:root body ${prefix}${escape(token)}${suffix}${exclusions}{${value}}`;
  return media ? `@media ${media}{${rule}}` : rule;
}
const rules = [...tokens].sort().map(selector).filter(Boolean);
const target = path.join(source, 'styles/dark-theme-utilities.css');
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(
  target,
  '/* Generated by scripts/build-dark-theme.cjs. App surfaces only; authored content is excluded. */\n@media screen {\n' +
    rules.join('\n') +
    '\n}\n',
);
console.log(
  JSON.stringify({
    sourceFiles: files.length,
    legacyColorRules: rules.length,
    output: path.relative(root, target),
  }),
);
