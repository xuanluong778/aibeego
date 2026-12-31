const fs = require('node:fs');
const path = require('node:path');
const environments = require('./environments.json');

function origin(value, expected, field) {
  const raw = String(value || expected).trim();
  let parsed;
  try { parsed = new URL(raw); } catch { throw new Error(`Invalid ${field}`); }
  if (parsed.username || parsed.password || parsed.search || parsed.hash ||
      !['', '/'].includes(parsed.pathname) || parsed.origin !== expected) {
    throw new Error(`${field} does not match the selected deployment environment`);
  }
  return expected;
}

function linuxPath(value, field) {
  const raw = String(value || '').trim();
  if (!/^\/[A-Za-z0-9._/-]+$/.test(raw) || raw.split('/').includes('..') ||
      /REPLACE|<|>/.test(raw)) {
    throw new Error(`${field} must be an explicit verified absolute Linux path`);
  }
  return raw;
}

function validate(target, env = process.env) {
  if (!['local', 'dev', 'production'].includes(target)) throw new Error('Unsupported deployment environment');
  const selected = environments[target];
  const result = {
    environment: target,
    app_url: origin(env.NEXT_PUBLIC_APP_URL, selected.app_url, 'NEXT_PUBLIC_APP_URL'),
    api_url: origin(env.NEXT_PUBLIC_API_URL, selected.api_url, 'NEXT_PUBLIC_API_URL'),
    ws_url: origin(env.NEXT_PUBLIC_WS_URL, selected.ws_url, 'NEXT_PUBLIC_WS_URL'),
  };
  origin(env.PUBLIC_DOMAIN_URL, selected.app_url, 'PUBLIC_DOMAIN_URL');
  if (env.NEXT_PUBLIC_CDN_URL) {
    const allowed = [selected.cdn_url, ...(selected.legacy_cdn_urls || [])].filter(Boolean);
    if (!allowed.some(url => {
      try { origin(env.NEXT_PUBLIC_CDN_URL, url, 'NEXT_PUBLIC_CDN_URL'); return true; }
      catch { return false; }
    })) throw new Error('NEXT_PUBLIC_CDN_URL does not match the selected deployment environment');
  }
  if (target === 'dev' && env.DEPLOY_GIT_REF &&
      !['dev', 'refs/heads/dev'].includes(env.DEPLOY_GIT_REF)) {
    throw new Error('DEV pipeline only accepts the dev branch');
  }
  if (target === 'production') {
    result.repo_dir = linuxPath(env.VPS_REPO_DIR, 'VPS_REPO_DIR');
    result.docker_dir = linuxPath(env.VPS_DOCKER_DIR, 'VPS_DOCKER_DIR');
    const ref = env.DEPLOY_GIT_REF || 'main';
    if (!['main', 'refs/heads/main'].includes(ref) &&
        !/^[a-f0-9]{40}$/.test(ref) && !/^(?:refs\/tags\/)?v\d[\w.-]*$/.test(ref)) {
      throw new Error('Production requires main, a release tag or a full commit SHA');
    }
  }
  return result;
}

if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    if (args.some((arg, i) => i > 0 && arg !== '--github-output')) throw new Error('Unknown argument');
    const result = validate(args[0]);
    if (args.includes('--github-output')) {
      if (!process.env.GITHUB_OUTPUT) throw new Error('GITHUB_OUTPUT is required');
      fs.appendFileSync(path.resolve(process.env.GITHUB_OUTPUT),
        Object.entries(result).map(([key, value]) => `${key}=${value}\n`).join(''));
    }
    console.log(JSON.stringify(result));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { validate };
