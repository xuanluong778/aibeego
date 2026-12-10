// Offline regression: real source methods, mocked database/mail/token boundaries,
// React SSR for actual JSX sinks, and temporary files. No app bootstrap or live DB.
const h = require('./helpers/security-regression-harness.cjs');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const nest = require('@nestjs/common');
const authFile = 'apps/api/src/auth/auth.service.ts';
const docFile = 'apps/api/src/hrm/hrm-documents.service.ts';
const policyFile = 'apps/api/src/common/uploads/upload-policy.ts';
const policy = {
  ...h.constants(policyFile, [
    'BLOCKED_EXT',
    'EXT_RULES',
    'PUBLIC_UPLOAD_PREFIX',
    'SERVE_ALLOWED_EXT',
    'SERVE_BLOCKED_EXT',
    'PUBLIC_MEDIA_EXT',
    'PROFILE_EXTS',
    'PROFILE_MAX',
  ]),
  ...h.functions(policyFile, ['contentTypeForExt']),
};
Object.assign(
  policy,
  h.functions(policyFile, ['sanitizeOriginalName', 'randomStoredFilename', 'assertUploadFile'], {
    ...nest,
    ...policy,
    extname: path.extname,
    randomUUID: crypto.randomUUID,
  }),
);
const fileHelpers = h.functions(
  'apps/api/src/hrm/hrm-document-file.ts',
  [
    'assertHrmDocumentPermission',
    'pathname',
    'hrmDocumentFileKey',
    'isUploadDocumentUrl',
    'externalHrmDocumentUrl',
  ],
  { ...nest, ...policy, extname: path.extname },
);
const org = '11111111-1111-4111-8111-111111111111';
const otherOrg = '22222222-2222-4222-8222-222222222222';
const employeeId = '33333333-3333-4333-8333-333333333333';
const docId = '44444444-4444-4444-8444-444444444444';
const actor = {
  id: 'user',
  organizationId: org,
  accountScope: 'FULL',
  role: 'HR',
  email: 'hr@test.invalid',
  name: 'HR',
  permissions: ['hrm.document.read', 'hrm.document.write'],
};
const audit = { log: async () => {} };
const status = (expected) => (error) => error.getStatus?.() === expected;
const json = (value) => JSON.parse(JSON.stringify(value));

test('1. Legacy registration is denied before database, mail, session or token side effects', async () => {
  const denied = new Proxy(
    {},
    {
      get() {
        throw new Error('Unexpected dependency access');
      },
    },
  );
  const service = Object.assign(h.methods(authFile, ['register'], nest), {
    prisma: denied,
    mail: denied,
    jwt: denied,
    sessions: denied,
  });
  await assert.rejects(
    service.register({ email: 'owner@test.invalid', password: 'fixture', invitationId: 'fixture' }),
    (error) => status(403)(error) && error.getResponse().code === 'REGISTRATION_OTP_REQUIRED',
  );
});

test('1. OTP must be valid and claimed once before account creation and token issuance', async () => {
  const calls = [];
  const otp = '120045';
  const row = {
    id: 'otp',
    email: 'new@test.invalid',
    name: 'Test',
    organizationName: 'Test org',
    organizationSlug: 'test-org',
    passwordHash: 'fixture-hash',
    codeHash: crypto.createHash('sha256').update(otp).digest('hex'),
    expiresAt: new Date(Date.now() + 60000),
    attemptCount: 0,
    maxAttempts: 5,
    consumedAt: null,
    invalidatedAt: null,
  };
  const service = h.methods(authFile, ['verifyRegistrationOtp'], {
    ...nest,
    hashToken: (s) => crypto.createHash('sha256').update(s).digest('hex'),
    ...h.constants(authFile, ['OTP_VERIFY_IP_LIMIT', 'LOGIN_WINDOW_MS']),
  });
  Object.assign(service, {
    prisma: {
      registrationOtp: {
        findUnique: async () => ({ ...row }),
        update: async ({ data }) => {
          row.attemptCount++;
          return { ...row, ...data };
        },
        updateMany: async () => {
          calls.push('claim');
          if (row.consumedAt) return { count: 0 };
          row.consumedAt = new Date();
          return { count: 1 };
        },
      },
      organization: { findUnique: async () => null },
    },
    assertEmailAvailable: async () => ({ emailNormalized: row.email }),
    createRegisteredUser: async () => {
      assert.ok(row.consumedAt);
      calls.push('create');
      return { id: 'new-user', organizationId: org };
    },
    issueTokens: async () => {
      calls.push('tokens');
      return { accessToken: 'fixture-access' };
    },
    getCurrentUser: async () => ({ id: 'new-user' }),
    audit,
    lockReferralBestEffort: async () => {},
    ensureAffiliateProfileBestEffort: async () => {},
  });
  await assert.rejects(service.verifyRegistrationOtp('otp', '000000'), status(400));
  assert.deepEqual(calls, []);
  const result = await service.verifyRegistrationOtp('otp', otp);
  assert.equal(result.accessToken, 'fixture-access');
  assert.deepEqual(calls, ['claim', 'create', 'tokens']);
  await assert.rejects(service.verifyRegistrationOtp('otp', otp), status(400));
  assert.equal(calls.filter((s) => s === 'create').length, 1);
});

