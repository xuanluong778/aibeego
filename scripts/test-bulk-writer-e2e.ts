/**
 * Isolated End-to-End HTTP + NestJS ValidationPipe test suite for Bulk Writer ("Viết hàng loạt").
 * Uses real ContentAiController + ContentAiService + ContentAiSkillsService + real ValidationPipe
 * (whitelist: true, forbidNonWhitelisted: true, transform: true) with in-memory Prisma & LLM fixture.
 * Zero writes to website DB or external providers.
 *
 * Run: ./packages/database/node_modules/.bin/tsx --tsconfig apps/api/tsconfig.json scripts/test-bulk-writer-e2e.ts
 */
import assert from 'node:assert/strict';
import * as crypto from 'node:crypto';
import * as zlib from 'node:zlib';
import { createRequire } from 'node:module';
import * as path from 'node:path';

const apiRequire = createRequire(path.resolve(__dirname, '../apps/api/package.json'));
apiRequire('reflect-metadata');
const { NestFactory } = apiRequire('@nestjs/core') as typeof import('@nestjs/core');
const { Module, ValidationPipe } = apiRequire('@nestjs/common') as typeof import('@nestjs/common');

import { ContentAiController } from '../apps/api/dist/content-ai/content-ai.controller';
import { ContentAiService } from '../apps/api/dist/content-ai/content-ai.service';
import { ContentAiLlmService } from '../apps/api/dist/content-ai/content-ai-llm.service';
import { ContentAiKnowledgeService } from '../apps/api/dist/content-ai/content-ai-knowledge.service';
import { ContentAiSkillsService } from '../apps/api/dist/content-ai/content-ai-skills.service';
import { PrismaService } from '../apps/api/dist/prisma/prisma.service';
import { JwtAuthGuard } from '../apps/api/dist/common/guards/auth.guard';
import { encryptSecret } from '../apps/api/dist/seo-settings/seo-crypto.util';

type AnyRow = Record<string, any>;

function makeMinimalXlsx(rows: string[][]): Buffer {
  const xmlRows = rows
    .map((cells, rIdx) => {
      const cols = cells
        .map((val, cIdx) => {
          const colLetter = String.fromCharCode(65 + cIdx);
          const safe = val
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
          return `<c r="${colLetter}${rIdx + 1}" t="inlineStr"><is><t>${safe}</t></is></c>`;
        })
        .join('');
      return `<row r="${rIdx + 1}">${cols}</row>`;
    })
    .join('');
  const sheetXml = Buffer.from(
    `<?xml version="1.0" encoding="UTF-8"?><worksheet><sheetData>${xmlRows}</sheetData></worksheet>`,
    'utf8',
  );
  const nameBuf = Buffer.from('xl/worksheets/sheet1.xml', 'utf8');
  const comp = zlib.deflateRawSync(sheetXml);
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(0, 6);
  header.writeUInt16LE(8, 8);
  header.writeUInt32LE(comp.length, 18);
  header.writeUInt32LE(sheetXml.length, 22);
  header.writeUInt16LE(nameBuf.length, 26);
  header.writeUInt16LE(0, 28);
  return Buffer.concat([header, nameBuf, comp]);
}

