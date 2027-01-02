// Source units only: no application bootstrap, database connections or HTTP calls.
const h = require('./helpers/security-regression-harness.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const nest = require('@nestjs/common');
const org = 'org-a',
  otherOrg = 'org-b',
  employeeId = 'employee',
  userId = 'employee-user';
const actor = {
  id: 'hr',
  organizationId: org,
  role: 'HR',
  accountScope: 'FULL',
  permissions: ['hrm.account.manage', 'hrm.employee.write'],
};
const sql = (strings, ...values) => ({ strings, values });
const Prisma = { sql };
const status = (code) => (error) => error.getStatus?.() === code;
const clone = (value) => structuredClone(value);
const json = (value) => JSON.parse(JSON.stringify(value));
const authFile = 'apps/api/src/auth/auth.service.ts';
const hrFile = 'apps/api/src/hrm/hrm-employees.service.ts';
const employeeFile = 'apps/api/src/employees/employees.service.ts';
const sessionsFile = 'apps/api/src/auth/auth-sessions.service.ts';
const lpFile = 'apps/api/src/landing-pages/landing-pages.service.ts';
const rateFile = 'apps/api/src/common/services/rate-limit.service.ts';
const SYSTEM_ROLES = Object.fromEntries(
  ['OWNER', 'MANAGER', 'HR', 'MARKETING', 'SALE', 'TECHNICIAN'].map((r) => [r, r]),
);
const rbacFile = 'apps/api/src/hrm/hrm-role.rbac.ts';
const rbac = h.functions(
  rbacFile,
  ['roleAuthorityRank', 'isPrivileged', 'assertCanResetEmployeePassword'],
  {
    ...nest,
    SYSTEM_ROLES,
    canonicalizeRoleCode: (code) => code,
    ...h.constants(rbacFile, ['RANK', 'HRM_ACCOUNT_MANAGE_PERMISSION'], { SYSTEM_ROLES }),
  },
);
const { revokeEmployeeCredentials } = h.functions(
  'apps/api/src/auth/employee-credentials.ts',
  ['revokeEmployeeCredentials'],
  { ...nest, ...rbac, Prisma, AuthTokenType: { PASSWORD_RESET: 'PASSWORD_RESET' } },
);
const activeIdentity = h.constants(sessionsFile, ['AUTH_ACTIVE_IDENTITY_WHERE']);
const { accessSessionValid } = h.functions(sessionsFile, ['accessSessionValid'], activeIdentity);

// Transactional in-memory adapter with rollback, query predicates and state joins.
function database() {
  const now = Date.now();
  let state = {
    organizations: [
      { id: org, isActive: true },
      { id: otherOrg, isActive: true },
    ],
    users: [org, otherOrg].map((organizationId, i) => ({
      id: i ? 'other-user' : userId,
      employeeId: i ? 'other-employee' : employeeId,
      organizationId,
      roleId: 'role-tech',
      role: { code: 'TECHNICIAN' },
      isActive: true,
      deletedAt: null,
      passwordHash: 'old-hash',
      accountScope: 'FULL',
      createdAt: new Date(0),
      sessionEnforcedAt: new Date(now + 100),
      legacyTokensRevokedAt: null,
    })),
    employees: [
      { id: employeeId, organizationId: org, isActive: true, status: 'ACTIVE', name: 'Fixture' },
      {
        id: 'other-employee',
        organizationId: otherOrg,
        isActive: true,
        status: 'ACTIVE',
        name: 'Other fixture',
      },
    ],
    sessions: [
      {
        id: 'session-old',
        rotationRootId: 'root',
        userId,
        organizationId: org,
        tokenHash: crypto.createHash('sha256').update('refresh-fixture').digest('hex'),
        revokedAt: null,
        expiresAt: new Date(now + 600000),
      },
      {
        id: 'session-rotation',
        rotationRootId: 'root',
        userId,
        organizationId: org,
        revokedAt: null,
        expiresAt: new Date(now + 600000),
      },
      {
        id: 'other-session',
        userId: 'other-user',
        organizationId: otherOrg,
        revokedAt: null,
        expiresAt: new Date(now + 600000),
      },
    ],
    challenges: [{ id: 'challenge', userId, usedAt: null, expiresAt: new Date(now + 600000) }],
    tokens: [{ id: 'reset', userId, type: 'PASSWORD_RESET', usedAt: null }],
  };
  const trace = [];
  let failSessions = false;
  function matches(row, where = {}, s) {
    return Object.entries(where).every(([key, expected]) => {
      if (expected === undefined) return true;
      if (key === 'OR') return expected.some((part) => matches(row, part, s));
      if (key === 'AND') return expected.every((part) => matches(row, part, s));
      const value =
        key === 'organization'
          ? s.organizations.find((r) => r.id === row.organizationId)
          : key === 'user'
            ? s.users.find((r) => r.id === row.userId)
            : key === 'employee'
              ? s.employees.find((r) => r.id === row.employeeId)
              : row[key];
      if (expected && typeof expected === 'object' && !(expected instanceof Date)) {
        if ('gt' in expected) return value > expected.gt;
        if ('not' in expected) return value !== expected.not;
        return !!value && matches(value, expected, s);
      }
      return value === expected;
    });
  }
  function client(s) {
    const join = (row, table) =>
      !row
        ? null
        : table === 'users'
          ? {
              ...row,
              organization: { ...s.organizations.find((o) => o.id === row.organizationId) },
            }
          : table === 'employees'
            ? {
                ...row,
                user: s.users.find((u) => u.employeeId === row.id),
                _count: { documents: 0 },
              }
            : { ...row };
    function model(table) {
      return {
        findUnique: async ({ where }) =>
          join(
            s[table].find((r) => matches(r, where, s)),
            table,
          ),
        findFirst: async ({ where }) =>
          join(
            s[table].find((r) => matches(r, where, s)),
            table,
          ),
        findMany: async ({ where = {} } = {}) =>
          s[table].filter((r) => matches(r, where, s)).map((r) => join(r, table)),
        update: async ({ where, data }) => {
          const row = s[table].find((r) => matches(r, where, s));
          if (!row) throw new Error('Fixture row missing');
          Object.assign(row, data);
          return join(row, table);
        },
        updateMany: async ({ where, data }) => {
          trace.push(`update:${table}`);
          if (table === 'sessions' && failSessions)
            throw new Error('Injected session write failure');
          let count = 0;
          for (const row of s[table])
            if (matches(row, where, s)) {
              Object.assign(row, data);
              count++;
            }
          return { count };
        },
        create: async ({ data }) => {
          s[table].push({ ...data });
          return data;
        },
      };
    }
    return {
      user: model('users'),
      organization: model('organizations'),
      employee: model('employees'),
      authSession: model('sessions'),
      authLoginChallenge: model('challenges'),
      authToken: model('tokens'),
      $executeRaw: async (statement) => {
        trace.push(`lock:${statement.values.join()}`);
      },
      $queryRaw: async () => [{ rotation_root_id: 'root' }],
    };
  }
  const db = new Proxy(
    {},
    {
      get(_target, key) {
        if (key === '$transaction')
          return async (callback) => {
            const pending = clone(state);
            const result = await callback(client(pending));
            state = pending;
            trace.push('commit');
            return result;
          };
        return client(state)[key];
      },
    },
  );
  return {
    db,
    state: () => state,
    trace,
    failSessions: () => {
      failSessions = true;
    },
  };
}
const claims = () => ({
  sub: userId,
  organizationId: org,
  sid: 'root',
  type: 'access',
  exp: Math.floor(Date.now() / 1000) + 600,
});
const audit = { log: async () => {} };

test('5. Access and legacy tokens are denied by fresh organization state', async () => {
  const f = database();
  assert.equal(await accessSessionValid(f.db, claims()), true);
  const legacy = {
    ...claims(),
    sid: undefined,
    type: undefined,
    iat: Math.floor(Date.now() / 1000),
  };
  assert.equal(await accessSessionValid(f.db, legacy), true);
  f.state().organizations[0].isActive = false;
  assert.equal(await accessSessionValid(f.db, claims()), false);
  assert.equal(await accessSessionValid(f.db, legacy), false);
  assert.equal(
    await accessSessionValid(f.db, {
      ...claims(),
      sub: 'other-user',
      organizationId: otherOrg,
      sid: 'other-session',
    }),
    true,
  );
});

test('5. Organization lock revokes current/rotated/legacy sessions and challenges; unlock never restores them', async () => {
  const f = database();
  let notified = 0;
  const service = Object.assign(
    h.methods('apps/api/src/platform-admin/platform-admin.service.ts', ['setOrganizationActive'], {
      ...nest,
      Prisma,
    }),
    {
      prisma: f.db,
      audit,
      auth: {
        notifyOrganizationRevoked: async (id) => {
          assert.equal(id, org);
          assert.equal(f.trace.at(-1), 'commit');
          notified++;
        },
      },
    },
  );
  await service.setOrganizationActive(actor, org, { isActive: false });
  assert.ok(
    f
      .state()
      .sessions.slice(0, 2)
      .every((r) => r.revokedAt),
  );
  assert.equal(f.state().sessions[2].revokedAt, null);
  assert.ok(f.state().users[0].legacyTokensRevokedAt);
  assert.ok(f.state().challenges[0].usedAt);
  assert.equal(f.state().users[1].legacyTokensRevokedAt, null);
  assert.ok(f.trace[0].includes('auth-org:org-a'));
  await service.setOrganizationActive(actor, org, { isActive: true });
  assert.equal(await accessSessionValid(f.db, claims()), false);
  assert.equal(
    await accessSessionValid(f.db, {
      ...claims(),
      sid: undefined,
      type: undefined,
      iat: Math.floor(Date.now() / 1000),
    }),
    false,
  );
  assert.equal(notified, 2);
});

test('5. Refresh and token issuance reject organization locks, including a lock after the initial read', async () => {
  const f = database();
  let signed = 0;
  const service = Object.assign(
    h.methods(authFile, ['refresh', 'issueTokens'], {
      ...nest,
      Prisma,
      ...activeIdentity,
      hashToken: (s) => crypto.createHash('sha256').update(s).digest('hex'),
    }),
    {
      prisma: f.db,
      refreshSecret: () => 'fixture',
      jwt: {
        verifyAsync: async () => ({ sub: userId, sid: 'session-old', type: 'refresh' }),
        signAsync: async () => {
          signed++;
          return 'fixture-token';
        },
      },
      rateLimit: { assertWithinLimit: async () => {} },
    },
  );
  const original = f.db.$transaction;
  service.prisma = new Proxy(f.db, {
    get(target, key) {
      if (key === '$transaction')
        return (callback) => {
          f.state().organizations[0].isActive = false;
          return original(callback);
        };
      return target[key];
    },
  });
  await assert.rejects(service.refresh('refresh-fixture'), status(401));
  assert.equal(signed, 0);
  assert.equal(f.state().sessions[0].revokedAt, null);
  assert.ok(f.trace.indexOf('lock:auth-org:org-a') < f.trace.indexOf('update:sessions'));
  await assert.rejects(service.refresh('refresh-fixture'), status(401));
  await assert.rejects(service.issueTokens(f.state().users[0], {}, f.db), status(401));
  assert.equal(signed, 0);
});

test('5. Organization socket revocation includes WORK_ONLY sockets and leaves other organizations connected', async () => {
  const disconnected = [];
  const sockets = [org, org, otherOrg].map((organizationId, i) => ({
    data: { organizationId, accountScope: i ? 'WORK_ONLY' : 'FULL' },
    emit() {},
    disconnect() {
      disconnected.push(i);
    },
  }));
  const service = Object.assign(
    h.methods('apps/api/src/events/events.gateway.ts', ['revokeOrganization']),
    { server: { fetchSockets: async () => sockets } },
  );
  await service.revokeOrganization(org);
  assert.deepEqual(disconnected, [0, 1]);
});

test('6. Historical inactive/terminated employee identities are denied without changing DB state', async () => {
  for (const variant of ['inactive', 'terminated']) {
    const f = database();
    if (variant === 'inactive') f.state().employees[0].isActive = false;
    else f.state().employees[0].status = 'TERMINATED';
    assert.equal(f.state().users[0].isActive, true);
    assert.equal(await accessSessionValid(f.db, claims()), false);
    assert.equal(f.state().users[0].isActive, true);
  }
});

test('6. Credential changes revoke all session generations, reset links and challenges in the same commit', async () => {
  const f = database();
  await f.db.$transaction((tx) =>
    revokeEmployeeCredentials(tx, org, employeeId, { passwordHash: 'new-hash' }, actor, userId),
  );
  assert.equal(f.state().users[0].passwordHash, 'new-hash');
  assert.ok(f.state().users[0].legacyTokensRevokedAt);
  assert.ok(
    f
      .state()
      .sessions.slice(0, 2)
      .every((r) => r.revokedAt),
  );
  assert.ok(f.state().challenges[0].usedAt);
  assert.ok(f.state().tokens[0].usedAt);
  assert.equal(f.state().sessions[2].revokedAt, null);
  assert.ok(f.trace[0].includes(userId));
});

function hrService(f, notifications) {
  return Object.assign(
    h.methods(hrFile, ['resetPassword', 'update', 'deactivate', 'parseDate'], {
      ...nest,
      ...rbac,
      revokeEmployeeCredentials,
      BCRYPT_ROUNDS: 12,
      bcrypt: { hash: async () => 'new-hash' },
      EmployeeStatus: { TERMINATED: 'TERMINATED' },
      employeeListInclude: {},
    }),
    {
      prisma: f.db,
      audit,
      ensureEmployee: async () => clone(f.state().employees[0]),
      findOne: async () => clone(f.state().employees[0]),
      auth: {
        notifyCredentialsRevoked: async (id, organizationId) => {
          assert.equal(f.trace.at(-1), 'commit');
          assert.equal(organizationId, org);
          notifications.push(id);
        },
      },
    },
  );
}
test('6. HR password reset notifies after commit and rolls back the new password if session revocation fails', async () => {
  const f = database(),
    notifications = [];
  const service = hrService(f, notifications);
  await service.resetPassword(org, employeeId, { password: 'fixture' }, { auth: actor });
  assert.equal(f.state().users[0].passwordHash, 'new-hash');
  assert.deepEqual(notifications, [userId]);
  const failed = database(),
    noNotifications = [];
  failed.failSessions();
  await assert.rejects(
    hrService(failed, noNotifications).resetPassword(
      org,
      employeeId,
      { password: 'fixture' },
      { auth: actor },
    ),
    /Injected/,
  );
  assert.equal(failed.state().users[0].passwordHash, 'old-hash');
  assert.equal(failed.state().users[0].legacyTokensRevokedAt, null);
  assert.deepEqual(noNotifications, []);
});

test('6. HR deactivate/status/PATCH and legacy deactivate/PATCH all disable the linked account', async () => {
  for (const operation of [
    'deactivate',
    'hr-inactive',
    'terminated',
    'legacy-remove',
    'legacy-inactive',
  ]) {
    const f = database(),
      notifications = [],
      meta = { auth: actor };
    const service = hrService(f, notifications);
    const legacy = Object.assign(
      h.methods(employeeFile, ['update', 'remove'], {
        ...nest,
        revokeEmployeeCredentials,
        EMPLOYEE_USER_SELECT: {},
      }),
      {
        prisma: f.db,
        audit,
        auth: service.auth,
        findOne: async () => clone(f.state().employees[0]),
      },
    );
    if (operation === 'deactivate') await service.deactivate(org, employeeId, meta);
    if (operation === 'hr-inactive')
      await service.update(org, employeeId, { isActive: false }, meta);
    if (operation === 'terminated')
      await service.update(org, employeeId, { status: 'TERMINATED' }, meta);
    if (operation === 'legacy-remove') await legacy.remove(org, employeeId, meta);
    if (operation === 'legacy-inactive')
      await legacy.update(org, employeeId, { isActive: false }, meta);
    assert.equal(f.state().employees[0].isActive, false, operation);
    assert.equal(f.state().users[0].isActive, false, operation);
    assert.equal(await accessSessionValid(f.db, claims()), false, operation);
    assert.deepEqual(notifications, [userId], operation);
  }
});

test('6. Revocation rejects cross-tenant, missing permission, higher role and self-disable targets', async () => {
  for (const variant of ['foreign', 'no-permission', 'higher-role', 'self']) {
    const f = database();
    let operator = actor,
      organizationId = org;
    if (variant === 'foreign') organizationId = otherOrg;
    if (variant === 'no-permission') operator = { ...actor, permissions: [] };
    if (variant === 'higher-role') f.state().users[0].role.code = 'OWNER';
    if (variant === 'self') operator = { ...actor, id: userId };
    await assert.rejects(
      f.db.$transaction((tx) =>
        revokeEmployeeCredentials(
          tx,
          organizationId,
          employeeId,
          { isActive: false },
          operator,
          userId,
        ),
      ),
      variant === 'foreign' ? status(409) : status(403),
    );
    assert.equal(f.state().users[0].isActive, true);
    assert.equal(f.state().sessions[0].revokedAt, null);
  }
});

test('7. Duplicate global slugs never select a tenant for page, cache scope, lead or tracking', async () => {
  const rows = [org, otherOrg].map((organizationId, i) => ({
    id: `page-${i}`,
    organizationId,
    slug: 'shared',
    publishedSpec: { seo: {} },
    status: 'PUBLISHED',
    publishedAt: new Date(i * 1000),
  }));
  let writes = 0;
  const service = Object.assign(
    h.methods(
      lpFile,
      [
        'resolvePublishedPage',
        'getPublicBySlug',
        'getPublicCacheScope',
        'submitPublicLead',
        'trackPublicEvent',
      ],
      {
        ...nest,
        LandingPageStatus: { PUBLISHED: 'PUBLISHED' },
        isPlatformDomainKey: () => false,
        sanitizeLandingPageChatbotConfig: () => null,
        sanitizeLandingPageContactConfig: () => null,
        buildLandingPageContactPublicConfig: () => null,
        ...h.functions(
          'apps/api/src/landing-pages/landing-page-form-contract.ts',
          [
            'canonical',
            'visibleBlock',
            'htmlForms',
            'publishedLeadTarget',
            'publishedFormVersion',
            'publishedFormVersions',
          ],
          {
            createHmac: require('node:crypto').createHmac,
            resolveLeadFormBlockFromSpec: () => null,
          },
        ),
      },
    ),
    {
      prisma: {
        landingPage: {
          findMany: async ({ where, take }) => {
            assert.equal(take, 2);
            return rows
              .filter(
                (r) =>
                  r.slug === where.slug &&
                  r.status === where.status &&
                  (!where.organizationId || r.organizationId === where.organizationId),
              )
              .slice(0, take);
          },
        },
        landingPageEvent: {
          create: async () => {
            writes++;
          },
        },
      },
      parseSpec: (s) => s,
      toPublicSpec: (s) => s,
      buildPublicChatbotConfig: async () => null,
    },
  );
  assert.equal(await service.resolvePublishedPage('shared'), null);
  await assert.rejects(service.getPublicBySlug('shared'), status(404));
  await assert.rejects(service.getPublicCacheScope('shared'), status(404));
  await assert.rejects(service.submitPublicLead('shared', {}), status(404));
  await assert.rejects(service.trackPublicEvent('shared', {}), status(404));
  assert.equal(writes, 0);
  assert.equal((await service.getPublicBySlug('shared', org)).cacheScope.organizationId, org);
  assert.equal(
    (await service.getPublicBySlug('shared', otherOrg)).cacheScope.organizationId,
    otherOrg,
  );
  assert.equal(await service.resolvePublishedPage('missing'), null);
  rows.pop();
  assert.equal((await service.getPublicBySlug('shared')).id, 'page-0');
});

test('7. Next page resolves scope without caching and refuses cached data from another page/tenant', async () => {
  const file = 'apps/web/src/lib/landing-page-public-fetch.ts';
  assert.ok(h.parse('apps/web/src/app/p/[slug]/page.tsx').getText().includes('@/lib/landing-page-public-fetch'));
  assert.ok(
    h
      .parse('apps/web/src/app/p/[slug]/cam-on/page.tsx')
      .getText()
      .includes('@/lib/landing-page-public-fetch'),
  );
  const scope = { organizationId: org, pageId: 'page-a', slug: 'shared' };
  let mode = 'ambiguous',
    calls = [];
  const service = h.functions(file, ['resolveCacheScope', 'fetchPublic'], {
    landingPagePublicApiBase: () => 'https://fixture.invalid',
    landingPagePublicCacheTags: (s) => [`org:${s.organizationId}`],
    fetch: async (url, options) => {
      calls.push({ url, options });
      const isScope = url.endsWith('/cache-scope');
      return {
        ok: !(isScope && mode === 'ambiguous'),
        json: async () =>
          isScope
            ? scope
            : { cacheScope: mode === 'mismatch' ? { ...scope, organizationId: otherOrg } : scope },
      };
    },
  });
  assert.equal(await service.fetchPublic('shared'), null);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].options.cache, 'no-store');
  mode = 'mismatch';
  calls = [];
  assert.equal(await service.fetchPublic('shared'), null);
  assert.ok(calls[1].url.endsWith('?organizationId=org-a'));
  mode = 'valid';
  calls = [];
  assert.deepEqual(json((await service.fetchPublic('shared')).cacheScope), scope);
  assert.deepEqual(json(calls[1].options.next.tags), ['org:org-a']);
});