test('1. Google linking rejects unverified local credentials and preserves verified accounts', async () => {
  const user = {
    id: 'local',
    isActive: true,
    passwordHash: 'fixture-hash',
    email: 'local@test.invalid',
    googleSub: null,
    emailVerifiedAt: null,
    organizationId: org,
  };
  let updates = 0,
    tokens = 0;
  const service = h.methods(authFile, ['loginWithGoogle'], {
    ...nest,
    hashToken: (s) => crypto.createHash('sha256').update(s).digest('hex'),
    normalizeEmailForUniqueness: (s) => s,
    ...h.constants(authFile, ['MAX_GOOGLE_ATTEMPTS', 'GOOGLE_WINDOW_MS']),
  });
  Object.assign(service, {
    rateLimit: { assertWithinLimit() {} },
    googleVerifier: {
      verifyIdToken: async () => ({ email: user.email, googleSub: 'google-identity' }),
    },
    prisma: {
      user: {
        findFirst: async () => user,
        findUnique: async () => null,
        update: async ({ data }) => {
          updates++;
          assert.equal(data.passwordHash, undefined);
          return { ...user, ...data };
        },
      },
      loginAttempt: { create: async () => {} },
    },
    issueTokens: async () => {
      tokens++;
      return { accessToken: 'fixture-access' };
    },
    getCurrentUser: async () => ({ id: user.id }),
    audit,
  });
  await assert.rejects(
    service.loginWithGoogle('fixture-token'),
    (e) => status(403)(e) && e.getResponse().code === 'EMAIL_VERIFICATION_REQUIRED',
  );
  assert.equal(updates + tokens, 0);
  user.emailVerifiedAt = new Date();
  assert.equal((await service.loginWithGoogle('fixture-token')).accessToken, 'fixture-access');
  assert.equal(updates, 1);
  assert.equal(tokens, 1);
});

const sanitizer = h.functions(
  'packages/shared/src/landing-page-lifecycle.ts',
  [
    'safeElementMapKey',
    'safeInlineCssValue',
    'sanitizeElementFlagMap',
    'sanitizeInlineTextStylesMap',
    'sanitizeResponsiveInlineTextStylesMap',
    'sanitizeElementFreeLayoutsMap',
  ],
  {
    sanitizeTextBoxChrome: () => undefined,
    ELEMENT_FREE_MAX_X_PX: 2400,
    ELEMENT_FREE_MAX_Y_PX: 2400,
  },
);
test('2. Typography, responsive styles and layouts preserve valid design while rejecting HTML/declarations', () => {
  const valid = {
    fontFamily: '"Be Vietnam Pro", sans-serif',
    color: '#123456',
    fontSize: 24,
    backgroundImage: 'linear-gradient(90deg, red, blue)',
  };
  const result = sanitizer.sanitizeInlineTextStylesMap({
    'hero::title': valid,
    'unsafe<tag>::title': valid,
    'hero::bad': {
      fontFamily: '<invalid-font>',
      color: 'red;display:none',
      letterSpacing: '1px\\',
    },
  });
  assert.deepEqual(json(result['hero::title']), valid);
  assert.equal(result['unsafe<tag>::title'], undefined);
  assert.equal(result['hero::bad'], undefined);
  assert.equal(
    sanitizer.sanitizeResponsiveInlineTextStylesMap({ 'hero::title': { mobile: valid } })[
      'hero::title'
    ].mobile.fontSize,
    24,
  );
  assert.equal(
    sanitizer.sanitizeElementFlagMap({ 'hero::title': true, '<bad>': true })['<bad>'],
    undefined,
  );
  assert.deepEqual(
    json(sanitizer.sanitizeElementFreeLayoutsMap({ 'hero::title': { x: 10, y: 20 } })),
    { 'hero::title': { x: 10, y: 20 } },
  );
});

