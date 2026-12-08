// Run inside the deployed API container. Uses a disposable, verified fixture.
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@marketingspa/database');
const db = new PrismaClient();
const base = 'http://nginx/api/v1';
const tag = 'deploy-smoke-' + randomUUID();
const email = tag + '@example.test';
let org;
let role;
let user;
async function main() {
  org = await db.organization.create({ data: { name: 'Deployment smoke fixture', slug: tag } });
  role = await db.role.create({ data: { organizationId: org.id, code: 'OWNER', name: 'Owner' } });
  const password = randomUUID() + '!A1';
  user = await db.user.create({ data: { email, emailNormalized: email, name: 'Deployment smoke', organizationId: org.id, roleId: role.id, passwordHash: await bcrypt.hash(password, 10), emailVerifiedAt: new Date() } });
  const login = await fetch(base + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  assert.ok(login.ok, 'Login HTTP status: ' + login.status);
  const body = await login.json();
  assert.ok(body.accessToken, 'Login returns access token');
  const cookie = login.headers.get('set-cookie');
  assert.ok(cookie && /HttpOnly/i.test(cookie), 'Refresh cookie is HttpOnly');
  assert.ok(!/;\s*Secure/i.test(cookie), 'Port 9999 HTTP cookie is usable');
  const me = await fetch(base + '/auth/me', { headers: { Authorization: 'Bearer ' + body.accessToken } });
  assert.equal(me.status, 200);
  assert.equal((await me.json()).id, user.id);
  const refresh = await fetch(base + '/auth/refresh', { method: 'POST', headers: { Cookie: cookie.split(';')[0] } });
  assert.ok(refresh.ok, 'Refresh HTTP status: ' + refresh.status);
  const updated = await refresh.json();
  assert.ok(updated.accessToken);
  const logout = await fetch(base + '/auth/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + updated.accessToken, Cookie: refresh.headers.get('set-cookie').split(';')[0] } });
  assert.ok(logout.ok, 'Logout HTTP status: ' + logout.status);
  console.log(JSON.stringify({ login: 'PASS', authenticatedProfile: 'PASS', cookieForHTTP9999: 'PASS', refresh: 'PASS', logout: 'PASS' }));
}
main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(async () => {
  try {
    await db.loginAttempt.deleteMany({ where: { email } });
    if (user) await db.user.delete({ where: { id: user.id } });
    if (role) await db.role.delete({ where: { id: role.id } });
    if (org) await db.organization.delete({ where: { id: org.id } });
    console.log('Disposable authentication fixture removed.');
  } finally { await db.$disconnect(); }
});
