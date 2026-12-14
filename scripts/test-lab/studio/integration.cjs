require('reflect-metadata');
const {emit}=require('../events.cjs');
const { NestFactory } = require('@nestjs/core'),
  { Module, ValidationPipe, UnauthorizedException } = require('@nestjs/common');
const Redis = require('ioredis').default || require('ioredis');
const {
  ContentAdsStudioService,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.service.ts');
const {
  ContentAdsStudioController,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts');
const { JwtAuthGuard } = require('../../../apps/api/src/common/guards/auth.guard.ts');
const { TenantGuard } = require('../../../apps/api/src/common/guards/tenant.guard.ts');
const {
  mediaCommand,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.video.ts');
const { join } = require('node:path'),
  fs = require('node:fs');
const { png } = require('./fixtures.cjs');
const passport = require('passport');
const users = {
  a: { id: 'qa-user-A', organizationId: 'qa-org-A', role: 'OWNER' },
  b: { id: 'qa-user-B', organizationId: 'qa-org-B', role: 'OWNER' },
  c: { id: 'qa-user-C', organizationId: 'qa-org-A', role: 'OWNER' },
};
const redisUrl = process.env.STUDIO_QA_REDIS_URL || 'redis://127.0.0.1:4323';
async function server(directory, prefix) {
  const redis = new Redis(redisUrl, {
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
  });
  await new Promise((resolve, reject) => {
    redis.once('ready', resolve);
    redis.once('error', reject);
  });
  let sttCalls = 0;
  let visionCalls = 0;
  const ai = {
    isConfigured: () => true,
    chatCompletionVision: async () =>
      JSON.stringify({
        ocrText:
          prefix.includes('ocr-risk') && visionCalls++ === 1 ? 'Giảm 10 kg trong 7 ngày' : '',
        observations: [],
        uncertain: false,
      }),
    chatCompletion: async (p) => {
      const data = JSON.parse(p.messages.at(-1).content);
      if (p.messages[0].content.includes('{findings:')) return JSON.stringify({ findings: [] });
      if (p.messages[0].content.includes('{edits:'))
        return JSON.stringify({
          edits: (data.options.findingIds || []).map((findingId) => ({
            findingId,
            replacement: 'Nhiều khách quan tâm đến chăm sóc da',
          })),
        });
      if (p.messages[0].content.includes('{hooks:'))
        return JSON.stringify({
          hooks: [
            'Tìm hiểu thông tin sản phẩm.',
            'Bạn đang chọn một chiếc bình?',
            'Cùng xem trước khi lựa chọn.',
            'Điều gì cần biết về chiếc bình?',
            'Sản phẩm nào phù hợp với nhu cầu?',
          ],
          ctas: ['Nhắn tin chọn màu', 'Gửi câu hỏi', 'Nhắn tin tư vấn'],
        });
      return JSON.stringify({
        variants: Array.from({ length: data.options.action === 'optimize' ? 3 : 1 }, (_, i) => ({
          id: 'v' + i,
          label: 'fixture',
          headline: data.input.headline,
          primaryText:
            data.input.primaryText +
            [' Xem thông tin.', ' Tìm hiểu sản phẩm.', ' Chọn theo nhu cầu.'][i],
          cta: data.input.cta,
        })),
      });
    },
  };
  const ownedKeys = new Set();
  const kv = {
    get: (key) => redis.get(key),
    set: (key, ...args) => {
      ownedKeys.add(key);
      return redis.set(key, ...args);
    },
    del: (key) => redis.del(key),
  };
  const service = new ContentAdsStudioService({
    redis: kv,
    redisUrl,
    prefix,
    storage: directory,
    ai,
    runMedia: async (_, __, fn) => fn(),
    audioRate: async () => 100,
    transcribe: async () => {
      sttCalls++;
      return 'Giảm 10 kg trong 7 ngày';
    },
    rateLimit: async () => {},
  });
  // The actual JwtAuthGuard runs against a test-only Passport strategy, not real JWT credentials.
  class FixtureStrategy extends passport.Strategy {
    constructor() {
      super();
      this.name = 'jwt';
    }
    authenticate(req) {
      const user = users[req.headers['x-qa-user']];
      if (!user) return this.fail(401);
      this.success(user);
    }
  }
  passport.use(new FixtureStrategy());
  class TestApp {}
  Module({
    controllers: [ContentAdsStudioController],
    providers: [{ provide: ContentAdsStudioService, useValue: service }, JwtAuthGuard, TenantGuard],
  })(TestApp);
  const app = await NestFactory.create(TestApp, { logger: ['error'], abortOnError: false });
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  await app.listen(0, '127.0.0.1');
  const origin = await app.getUrl();
  for (let i = 0; i < 50; i++) {
    if ((await service.capabilities()).mediaReady) break;
    await new Promise((r) => setTimeout(r, 50));
  }
  emit({type:'setup',status:'PASS',title:'API/worker riêng của case đã sẵn sàng',input:{origin,redis:'sandbox loopback:4323',prefix,storage:directory,authentication:'fixture Passport strategy'},expected:{apiListening:true,providerNetwork:false},actual:{apiListening:app.getHttpServer().listening,providerNetwork:false}});
  const call = async (method, path, body, user = 'a') => {
    const r = await fetch(origin + '/api/v1/content-marketing/content-ads-studio' + path, {
      method,
      headers: {
        ...(user ? { 'x-qa-user': user } : {}),
        ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    const actual={ status: r.status, body: await r.json() };
    const requestBody=body instanceof FormData?Object.fromEntries([...body.entries()].map(([key,value])=>[key,typeof value==='string'?value:{filename:value.name,bytes:value.size,mime:value.type}])):body;
    emit({type:'call',status:'OBSERVED',title:method+' '+path,input:{method,path,userFixture:user,body:requestBody},expected:'Status/body chính xác được đối chiếu trong assertion của case; ghi nhận này không phải PASS.',actual});
    return actual;
  };
  const upload = async (
    bytes,
    filename = 'sample.png',
    mime = 'image/png',
    consent = false,
    user = 'a',
  ) => {
    const form = new FormData();
    form.append('file', new Blob([bytes], { type: mime }), filename);
    form.append('audioConsent', String(consent));
    return call('POST', '/assets', form, user);
  };
  const waitAsset = async (id) => {
    for (let i = 0; i < 80; i++) {
      const r = await call('GET', '/assets/' + id);
      if (['complete', 'partial', 'failed'].includes(r.body.state)) return r.body;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error('Media worker did not finish');
  };
  return {
    call,
    upload,
    waitAsset,
    service,
    redis,
    sttCalls: () => sttCalls,
    close: async () => {
      await app.close();
      const keys = [...(await redis.keys(prefix + '*')), ...ownedKeys];
      if (keys.length) await redis.del(...keys);
      for (const key of keys)
        if (await redis.exists(key)) throw new Error('Redis fixture key remained after cleanup');
      await redis.quit();
      emit({type:'teardown-case',status:'PASS',title:'API đã đóng và key Redis của case đã xóa',expected:{apiListening:false,ownedRedisKeysRemaining:0},actual:{apiListening:app.getHttpServer().listening,ownedRedisKeysRemaining:0}});
    },
  };
}
async function fixtureVideo(directory) {
  const file = join(directory, 'audio-video.mp4');
  await mediaCommand('ffmpeg', [
    '-hide_banner',
    '-loglevel',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=c=green:s=64x64:r=5:d=2',
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=440:duration=2',
    '-shortest',
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-y',
    file,
  ]);
  return fs.readFileSync(file);
}
module.exports = { server, png, fixtureVideo };