test('2. Actual dynamic style JSX stays inside style during React SSR, including old unsanitized records', () => {
  const rendererFile = 'apps/web/src/components/landing-pages/landing-page-renderer.tsx';
  const source = h.parse(rendererFile);
  const builders = h.functions(rendererFile, [
    'escCssAttr',
    'isLightCssColor',
    'buildElementHiddenCss',
    'buildInlineTextStyleCss',
  ]);
  // Inert markup sentinel: tests HTML structure; no script or event-handler payload.
  const sentinel = '</style><p data-security-sentinel="inert">marker</p>';
  const css = builders.buildInlineTextStyleCss({
    meta: { inlineTextStyles: { 'hero::title': { fontFamily: sentinel } } },
  });
  const { renderToStaticMarkup } = require('react-dom/server');
  const { load } = require('cheerio');
  const sinks = h.nodes(
    source,
    (n) =>
      h.ts.isJsxElement(n) &&
      n.openingElement.tagName.getText(source) === 'style' &&
      /data-lp-(?:custom-css|element-hidden-css)=/.test(n.openingElement.getText(source)),
  );
  assert.equal(sinks.length, 2);
  for (const sink of sinks) {
    const element = h.evaluate(`(${sink.getText(source)});`, { css });
    const html = renderToStaticMarkup(element);
    assert.equal(load(html)('p[data-security-sentinel]').length, 0);
    assert.equal((html.match(/<\/style>/gi) || []).length, 1);
    assert.ok(html.includes('marker'));
  }
});