test('8. Branch mutation metadata and actual permission guard deny staff even in shadow mode', () => {
  const metadata = h.constants('apps/api/src/common/decorators/require-permissions.decorator.ts', [
    'PERMISSIONS_KEY',
    'PERMISSIONS_ENFORCE_KEY',
  ]);
  const decorators = h.constants(
    'apps/api/src/common/decorators/require-permissions.decorator.ts',
    ['RequirePermissions', 'RequirePermissionsEnforced'],
    { ...nest, ...metadata },
  );
  const noop = () => () => {};
  class PermissionMarker {}
  const Controller = h.sourceClass(
    'apps/api/src/organizations/organizations.controller.ts',
    'OrganizationsController',
    {
      ...nest,
      ...decorators,
      JwtAuthGuard: class {},
      TenantGuard: class {},
      PermissionsGuard: PermissionMarker,
      CurrentUser: noop,
    },
  );
  const guard = Object.assign(
    h.methods('apps/api/src/common/guards/permissions.guard.ts', ['canActivate'], {
      ...nest,
      ...metadata,
      SYSTEM_ROLES,
    }),
    {
      reflector: {
        getAllAndOverride: (key, targets) =>
          targets.map((target) => Reflect.getMetadata(key, target)).find((v) => v !== undefined),
      },
    },
  );
  const previous = process.env.HRM_PERMISSIONS_ENFORCE;
  process.env.HRM_PERMISSIONS_ENFORCE = 'false';
  try {
    for (const name of ['createBranch', 'updateBranch', 'deleteBranch']) {
      assert.equal(
        Reflect.getMetadata(metadata.PERMISSIONS_ENFORCE_KEY, Controller.prototype[name]),
        true,
      );
      assert.ok(
        Reflect.getMetadata('__guards__', Controller.prototype[name]).includes(PermissionMarker),
      );
      for (const user of [
        { ...actor, permissions: [] },
        { ...actor, role: 'OWNER' },
        { ...actor, permissions: ['settings.manage'] },
      ]) {
        const ctx = {
          getHandler: () => Controller.prototype[name],
          getClass: () => Controller,
          switchToHttp: () => ({ getRequest: () => ({ user }) }),
        };
        if (user.role !== 'OWNER' && !user.permissions.includes('settings.manage'))
          assert.throws(() => guard.canActivate(ctx), status(403));
        else assert.equal(guard.canActivate(ctx), true);
      }
    }
  } finally {
    if (previous === undefined) delete process.env.HRM_PERMISSIONS_ENFORCE;
    else process.env.HRM_PERMISSIONS_ENFORCE = previous;
  }
});