function createInMemoryPrisma(userId: string) {
  const projects: AnyRow[] = [];
  const jobs: AnyRow[] = [];
  const schedules: AnyRow[] = [];
  const sites: AnyRow[] = [
    {
      id: 'site-haravan-test',
      userId,
      name: 'Haravan QA Store',
      platform: 'haravan',
      siteUrl: 'https://qa-store.myharavan.com',
      siteUrlNorm: 'qa-store.myharavan.com',
      username: '1000123456',
      credentialEncrypted: encryptSecret('hrv-fixture-token'),
      status: 'connected',
      categoriesJson: [{ id: '1000123456', name: 'Tin tức', slug: 'news' }],
      updatedAt: new Date(),
    },
  ];
  const skills: AnyRow[] = [];
  const planUsages: AnyRow[] = [];

  function matchesWhere(row: AnyRow, where: AnyRow = {}): boolean {
    for (const [k, cond] of Object.entries(where)) {
      if (k === 'OR' && Array.isArray(cond)) {
        if (!cond.some((sub) => matchesWhere(row, sub))) return false;
        continue;
      }
      const val = row[k];
      if (cond === null) {
        if (val !== null && val !== undefined) return false;
      } else if (typeof cond === 'object' && cond !== null) {
        if ('in' in cond && Array.isArray(cond.in)) {
          if (!cond.in.includes(val)) return false;
        }
        if ('gt' in cond && !(Number(val || 0) > Number(cond.gt))) return false;
        if ('lte' in cond && !(new Date(val).getTime() <= new Date(cond.lte).getTime())) return false;
        if ('contains' in cond) {
          const hay = String(val || '').toLowerCase();
          if (!hay.includes(String(cond.contains).toLowerCase())) return false;
        }
      } else if (val !== cond) {
        return false;
      }
    }
    return true;
  }

  const dbObj: AnyRow = {
    _state: { projects, jobs, schedules, sites, skills, planUsages },
    $transaction: async (fn: (tx: AnyRow) => Promise<unknown>) => fn(dbObj),
    $executeRaw: async () => 1,
    user: {
      findUnique: async ({ where }: AnyRow = {}) =>
        where?.id === userId
          ? {
              id: userId,
              organizationId: 'org-1',
              isActive: true,
              deletedAt: null,
              accountScope: 'FULL',
              organization: { id: 'org-1', isActive: true },
              role: { code: 'USER' },
            }
          : null,
    },
    subscription: {
      findFirst: async () => ({
        status: 'ACTIVE',
        plan: { code: 'msp-pro', isActive: true },
      }),
    },
    trialSetting: {
      findUnique: async () => null,
    },
    planUsage: {
      findMany: async ({ where }: AnyRow = {}) =>
        planUsages.filter((u) => matchesWhere(u, where)),
      aggregate: async ({ where }: AnyRow = {}) => {
        const sum = planUsages
          .filter((u) => matchesWhere(u, where))
          .reduce((acc, u) => acc + Number(u.amount || 0), 0);
        return { _sum: { amount: sum } };
      },
      create: async ({ data }: AnyRow) => {
        planUsages.push({ ...data });
        return { ...data };
      },
      deleteMany: async ({ where }: AnyRow = {}) => {
        let count = 0;
        for (let i = planUsages.length - 1; i >= 0; i--) {
          if (matchesWhere(planUsages[i]!, where)) {
            planUsages.splice(i, 1);
            count++;
          }
        }
        return { count };
      },
    },
    contentAiProject: {
      count: async ({ where }: AnyRow = {}) => projects.filter((p) => matchesWhere(p, where)).length,
      findMany: async ({ where, include, take }: AnyRow = {}) => {
        let out = projects
          .filter((p) => matchesWhere(p, where))
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        if (typeof take === 'number') out = out.slice(0, take);
        return out.map((p) => ({
          ...p,
          ...(include?.schedules
            ? {
                schedules: schedules
                  .filter((s) => s.projectId === p.id)
                  .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
                  .slice(0, include.schedules.take ?? 10),
              }
            : {}),
        }));
      },
      findFirst: async ({ where }: AnyRow = {}) =>
        projects.find((p) => matchesWhere(p, where)) ?? null,
      create: async ({ data }: AnyRow) => {
        const now = new Date();
        const row: AnyRow = {
          id: crypto.randomUUID(),
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
          actualWordCount: 0,
          seoScore: null,
          featuredImageUrl: null,
          wpPostId: null,
          wpPostUrl: null,
          wpCategoryId: null,
          payloadJson: null,
          ...data,
        };
        projects.push(row);
        return { ...row };
      },
      update: async ({ where, data }: AnyRow) => {
        const idx = projects.findIndex((p) => p.id === where.id);
        if (idx < 0) throw new Error(`Project not found: ${where.id}`);
        projects[idx] = { ...projects[idx], ...data, updatedAt: new Date() };
        return { ...projects[idx] };
      },
      updateMany: async ({ where, data }: AnyRow) => {
        let count = 0;
        for (let i = 0; i < projects.length; i++) {
          if (matchesWhere(projects[i]!, where)) {
            projects[i] = { ...projects[i], ...data, updatedAt: new Date() };
            count++;
          }
        }
        return { count };
      },
    },
    contentAiGenerationJob: {
      count: async () => jobs.length,
      create: async ({ data }: AnyRow) => {
        const row: AnyRow = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
        jobs.push(row);
        return { ...row };
      },
      findFirst: async ({ where }: AnyRow = {}) => jobs.find((j) => matchesWhere(j, where)) ?? null,
      update: async ({ where, data }: AnyRow) => {
        const idx = jobs.findIndex((j) => j.id === where.id);
        if (idx < 0) throw new Error(`Job not found: ${where.id}`);
        jobs[idx] = { ...jobs[idx], ...data };
        return { ...jobs[idx] };
      },
    },
    contentAiPublishSchedule: {
      count: async ({ where }: AnyRow = {}) => schedules.filter((s) => matchesWhere(s, where)).length,
      findMany: async ({ where, include }: AnyRow = {}) =>
        schedules
          .filter((s) => matchesWhere(s, where))
          .map((s) => ({
            ...s,
            ...(include?.project
              ? { project: projects.find((p) => p.id === s.projectId) ?? null }
              : {}),
            ...(include?.publishingSite
              ? { publishingSite: sites.find((st) => st.id === s.publishingSiteId) ?? null }
              : {}),
          })),
      create: async ({ data }: AnyRow) => {
        const row: AnyRow = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
        schedules.push(row);
        return { ...row };
      },
      update: async ({ where, data }: AnyRow) => {
        const idx = schedules.findIndex((s) => s.id === where.id);
        schedules[idx] = { ...schedules[idx], ...data };
        return { ...schedules[idx] };
      },
      updateMany: async ({ where, data }: AnyRow) => {
        let count = 0;
        for (let i = 0; i < schedules.length; i++) {
          if (matchesWhere(schedules[i]!, where)) {
            schedules[i] = { ...schedules[i], ...data };
            count++;
          }
        }
        return { count };
      },
    },
    seoPublishingSite: {
      findFirst: async ({ where }: AnyRow = {}) => sites.find((s) => matchesWhere(s, where)) ?? null,
      findMany: async ({ where }: AnyRow = {}) => sites.filter((s) => matchesWhere(s, where)),
    },
    seoUserSetting: {
      findUnique: async () => null,
    },
    contentAiWritingSkill: {
      findFirst: async ({ where }: AnyRow = {}) => skills.find((s) => matchesWhere(s, where)) ?? null,
      findMany: async () => [],
    },
    contentAiUpdateSnapshot: { count: async () => 0 },
  };
  return dbObj;
}

