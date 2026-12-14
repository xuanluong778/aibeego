const { randomUUID } = require('node:crypto');
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jPz8AAAAASUVORK5CYII=',
  'base64',
);
const asset = (kind = 'image') => ({
  id: randomUUID(),
  organizationId: 'org-A',
  userId: 'user-A',
  hash: 'fixture',
  filename: kind === 'image' ? 'sample.png' : 'sample.mp4',
  mime: kind === 'image' ? 'image/png' : 'video/mp4',
  kind,
  state: 'queued',
  progress: 0,
  createdAt: '2026-12-12T00:00:00Z',
  expiresAt: '2026-12-13T00:00:00Z',
  ocrText: '',
  transcript: '',
  visualCoverage: 'unavailable',
  audioCoverage: 'not_provided',
  findings: [],
  warnings: [],
});
const vision = (data) => ({
  isConfigured: () => true,
  chatCompletionVision: async () => JSON.stringify(data),
});
module.exports = { png, asset, vision };