test('8. Authorized branch writes remain scoped to the current organization', async () => {
  const rows = [
    { id: 'a', organizationId: org, name: 'A', isActive: true },
    { id: 'b', organizationId: otherOrg, name: 'B', isActive: true },
  ];
  let writes = 0;
  const prisma = {
    branch: {
      findFirst: async ({ where }) =>
        rows.find((row) => row.id === where.id && row.organizationId === where.organizationId) ??
        null,
      count: async ({ where }) =>
        rows.filter((row) => row.organizationId === where.organizationId && row.isActive).length,
      create: async ({ data }) => {
        writes++;
        const row = { id: 'new', ...data };
        rows.push(row);
        return row;
      },
      update: async ({ where, data }) => {
        writes++;
        const row = rows.find((r) => r.id === where.id);
        Object.assign(row, data);
        return row;
      },
    },
  };
  class PlanPolicy {
    constructor(db) {
      this.db = db;
    }
    async resource(organizationId, name, count, write) {
      assert.equal(organizationId, org);
      assert.equal(name, 'branches');
      await count(this.db);
      return write(this.db);
    }
  }
  const service = Object.assign(
    h.methods(
      'apps/api/src/organizations/organizations.service.ts',
      ['createBranch', 'updateBranch', 'deleteBranch', 'ensureBranch'],
      { ...nest, PlanPolicy },
    ),
    { prisma },
  );
  await assert.rejects(service.updateBranch(org, 'b', { name: 'Changed' }), status(404));
  await assert.rejects(service.deleteBranch(org, 'b'), status(404));
  assert.equal(writes, 0);
  assert.equal(
    (await service.createBranch(org, { name: 'New', organizationId: otherOrg })).organizationId,
    org,
  );
  assert.equal(rows[1].name, 'B');
  assert.equal(rows[1].isActive, true);
});