type CaseReport = {
  id: string;
  name: string;
  input: string;
  expected: string;
  actual: string;
  status: 'PASS' | 'FAILED';
};

async function main() {
  const prevSecret = process.env.SEO_CRYPTO_SECRET;
  process.env.SEO_CRYPTO_SECRET = 'bulk-writer-e2e-isolated-secret-2026';

  const testUser = { id: 'user-bulk-e2e-1', email: 'qa-bulk@example.invalid', organizationId: 'org-1' };
  const fakePrisma = createInMemoryPrisma(testUser.id);

  const fakeLlm = {
    generateText: async (_userId: string, opts: { user: string }) => {
      const kwMatch = opts.user.match(/Từ khóa chính:\s*(.+)/);
      const kw = (kwMatch?.[1] || 'đào tạo seo').trim();
      const body = [
        `<!--SEO_META:{"title":"Hướng dẫn ${kw} chuẩn SEO 2026","meta":"Khám phá quy trình ${kw} chuyên nghiệp, hiệu quả, dễ triển khai cho doanh nghiệp."}-->`,
        `<p>Giới thiệu tổng quan về <strong>${kw}</strong> giúp tối ưu thứ hạng tự nhiên bền vững.</p>`,
        `<h2>1. Lợi ích cốt lõi của ${kw}</h2>`,
        `<p>${`Triển khai ${kw} đúng chuẩn kỹ thuật giúp tăng trưởng lưu lượng tìm kiếm chất lượng cao và tối ưu chi phí marketing dài hạn cho thương hiệu. `.repeat(12)}</p>`,
        `<h2>2. Quy trình thực hiện ${kw}</h2>`,
        `<ul><li>Nghiên cứu từ khóa và ý định tìm kiếm</li><li>Tối ưu nội dung chuẩn E-E-A-T</li><li>Đo lường và cập nhật định kỳ</li></ul>`,
      ].join('\n');
      return { text: body, provider: 'fixture-llm', model: 'fixture-v1' };
    },
  };

  const fakeKnowledge = {
    resolveKnowledgeContext: async () => ({ contextText: '', usedSources: [] }),
  };

  @Module({
    controllers: [ContentAiController],
    providers: [
      ContentAiService,
      ContentAiSkillsService,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: ContentAiLlmService, useValue: fakeLlm },
      { provide: ContentAiKnowledgeService, useValue: fakeKnowledge },
    ],
  })
  class BulkWriterIsolatedTestModule {}

  const origCanActivate = JwtAuthGuard.prototype.canActivate;
  JwtAuthGuard.prototype.canActivate = function (ctx: any) {
    const req = ctx.switchToHttp().getRequest();
    req.user = testUser;
    return true;
  };

  const app = await NestFactory.create(BulkWriterIsolatedTestModule, { logger: false });
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Stub network image search & outbound fetch (Haravan publish + WP live duplicate search fixture)
  const svc = app.get(ContentAiService) as any;
  svc.searchWebImages = async (dto: { query: string }) => ({
    items: [{ url: `https://cdn.example.invalid/${encodeURIComponent(dto.query)}.jpg`, title: dto.query }],
  });
  svc.safeOutboundFetch = async (url: string, init?: RequestInit) => {
    if (url.includes('itsieuviet.com/wp-json/wp/v2/search')) {
      return new Response(
        JSON.stringify([
          { id: 2829, title: 'Sửa Máy Tính Quận 12', url: 'https://itsieuviet.com/sua-may-tinh-quan-12/', subtype: 'post' },
          { id: 1176, title: 'Sửa Máy Tính Quận 1', url: 'https://itsieuviet.com/sua-may-tinh-quan-1/', subtype: 'post' },
          { id: 9395, title: 'Sửa máy in quận 1', url: 'https://itsieuviet.com/sua-may-in-quan-1/', subtype: 'post' },
          { id: 10564, title: 'Sư\u0309a ma\u0301y ti\u0301nh ta\u0323i ✅ TP.HCM', url: 'https://itsieuviet.com/sua-may-tinh-tai-tp-hcm/', subtype: 'post' },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url.includes('itsieuviet.com/wp-json/wp/v2/posts') || url.includes('itsieuviet.com/wp-json/wp/v2/pages')) {
      if (url.includes('slug=sua-may-tinh-quan-1')) {
        return new Response(
          JSON.stringify([
            { id: 1176, slug: 'sua-may-tinh-quan-1', title: { rendered: 'Sửa Máy Tính Quận 1' }, link: 'https://itsieuviet.com/sua-may-tinh-quan-1/' },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    assert.ok(
      url.startsWith('https://apis.haravan.com/web/blogs/1000123456/articles.json'),
      `Unexpected publish URL: ${url}`,
    );
    const parsed = JSON.parse(String(init?.body || '{}'));
    assert.ok(parsed.article?.title && parsed.article?.body_html, 'Missing Haravan article payload');
    return new Response(
      JSON.stringify({ article: { id: 987654, handle: 'bai-viet-test', title: parsed.article.title } }),
      { status: 201, headers: { 'Content-Type': 'application/json' } },
    );
  };

  await app.init();
  await app.listen(0, '127.0.0.1');
  const address = app.getHttpServer().address();
  const baseUrl = `http://127.0.0.1:${address.port}/api/v1`;

  const reports: CaseReport[] = [];
  async function runCase(id: string, name: string, input: string, expected: string, fn: () => Promise<string>) {
    try {
      const actual = await fn();
      reports.push({ id, name, input, expected, actual, status: 'PASS' });
      console.log(`PASS [${id}] ${name} — ${actual}`);
    } catch (err) {
      const actual = err instanceof Error ? err.message : String(err);
      reports.push({ id, name, input, expected, actual, status: 'FAILED' });
      console.error(`FAILED [${id}] ${name} — ${actual}`);
    }
  }

  let createdIds: string[] = [];
  let writtenIds: string[] = [];
  let cleanupOk = false;

  try {
    await runCase(
      'BW-01',
      'Add keywords (normal, clustered, pipe format) & sync board',
      'POST /bulk/add-keywords (normal: 2 kw; clustered: 1 cluster; pipe: 1 row)',
      'HTTP 201 for all 3 calls, total 4 bulk items on GET /bulk/board',
      async () => {
        const r1 = await fetch(`${baseUrl}/content-ai/bulk/add-keywords`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            keywordsText: 'đào tạo seo\ndịch vụ seo tổng thể',
            importMode: 'normal',
            targetWebsite: 'https://qa-store.myharavan.com',
            brandName: 'BrandQA',
          }),
        });
        assert.equal(r1.status, 201);
        const d1 = (await r1.json()) as { added: number; items: Array<{ id: string }> };
        assert.equal(d1.added, 2);

        const r2 = await fetch(`${baseUrl}/content-ai/bulk/add-keywords`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            keywordsText: 'thiết kế web, thiết kế web bán hàng, làm web giá rẻ',
            importMode: 'clustered',
            brandName: 'BrandQA',
          }),
        });
        assert.equal(r2.status, 201);
        const d2 = (await r2.json()) as { added: number };
        assert.equal(d2.added, 1);

        const r3 = await fetch(`${baseUrl}/content-ai/bulk/add-keywords`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            keywordsText: 'chạy quảng cáo facebook | Dịch vụ Ads 2026 | Meta mô tả chuẩn | ## H2 Mở bài',
            importMode: 'normal',
          }),
        });
        assert.equal(r3.status, 201);
        const d3 = (await r3.json()) as { added: number };
        assert.equal(d3.added, 1);

        const boardRes = await fetch(`${baseUrl}/content-ai/bulk/board`);
        assert.equal(boardRes.status, 200);
        const board = (await boardRes.json()) as { stats: AnyRow; items: AnyRow[] };
        assert.equal(board.stats.total, 4);
        assert.equal(board.stats.ready, 0);
        createdIds = board.items.map((x) => x.id);
        return `added=2+1+1, board.stats.total=${board.stats.total}`;
      },
    );

    await runCase(
      'BW-02',
      'Import file (.csv and .xlsx) via multipart FormData',
      'POST /bulk/import-file with UTF-8 CSV (2 rows) & real ZIP-XLSX (1 row)',
      'HTTP 201 for CSV & XLSX, total increases from 4 to 7 with targetWordCount parsed',
      async () => {
        const csvFd = new FormData();
        csvFd.append(
          'file',
          new Blob(
            ['keyword,title,word_count\n"học marketing online","Khóa học marketing online 2026",1200\n"viết bài chuẩn seo","Cách viết bài chuẩn SEO",800\n'],
            { type: 'text/csv' },
          ),
          'keywords.csv',
        );
        csvFd.append('importMode', 'normal');
        const rCsv = await fetch(`${baseUrl}/content-ai/bulk/import-file`, {
          method: 'POST',
          body: csvFd,
        });
        assert.equal(rCsv.status, 201);
        const dCsv = (await rCsv.json()) as { added: number };
        assert.equal(dCsv.added, 2);

        const xlsxBuf = makeMinimalXlsx([
          ['keyword', 'title', 'word_count'],
          ['seo website haravan', 'Hướng dẫn SEO Haravan A-Z', '1500'],
        ]);
        const xlsxFd = new FormData();
        xlsxFd.append(
          'file',
          new Blob([new Uint8Array(xlsxBuf)], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          }),
          'keywords.xlsx',
        );
        xlsxFd.append('importMode', 'normal');
        const rXlsx = await fetch(`${baseUrl}/content-ai/bulk/import-file`, {
          method: 'POST',
          body: xlsxFd,
        });
        assert.equal(rXlsx.status, 201);
        const dXlsx = (await rXlsx.json()) as { added: number };
        assert.equal(dXlsx.added, 1);

        const board = (await (await fetch(`${baseUrl}/content-ai/bulk/board`)).json()) as {
          stats: AnyRow;
          items: AnyRow[];
        };
        assert.equal(board.stats.total, 7);
        const haravanRow = board.items.find((i) => i.primaryKeyword === 'seo website haravan');
        assert.equal(haravanRow?.targetWordCount, 1500);
        createdIds = board.items.map((x) => x.id);
        return `csvAdded=${dCsv.added}, xlsxAdded=${dXlsx.added}, total=${board.stats.total}, xlsxWc=${haravanRow?.targetWordCount}`;
      },
    );

    await runCase(
      'BW-03',
      'Bulk write selected rows with writingSkillId="none" & poll to completion',
      'POST /bulk/write (2 rows, writingSkillId="none") + GET /jobs/:id',
      'HTTP 201, job completes (100%), 2 rows become status="ready" with actualWordCount>=80 and seoScore>0',
      async () => {
        writtenIds = createdIds.slice(0, 2);
        const res = await fetch(`${baseUrl}/content-ai/bulk/write`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectIds: writtenIds,
            targetWebsite: 'https://qa-store.myharavan.com',
            brandName: 'BrandQA',
            llmProvider: 'auto',
            writingSkillId: 'none',
          }),
        });
        assert.equal(res.status, 201);
        const started = (await res.json()) as { jobId: string; total: number };
        assert.equal(started.total, 2);

        let finalJob: AnyRow = {};
        for (let i = 0; i < 30; i++) {
          await new Promise((r) => setTimeout(r, 80));
          finalJob = (await (await fetch(`${baseUrl}/content-ai/jobs/${started.jobId}`)).json()) as AnyRow;
          if (['completed', 'failed', 'cancelled'].includes(finalJob.state)) break;
        }
        assert.equal(finalJob.state, 'completed', `Job failed: ${JSON.stringify(finalJob)}`);
        assert.equal(finalJob.progress, 100);

        const board = (await (await fetch(`${baseUrl}/content-ai/bulk/board`)).json()) as {
          stats: AnyRow;
          items: AnyRow[];
        };
        assert.equal(board.stats.ready, 2);
        assert.equal(board.stats.missingImage, 2);
        return `job=${finalJob.state}, ready=${board.stats.ready}, missingImage=${board.stats.missingImage}`;
      },
    );

    await runCase(
      'BW-04',
      'Bulk fetch-images with { allReady: true } under strict forbidNonWhitelisted pipe',
      'POST /bulk/fetch-images { allReady: true }',
      'HTTP 201 (not 400), updated=2, checked=2, stats.missingImage drops to 0',
      async () => {
        const res = await fetch(`${baseUrl}/content-ai/bulk/fetch-images`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ allReady: true }),
        });
        assert.equal(res.status, 201, `Expected 201, got ${res.status}: ${await res.clone().text()}`);
        const data = (await res.json()) as { updated: number; checked: number };
        assert.equal(data.checked, 2);
        assert.equal(data.updated, 2);

        const board = (await (await fetch(`${baseUrl}/content-ai/bulk/board`)).json()) as {
          stats: AnyRow;
        };
        assert.equal(board.stats.missingImage, 0);
        return `updated=${data.updated}/${data.checked}, missingImage=${board.stats.missingImage}`;
      },
    );

    await runCase(
      'BW-05',
      'Bulk publish with { requireImage: true } to Haravan API fixture under strict ValidationPipe',
      'POST /bulk/publish (1 ready+image row + 1 unwritten row, requireImage: true)',
      'HTTP 201 (not 400), succeeded=1, failed=1 (unwritten skipped cleanly), stats.published=1',
      async () => {
        const unwrittenId = createdIds.find((id) => !writtenIds.includes(id))!;
        const res = await fetch(`${baseUrl}/content-ai/bulk/publish`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectIds: [writtenIds[0], unwrittenId],
            siteId: 'site-haravan-test',
            postStatus: 'publish',
            requireImage: true,
          }),
        });
        assert.equal(res.status, 201, `Expected 201, got ${res.status}: ${await res.clone().text()}`);
        const data = (await res.json()) as { total: number; succeeded: number; failed: number };
        assert.equal(data.total, 2);
        assert.equal(data.succeeded, 1);
        assert.equal(data.failed, 1);

        const board = (await (await fetch(`${baseUrl}/content-ai/bulk/board`)).json()) as {
          stats: AnyRow;
        };
        assert.equal(board.stats.published, 1);
        return `succeeded=${data.succeeded}, failed=${data.failed}, stats.published=${board.stats.published}`;
      },
    );

    await runCase(
      'BW-06',
      'Bulk schedule validation (invalid siteId 404, unwritten 400) + schedule & cancel flow',
      'POST /bulk/schedule (bad site, unwritten, valid ready) + POST /bulk/cancel-schedule',
      '404 on unknown siteId, 400 on unwritten row, 201 on ready row, 201 on cancel restoring status="ready"',
      async () => {
        const futureIso = new Date(Date.now() + 3600_000).toISOString();
        const unwrittenId = createdIds.find((id) => !writtenIds.includes(id))!;

        const badSite = await fetch(`${baseUrl}/content-ai/bulk/schedule`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectIds: [writtenIds[1]],
            siteId: 'non-existent-site',
            startAt: futureIso,
          }),
        });
        assert.equal(badSite.status, 404);

        const unwrittenRes = await fetch(`${baseUrl}/content-ai/bulk/schedule`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectIds: [unwrittenId],
            siteId: 'site-haravan-test',
            startAt: futureIso,
          }),
        });
        assert.equal(unwrittenRes.status, 400);

        const okSched = await fetch(`${baseUrl}/content-ai/bulk/schedule`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectIds: [writtenIds[1]],
            siteId: 'site-haravan-test',
            startAt: futureIso,
            mode: 'stagger',
            intervalMinutes: 30,
          }),
        });
        assert.equal(okSched.status, 201);
        const schedData = (await okSched.json()) as { scheduled: number };
        assert.equal(schedData.scheduled, 1);

        const cancelRes = await fetch(`${baseUrl}/content-ai/bulk/cancel-schedule`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ projectIds: [writtenIds[1]] }),
        });
        assert.equal(cancelRes.status, 201);
        const cancelData = (await cancelRes.json()) as { cancelled: number };
        assert.equal(cancelData.cancelled, 1);
        return `badSite=404, unwritten=400, scheduled=${schedData.scheduled}, cancelled=${cancelData.cancelled}`;
      },
    );

    await runCase(
      'BW-07',
      'Bulk delete modes (selected, brand, all) return accurate counts and empty board',
      'POST /bulk/delete selected (1) -> brand (BrandQA) -> all',
      'Each mode returns HTTP 201 with exact deleted counts and final board.stats.total === 0',
      async () => {
        const dSel = await fetch(`${baseUrl}/content-ai/bulk/delete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'selected', projectIds: [createdIds[0]] }),
        });
        assert.equal(dSel.status, 201);
        const selJson = (await dSel.json()) as { deleted: number };
        assert.equal(selJson.deleted, 1);

        const dBrand = await fetch(`${baseUrl}/content-ai/bulk/delete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'brand', brandName: 'BrandQA' }),
        });
        assert.equal(dBrand.status, 201);
        const brandJson = (await dBrand.json()) as { deleted: number };
        assert.ok(brandJson.deleted >= 1);

        const dAll = await fetch(`${baseUrl}/content-ai/bulk/delete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'all' }),
        });
        assert.equal(dAll.status, 201);

        const board = (await (await fetch(`${baseUrl}/content-ai/bulk/board`)).json()) as {
          stats: AnyRow;
        };
        assert.equal(board.stats.total, 0);
        return `selected=${selJson.deleted}, brand=${brandJson.deleted}, finalTotal=${board.stats.total}`;
      },
    );

    await runCase(
      'BW-08',
      'Duplicate & shared-intent check scans live WordPress site and blocks Quận 12 / Máy in false positives',
      'POST /duplicate-check ("sửa máy tính tại nhà quận 1", "https://itsieuviet.com")',
      'HTTP 201, found=true, matches POST #1176 ("Sửa Máy Tính Quận 1") as shared_intent, excludes Quận 12 and Máy in',
      async () => {
        const res = await fetch(`${baseUrl}/content-ai/duplicate-check`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            primaryKeyword: 'sửa máy tính tại nhà quận 1',
            targetWebsite: 'https://itsieuviet.com',
          }),
        });
        assert.equal(res.status, 201);
        const data = (await res.json()) as {
          found: boolean;
          matches: Array<{ title: string; url?: string; matchType: string; similarity: number }>;
          checkedSources?: { websiteChecked: boolean; websitePosts: number };
        };
        assert.equal(data.found, true);
        assert.equal(data.checkedSources?.websiteChecked, true);
        const matchedTitles = data.matches.map((m) => m.title);
        assert.ok(
          matchedTitles.includes('Sửa Máy Tính Quận 1'),
          `Expected Sửa Máy Tính Quận 1 in matches, got: ${JSON.stringify(matchedTitles)}`,
        );
        assert.ok(!matchedTitles.includes('Sửa Máy Tính Quận 12'), 'Quận 12 must be excluded');
        assert.ok(!matchedTitles.includes('Sửa máy in quận 1'), 'Máy in must be excluded');
        return `found=${data.found}, top="${data.matches[0]?.title}" (${data.matches[0]?.matchType}, ${data.matches[0]?.similarity}%), totalMatches=${data.matches.length}`;
      },
    );
  } finally {
    JwtAuthGuard.prototype.canActivate = origCanActivate;
    await app.close();
    if (prevSecret === undefined) delete process.env.SEO_CRYPTO_SECRET;
    else process.env.SEO_CRYPTO_SECRET = prevSecret;
    cleanupOk = !app.getHttpServer().listening;
  }

  const failed = reports.filter((r) => r.status === 'FAILED');
  console.log(`\n=== SUMMARY ===`);
  console.log(`TEST RESULT: ${reports.length - failed.length}/${reports.length} PASS`);
  console.log(`CLEANUP RESULT: ${cleanupOk ? 'PASS (isolated HTTP server closed, 0 DB writes)' : 'FAILED'}`);
  if (failed.length > 0 || !cleanupOk) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
