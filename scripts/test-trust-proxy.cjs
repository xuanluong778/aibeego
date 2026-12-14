const h = require('./helpers/security-regression-harness.cjs');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const express = require('express');
const { configureTrustProxy } = h.functions('apps/api/src/common/utils/trust-proxy.ts', ['configureTrustProxy']);

async function probe(setting, forwarded, expectedIp) {
  const app = express();
  configureTrustProxy(app, setting);
  app.get('/probe', (req, res) => res.json({ ip: req.ip }));
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
    const response = await fetch(`http://127.0.0.1:${server.address().port}/probe`, { headers: { 'X-Forwarded-For': forwarded } });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).ip, expectedIp);
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    assert.equal(server.listening, false);
  }
}

test('Default one-proxy deployment preserves its existing client IP contract', async () => {
  await probe(undefined, '203.0.113.9', '203.0.113.9');
});
test('Two-proxy K3s path returns the client behind Nginx and Traefik', async () => {
  await probe('2', '203.0.113.9, 10.42.0.1', '203.0.113.9');
});
test('An untrusted prefix cannot replace the nearest client; invalid hop settings fail', async () => {
  await probe('2', '198.51.100.99, 203.0.113.9, 10.42.0.1', '203.0.113.9');
  await probe('0', '198.51.100.99', '127.0.0.1');
  for (const value of ['6', '-1', 'all', '2evil']) {
    assert.throws(() => configureTrustProxy(express(), value), /TRUST_PROXY must be/);
  }
});