// Tiny Prisma projection adapter. Raw relation fixtures contain sensitive values;
// only fields requested by the real query can appear in the returned record.
function project(record, query) {
  if (!record) return record;
  if (typeof record !== 'object') return record;
  if (Array.isArray(record)) return record.map((r) => project(r, query));
  const relations = new Set([
    'user',
    'role',
    'branch',
    'department',
    'manager',
    'contracts',
    '_count',
  ]);
  const out = query?.select
    ? {}
    : Object.fromEntries(Object.entries(record).filter(([key]) => !relations.has(key)));
  for (const [key, value] of Object.entries(query?.select || query?.include || {})) {
    if (value) out[key] = value === true ? record[key] : project(record[key], value);
  }
  return out;
}
test('3. HRM and legacy employee list/detail/writes never return credential fields or embedded contracts', async () => {
  const user = {
    id: 'user',
    email: 'employee@test.invalid',
    name: 'Employee',
    organizationId: org,
    isActive: true,
    passwordHash: 'credential-sentinel',
    googleSub: 'identity-sentinel',
    role: { id: 'role', code: 'HR', name: 'HR', privateField: 'role-sentinel' },
  };
  const record = {
    id: employeeId,
    organizationId: org,
    name: 'Employee',
    isActive: true,
    user,
    contracts: [{ salaryBase: 'salary-sentinel' }],
    _count: { documents: 1 },
  };
  const prisma = {
    employee: {
      findMany: async (q) => [project(record, q)],
      findFirst: async (q) => project(record, q),
      create: async (q) => project(record, q),
      update: async (q) => project(record, q),
      count: async () => 1,
    },
  };
  prisma.$transaction = async (callback) => callback(prisma);
  const select = h.constants('apps/api/src/common/selects/employee-user.select.ts', [
    'EMPLOYEE_USER_SELECT',
  ]);
  const pagination = h.functions('apps/api/src/common/utils/pagination.util.ts', [
    'getPaginationParams',
    'buildPaginatedResult',
  ]);
  const hrFile = 'apps/api/src/hrm/hrm-employees.service.ts';
  const hr = Object.assign(
    h.methods(
      hrFile,
      ['findAll', 'findOne', 'ensureEmployee', 'parseDate', 'create', 'update', 'deactivate'],
      {
        ...nest,
        ...pagination,
        revokeEmployeeCredentials: async () => null,
        ...h.constants(hrFile, ['employeeListInclude'], select),
        EmployeeStatus: { TERMINATED: 'TERMINATED' },
      },
    ),
    { prisma, audit },
  );
  const legacy = Object.assign(
    h.methods('apps/api/src/employees/employees.service.ts', ['findAll', 'findOne', 'update'], {
      ...nest,
      ...pagination,
      revokeEmployeeCredentials: async () => null,
      ...select,
    }),
    { prisma, audit },
  );
  const results = [
    await hr.findAll(org, {}),
    await hr.findOne(org, employeeId),
    await hr.create(org, { name: 'Test' }),
    await hr.update(org, employeeId, { name: 'Test' }),
    await hr.deactivate(org, employeeId),
    await legacy.findAll(org, {}),
    await legacy.findOne(org, employeeId),
    await legacy.update(org, employeeId, { name: 'Test' }),
  ];
  for (const result of results) {
    const serialized = JSON.stringify(result);
    assert.doesNotMatch(
      serialized,
      /passwordHash|credential-sentinel|googleSub|identity-sentinel|salary-sentinel|role-sentinel/,
    );
    assert.ok(serialized.includes('employee@test.invalid'));
    assert.ok(serialized.includes('"code":"HR"'));
  }
  assert.equal(results[1].contracts, undefined);
  assert.equal(results[1].documentsCount, 1);
});

function documents(prisma = {}) {
  return Object.assign(
    h.methods(
      docFile,
      ['serializeDoc', 'listByEmployee', 'create', 'upload', 'archive', 'download'],
      {
        ...nest,
        ...fileHelpers,
        ...policy,
        ...fs,
        ...fsp,
        ...path,
        writePlanFile: async (_db, _org, _path, _size, write) => write(),
      },
    ),
    { prisma, audit, employees: { ensureEmployee: async () => ({ branchId: 'branch' }) } },
  );
}
test('4. Document creation rejects cross-tenant or unowned uploads and never signs external URLs', async () => {
  assert.equal(
    fileHelpers.hrmDocumentFileKey(org, `/uploads/hrm/${org}/fixture.pdf?exp=legacy&sig=legacy`),
    `hrm/${org}/fixture.pdf`,
  );
  let writes = 0,
    source = null;
  const service = documents({
    employeeDocument: {
      findFirst: async (query) => {
        assert.equal(query.where.organizationId, org);
        assert.equal(query.where.employeeId, employeeId);
        return source;
      },
      create: async ({ data }) => {
        writes++;
        return { id: docId, ...data };
      },
    },
  });
  const dto = { title: 'Fixture', type: 'OTHER' };
  const meta = { userId: actor.id, auth: actor };
  await assert.rejects(
    service.create(
      org,
      employeeId,
      { ...dto, fileUrl: `/uploads/hrm/${otherOrg}/fixture.pdf` },
      meta,
    ),
    status(400),
  );
  await assert.rejects(
    service.create(org, employeeId, { ...dto, fileUrl: `/uploads/hrm/${org}/fixture.pdf` }, meta),
    status(400),
  );
  assert.equal(writes, 0);
  source = { id: 'existing-upload' };
  const local = await service.create(
    org,
    employeeId,
    { ...dto, fileUrl: `/uploads/hrm/${org}/fixture.pdf` },
    meta,
  );
  assert.equal(local.fileUrl, `/api/v1/hrm/documents/${docId}/download`);
  const external = await service.create(
    org,
    employeeId,
    { ...dto, fileUrl: 'https://example.invalid/document.pdf' },
    meta,
  );
  assert.equal(external.fileUrl, 'https://example.invalid/document.pdf');
  assert.equal(external.fileKey, undefined);
  for (const fileUrl of [
    'http://example.invalid/document.pdf',
    'https://user:pass@example.invalid/document.pdf',
    '/uploads/public/fixture.pdf',
    'data:text/plain,fixture',
  ]) {
    await assert.rejects(service.create(org, employeeId, { ...dto, fileUrl }, meta), status(400));
  }
  await assert.rejects(
    service.create(
      org,
      employeeId,
      { ...dto, fileUrl: external.fileUrl },
      { auth: { ...actor, permissions: [] } },
    ),
    status(403),
  );
});