function rateLimiter(settings = {}, redis) {
  let now = 100000,
    cleanup,
    destroyed = false;
  class Clock extends Date {
    static now() {
      return now;
    }
  }
  const SourceClass = h.sourceClass(rateFile, 'RateLimitService', {
    ...nest,
    REDIS_CLIENT: 'fixture-redis',
    ...crypto,
    ...h.constants(rateFile, ['RATE_LIMIT_SCRIPT']),
    Date: Clock,
    setInterval: (callback) => {
      cleanup = callback;
      return { unref() {} };
    },
    clearInterval: () => {
      destroyed = true;
    },
  });
  const service = new SourceClass(redis, {
    get: (name, fallback) => String(settings[name] ?? fallback),
  });
  return {
    service,
    advance: (ms) => {
      now += ms;
    },
    cleanup: () => cleanup(),
    destroyed: () => destroyed,
  };
}
test('9. Local limiter bounds keys/hits, preserves active quotas at capacity and cleans idle expired buckets', async () => {
  const f = rateLimiter({ RATE_LIMIT_MAX_KEYS: 2, RATE_LIMIT_MAX_HITS: 3 });
  await f.service.assertWithinLimit('a', 2, 1000);
  await f.service.assertWithinLimit('a', 2, 1000);
  await assert.rejects(f.service.assertWithinLimit('a', 2, 1000), status(429));
  await f.service.assertWithinLimit('b', 2, 1000);
  await assert.rejects(f.service.assertWithinLimit('c', 2, 1000), status(429));
  await assert.rejects(f.service.assertWithinLimit('a', 2, 1000), status(429));
  assert.equal(f.service.hits.size, 2);
  assert.equal(f.service.storedHits, 3);
  assert.ok([...f.service.hits.keys()].every((key) => /^[a-f0-9]{64}$/.test(key)));
  f.advance(1000);
  f.cleanup();
  assert.equal(f.service.hits.size, 0);
  assert.equal(f.service.storedHits, 0);
  await f.service.assertWithinLimit('c', 2, 1000);
  f.service.onModuleDestroy();
  assert.equal(f.destroyed(), true);
});
test('9. Aggregate quota cannot be bypassed by changing keys; sliding window boundary resets correctly', async () => {
  const f = rateLimiter({ RATE_LIMIT_GLOBAL_CHECKS_PER_MINUTE: 3 });
  for (const key of ['a', 'b', 'c']) await f.service.assertWithinLimit(key, 1, 1000);
  await assert.rejects(f.service.assertWithinLimit('d', 1, 1000), status(429));
  f.advance(60000);
  await f.service.assertWithinLimit('d', 1, 1000);
  await assert.rejects(f.service.assertWithinLimit('d', 1, 1000), status(429));
  f.advance(1000);
  await f.service.assertWithinLimit('d', 1, 1000);
});
test('9. Redis path uses shared atomic budgets and never falls back locally after Redis failure', async () => {
  let result = 1,
    failed = false,
    captured;
  const redis = {
    status: 'ready',
    eval: async (...args) => {
      captured = args;
      if (failed) throw new Error('Fixture unavailable');
      return result;
    },
  };
  const f = rateLimiter({}, redis);
  await f.service.assertWithinLimit('private-email@test.invalid', 2, 1000);
  assert.equal(captured[1], 4);
  assert.ok(captured.slice(2, 6).every((key) => key.includes('{api}')));
  assert.ok(!captured[2].includes('private-email'));
  result = 0;
  await assert.rejects(
    f.service.assertWithinLimit('private-email@test.invalid', 2, 1000),
    status(429),
  );
  failed = true;
  await assert.rejects(f.service.assertWithinLimit('new', 2, 1000), status(503));
  redis.status = 'reconnecting';
  await assert.rejects(f.service.assertWithinLimit('new', 2, 1000), status(503));
  assert.equal(f.service.hits.size, 0);
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    await assert.rejects(
      rateLimiter().service.assertWithinLimit('missing-redis', 2, 1000),
      status(503),
    );
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});
test('9. All source quota callers await the asynchronous decision; rejected OTP quota has no DB/mail side effect', async () => {
  const collectTs = (dir) => {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...collectTs(full));
      else if (entry.isFile() && entry.name.endsWith('.ts')) out.push(full);
    }
    return out;
  };
  const files = collectTs(path.join(h.root, 'apps/api/src'))
    .filter((f) => fs.readFileSync(f, 'utf8').includes('assertWithinLimit'))
    .map((f) => path.relative(h.root, f).split(path.sep).join('/'))
    .filter((f) => !f.includes('rate-limit.service'))
    .sort();
  assert.ok(files.length > 0, 'Expected at least one assertWithinLimit caller');
  for (const file of files) {
    const source = h.parse(file);
    for (const call of h.nodes(
      source,
      (n) => h.ts.isCallExpression(n) && /assertWithinLimit$/.test(n.expression.getText(source)),
    ))
      assert.equal(h.ts.isAwaitExpression(call.parent), true, file);
  }
  const denied = new Proxy(
    {},
    {
      get() {
        throw new Error('Unexpected DB/mail access');
      },
    },
  );
  const service = Object.assign(
    h.methods(authFile, ['sendRegistrationOtp'], {
      ...nest,
      ...h.constants(authFile, ['OTP_SEND_EMAIL_LIMIT', 'OTP_SEND_IP_LIMIT', 'LOGIN_WINDOW_MS']),
    }),
    {
      prisma: denied,
      mail: denied,
      assertEmailAvailable: async (email) => ({ email }),
      rateLimit: {
        assertWithinLimit: async () => {
          await Promise.resolve();
          throw new nest.HttpException('Fixture rate limit', 429);
        },
      },
    },
  );
  await assert.rejects(service.sendRegistrationOtp({ email: 'fixture@test.invalid' }), status(429));
});
