const express = require('express'),
  multer = require('multer');
const fs = require('node:fs'),
  path = require('node:path'),
  net = require('node:net');
const { fixture } = require('./integration-fixture.cjs');
const {
  createUploadMulterOptions,
} = require('../../../apps/api/src/common/uploads/upload-policy.ts');
const {
  createAuthenticatedUploadsHandler,
} = require('../../../apps/api/src/common/middleware/authenticated-uploads.middleware.ts');
module.exports = async function httpFixture(ctx) {
  const dir = path.join(ctx.directory, 'http');
  fs.mkdirSync(dir, { recursive: true });
  const f = fixture(dir),
    app = express();
  // Identity fixture only; real upload policy/Multer, service methods and download middleware.
  app.post(
    '/landing-pages/:id/upload-image',
    (req, res, next) => {
      if (req.headers.authorization !== 'Bearer fixture-owner') return res.sendStatus(401);
      req.user = {
        ...f.user,
        organizationId: req.headers['x-fixture-org'] || f.user.organizationId,
      };
      next();
    },
    multer(createUploadMulterOptions('image')).single('file'),
    async (req, res, next) => {
      try {
        res.status(201).json(await f.landing.uploadPublicImage(req.user, req.params.id, req.file));
      } catch (e) {
        next(e);
      }
    },
  );
  // main.ts registers GET /uploads/*, preserving the /uploads prefix in req.path.
  app.get(
    /^\/uploads\//,
    createAuthenticatedUploadsHandler({
      uploadsDir: path.join(dir, 'uploads'),
      jwt: {
        verifyAsync: async () => {
          throw Error('No real login in image fixture');
        },
      },
    }),
  );
  app.use((e, req, res, next) =>
    res
      .status(e.getStatus?.() || (e.code === 'LIMIT_FILE_SIZE' ? 413 : 500))
      .json({ error: e.message }),
  );
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = server.address().port,
    origin = `http://127.0.0.1:${port}`;
  ctx.addCleanup(async () => {
    await new Promise((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
    const closed = await new Promise((resolve) => {
      const s = net.connect(port, '127.0.0.1');
      s.once('connect', () => {
        s.destroy();
        resolve(false);
      });
      s.once('error', () => resolve(true));
    });
    if (!closed) throw Error('HTTP fixture port still open');
  });
  return {
    origin,
    f,
    dir,
    upload: async (buffer, options = {}) => {
      const body = new FormData();
      body.append(
        'file',
        new Blob([buffer], { type: options.mime || 'image/png' }),
        options.filename || 'fixture.png',
      );
      return fetch(origin + '/landing-pages/page-fixture/upload-image', {
        method: 'POST',
        body,
        headers: {
          ...(options.auth === false ? {} : { Authorization: 'Bearer fixture-owner' }),
          ...(options.org ? { 'X-Fixture-Org': options.org } : {}),
        },
      });
    },
  };
};