test('4. File download rechecks current permissions, tenant, archive and physical path; valid private file downloads', async () => {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), 'aibeego-security-'));
  try {
    await fsp.mkdir(path.join(root, org));
    await fsp.writeFile(path.join(root, org, 'fixture.txt'), 'private fixture');
    let current = {
      role: { code: 'HR', permissions: [{ permission: { code: 'hrm.document.read' } }] },
    };
    let row = {
      id: docId,
      organizationId: org,
      isArchived: false,
      fileUrl: `/uploads/hrm/${org}/fixture.txt`,
      fileKey: `hrm/${org}/fixture.txt`,
    };
    let documentReads = 0;
    const service = documents({
      user: {
        findFirst: async (query) => {
          assert.equal(query.where.organizationId, org);
          assert.equal(query.where.isActive, true);
          assert.equal(query.where.deletedAt, null);
          assert.equal(query.where.organization.isActive, true);
          assert.equal(query.where.accountScope, 'FULL');
          return current;
        },
      },
      employeeDocument: {
        findFirst: async ({ where }) => {
          documentReads++;
          return row?.organizationId === where.organizationId &&
            row?.isArchived === where.isArchived
            ? row
            : null;
        },
      },
    });
    service.uploadsRoot = () => root;
    const result = await service.download(actor, docId);
    const chunks = [];
    for await (const chunk of result.file.getStream()) chunks.push(chunk);
    assert.equal(Buffer.concat(chunks).toString(), 'private fixture');
    assert.equal(result.size, 15);
    assert.equal(result.filename, 'fixture.txt');
    current = { role: { code: 'HR', permissions: [] } };
    await assert.rejects(service.download({ ...actor, role: 'OWNER' }, docId), status(403));
    assert.equal(documentReads, 1); // stale OWNER claim cannot bypass current DB role
    current = {
      role: { code: 'HR', permissions: [{ permission: { code: 'hrm.document.read' } }] },
    };
    row.isArchived = true;
    await assert.rejects(service.download(actor, docId), status(404));
    row.isArchived = false;
    row.organizationId = otherOrg;
    await assert.rejects(service.download(actor, docId), status(404));
    row.organizationId = org;
    row.fileUrl = `/uploads/hrm/${otherOrg}/fixture.txt`;
    await assert.rejects(service.download(actor, docId), status(400));
    row.fileUrl = `/uploads/hrm/${org}/missing.txt`;
    row.fileKey = null;
    await assert.rejects(service.download(actor, docId), status(404));
    current = null;
    await assert.rejects(service.download(actor, docId), status(403));
  } finally {
    assert.ok(root.startsWith(path.resolve(os.tmpdir()) + path.sep));
    await fsp.rm(root, { recursive: true, force: true });
  }
});

test('4. Upload → authorized download → archive uses real files and stops subsequent access', async () => {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), 'aibeego-security-'));
  try {
    let row;
    const service = documents({
      user: {
        findFirst: async () => ({
          role: { code: 'HR', permissions: [{ permission: { code: 'hrm.document.read' } }] },
        }),
      },
      employeeDocument: {
        create: async ({ data }) => (row = { id: docId, isArchived: false, ...data }),
        findFirst: async ({ where }) =>
          row &&
          row.organizationId === where.organizationId &&
          (where.isArchived === undefined || row.isArchived === where.isArchived)
            ? row
            : null,
        findMany: async () => (row && !row.isArchived ? [row] : []),
        update: async ({ data }) => (row = { ...row, ...data }),
      },
    });
    service.uploadsRoot = () => root;
    const file = {
      originalname: 'fixture.txt',
      mimetype: 'text/plain',
      buffer: Buffer.from('private fixture'),
      size: 15,
    };
    const meta = { userId: actor.id, auth: actor };
    await assert.rejects(
      service.upload(
        org,
        employeeId,
        file,
        { title: 'Test', type: 'OTHER' },
        { auth: { ...actor, accountScope: 'WORK_ONLY' } },
      ),
      status(403),
    );
    assert.equal(row, undefined);
    const uploaded = await service.upload(
      org,
      employeeId,
      file,
      { title: 'Test', type: 'OTHER' },
      meta,
    );
    assert.equal(uploaded.fileUrl, `/api/v1/hrm/documents/${docId}/download`);
    assert.ok(row.fileKey.startsWith(`hrm/${org}/`));
    assert.equal(
      (await service.listByEmployee(org, employeeId, actor))[0].fileUrl,
      uploaded.fileUrl,
    );
    const response = await service.download(actor, docId);
    const chunks = [];
    for await (const chunk of response.file.getStream()) chunks.push(chunk);
    assert.equal(Buffer.concat(chunks).toString(), 'private fixture');
    await service.archive(org, docId, meta);
    assert.equal(row.isArchived, true);
    await assert.rejects(service.download(actor, docId), status(404));
    assert.equal((await service.listByEmployee(org, employeeId, actor)).length, 0);
  } finally {
    assert.ok(root.startsWith(path.resolve(os.tmpdir()) + path.sep));
    await fsp.rm(root, { recursive: true, force: true });
  }
});

test('4. Generic HR/work URLs are denied before signature/JWT verification, including Windows spelling', async () => {
  const { createAuthenticatedUploadsHandler } = h.functions(
    'apps/api/src/common/middleware/authenticated-uploads.middleware.ts',
    ['createAuthenticatedUploadsHandler'],
    {
      ...fs,
      ...path,
      ...policy,
      verifyUploadSignature() {
        throw new Error('Private resource must not reach signature verification');
      },
    },
  );
  const handler = createAuthenticatedUploadsHandler({
    uploadsDir: path.join(os.tmpdir(), 'unused-fixture'),
    jwt: {
      verifyAsync() {
        throw new Error('Private resource must not reach JWT fallback');
      },
    },
  });
  for (const prefix of ['hrm', 'HRM', 'hrm.', 'work']) {
    let statusCode;
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json() {},
    };
    await handler(
      {
        path: `/uploads/${prefix}/${org}/fixture.txt`,
        query: { exp: 'fixture', sig: 'fixture' },
        headers: { authorization: 'Bearer fixture' },
      },
      res,
      () => {},
    );
    assert.equal(statusCode, 403);
  }
});

test('3–4. Sensitive contract/document routes enforce permissions even in HRM shadow mode', () => {
  for (const [file, routes] of [
    [
      'apps/api/src/hrm/hrm-employees.controller.ts',
      [':id/contracts', ':id/documents', ':id/documents/upload'],
    ],
    ['apps/api/src/hrm/hrm-documents.controller.ts', [':id/download', ':id']],
  ]) {
    const source = h.parse(file);
    const methods = h.nodes(source, (n) => h.ts.isMethodDeclaration(n));
    for (const route of routes) {
      const matching = methods.filter(
        (m) =>
          h.ts
            .getDecorators(m)
            ?.some(
              (d) =>
                d.getText(source).startsWith('@Get(') ||
                d.getText(source).startsWith('@Delete(') ||
                d.getText(source).startsWith('@Post('),
            ) && h.ts.getDecorators(m)?.some((d) => d.getText(source).includes(`('${route}')`)),
      );
      assert.ok(matching.length > 0, route);
      for (const method of matching) {
        if (route === ':id/contracts' && method.name.getText(source) !== 'listContracts') continue;
        assert.ok(
          h.ts
            .getDecorators(method)
            .some((d) => d.getText(source).startsWith('@RequirePermissionsEnforced(')),
          method.name.getText(source),
        );
      }
    }
  }
});
