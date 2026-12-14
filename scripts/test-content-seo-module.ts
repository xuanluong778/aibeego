/**
 * Unit tests for ContentAiModule (SEO scorer, slugifyVi, stripHtml, bulk keyword/CSV parser, writing skill presets).
 * Run: pnpm --filter @marketingspa/database exec tsx ../../scripts/test-content-seo-module.ts
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as path from 'node:path';
import {
  computeSeoScore,
  slugifyVi,
  stripHtml,
} from '../apps/api/src/content-ai/content-ai-seo-scorer';
import {
  parseBulkKeywordsText,
  parseCsvRows,
  rowsToBulkItems,
} from '../apps/api/src/content-ai/bulk-import.util';
import { WRITING_SKILL_PRESETS } from '../apps/api/src/content-ai/content-ai-skills.service';
import {
  evaluateDuplicateCandidate,
  extractCoreSearchQuery,
} from '../apps/api/src/content-ai/content-ai-duplicate.util';
import { BulkFetchImagesDto, BulkPublishDto } from '../apps/api/src/content-ai/dto/content-ai.dto';

const apiRequire = createRequire(path.resolve(__dirname, '../apps/api/package.json'));
const { plainToInstance } = apiRequire('class-transformer') as {
  plainToInstance: <T>(cls: new () => T, plain: Record<string, unknown>) => T;
};
const { validateSync } = apiRequire('class-validator') as {
  validateSync: (
    obj: object,
    opts?: { whitelist?: boolean; forbidNonWhitelisted?: boolean },
  ) => unknown[];
};

const results: Array<{ name: string; pass: boolean; detail: string }> = [];

function runCase(name: string, fn: () => void) {
  try {
    fn();
    results.push({ name, pass: true, detail: 'OK' });
    console.log(`PASS: ${name}`);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    results.push({ name, pass: false, detail });
    console.error(`FAILED: ${name} — ${detail}`);
  }
}

runCase('slugifyVi converts Vietnamese diacritics into clean SEO slug', () => {
  assert.equal(
    slugifyVi('Dịch vụ sửa máy tính tận nơi Đống Đa'),
    'dich-vu-sua-may-tinh-tan-noi-dong-da',
  );
  assert.equal(slugifyVi('Đánh giá TOP 10 phần mềm AI 2026!'), 'danh-gia-top-10-phan-mem-ai-2026');
});

runCase('stripHtml removes tags and preserves readable text', () => {
  const plain = stripHtml('<h2>Tiêu đề</h2><p>Đoạn <strong>một</strong> &amp; hai.</p>');
  assert.ok(plain.includes('Tiêu đề'));
  assert.ok(plain.includes('Đoạn một'));
  assert.ok(!plain.includes('<h2>'));
});

runCase('computeSeoScore scores well-structured SEO article higher than thin text', () => {
  const kw = 'sửa máy tính tận nơi';
  const richHtml = `
    <p>Dịch vụ ${kw} giúp khắc phục sự cố nhanh chóng tại nhà và văn phòng trong 30 phút.</p>
    <h2>1. Vì sao nên chọn ${kw} chuyên nghiệp?</h2>
    <p>${'Kỹ thuật viên kiểm tra phần cứng, cài đặt hệ điều hành, vệ sinh tản nhiệt và tối ưu hiệu năng minh bạch chi phí. '.repeat(25)}</p>
    <h2>2. Quy trình ${kw} minh bạch</h2>
    <ul><li>Tiếp nhận yêu cầu và báo giá rõ ràng</li><li>Kiểm tra tận nơi và bảo hành dài hạn</li></ul>
    <p>Xem thêm tại <a href="https://aibeego.com/dich-vu">dịch vụ hỗ trợ</a>.</p>
    <img src="https://aibeego.com/demo.jpg" alt="${kw} tại nhà" />
  `;
  const rich = computeSeoScore({
    primaryKeyword: kw,
    title: 'Sửa máy tính tận nơi uy tín nhanh chóng giá tốt 2026',
    slug: 'sua-may-tinh-tan-noi-uy-tin',
    metaDescription:
      'Dịch vụ sửa máy tính tận nơi nhanh chóng, báo giá minh bạch, có mặt sau 30 phút và bảo hành rõ ràng cho khách hàng.',
    content: richHtml,
    targetWordCount: 500,
  });
  const thin = computeSeoScore({
    primaryKeyword: kw,
    title: 'Xin chào',
    slug: 'hello',
    metaDescription: '',
    content: '<p>Nội dung rất ngắn.</p>',
    targetWordCount: 1000,
  });

  assert.ok(rich.score > thin.score, `expected rich (${rich.score}) > thin (${thin.score})`);
  assert.ok(rich.score >= 60, `expected rich score >= 60, got ${rich.score}`);
  assert.ok(rich.stats.words > 200, `expected stats.words > 200, got ${rich.stats.words}`);
});

runCase('parseBulkKeywordsText parses normal and clustered keyword lines', () => {
  const normal = parseBulkKeywordsText(
    'sửa máy tính tận nơi\ncài win tại nhà, vệ sinh laptop',
    'normal',
  );
  assert.equal(normal.length, 3);
  assert.equal(normal[0]?.primaryKeyword, 'sửa máy tính tận nơi');
  assert.equal(normal[1]?.primaryKeyword, 'cài win tại nhà');
  assert.equal(normal[2]?.primaryKeyword, 'vệ sinh laptop');

  const clustered = parseBulkKeywordsText('sửa máy tính tận nơi, sửa laptop, cài win', 'clustered');
  assert.equal(clustered.length, 1);
  assert.equal(clustered[0]?.primaryKeyword, 'sửa máy tính tận nơi');
  assert.equal(clustered[0]?.secondaryKeywords, 'sửa laptop, cài win');
});

runCase(
  'parseCsvRows + rowsToBulkItems parses UTF-8 CSV rows with keyword, title, and word count',
  () => {
    const csv =
      'keyword,title,word_count\n"sửa máy tính tận nơi","Dịch vụ sửa máy tính tận nơi",1500\n"cài win tại nhà","Cài win tại nhà nhanh",1200\n';
    const rows = rowsToBulkItems(parseCsvRows(csv), 'normal');
    assert.equal(rows.length, 2);
    assert.equal(rows[0]?.primaryKeyword, 'sửa máy tính tận nơi');
    assert.equal(rows[0]?.title, 'Dịch vụ sửa máy tính tận nơi');
    assert.equal(rows[0]?.targetWordCount, 1500);
    assert.equal(rows[1]?.primaryKeyword, 'cài win tại nhà');
  },
);

runCase('WRITING_SKILL_PRESETS provides built-in SEO writing skill templates', () => {
  assert.ok(Array.isArray(WRITING_SKILL_PRESETS) && WRITING_SKILL_PRESETS.length >= 3);
  assert.ok(WRITING_SKILL_PRESETS.every((p) => p.name && p.slug && p.personaRole));
});

runCase(
  'BulkFetchImagesDto and BulkPublishDto pass strict whitelist/forbidNonWhitelisted validation',
  () => {
    const fetchDto = plainToInstance(BulkFetchImagesDto, { allReady: true });
    const fetchErrors = validateSync(fetchDto, { whitelist: true, forbidNonWhitelisted: true });
    assert.equal(
      fetchErrors.length,
      0,
      `BulkFetchImagesDto errors: ${JSON.stringify(fetchErrors)}`,
    );
    assert.equal(fetchDto.allReady, true);

    const pubDto = plainToInstance(BulkPublishDto, {
      siteId: 'site-123',
      postStatus: 'publish',
      requireImage: true,
    });
    const pubErrors = validateSync(pubDto, { whitelist: true, forbidNonWhitelisted: true });
    assert.equal(pubErrors.length, 0, `BulkPublishDto errors: ${JSON.stringify(pubErrors)}`);
    assert.equal(pubDto.requireImage, true);
  },
);

runCase(
  'evaluateDuplicateCandidate detects exact & shared-intent Vietnamese SEO duplicates and blocks district/product false positives',
  () => {
    // 1. Exact match (POST #1176 on itsieuviet.com)
    const exact = evaluateDuplicateCandidate('sửa máy tính quận 1', {
      title: 'Sửa Máy Tính Quận 1',
      url: 'https://itsieuviet.com/sua-may-tinh-quan-1/',
    });
    assert.equal(exact.matched, true);
    assert.equal(exact.matchType, 'exact');
    assert.equal(exact.similarity, 100);

    // 2. Shared intent with SEO filler modifiers ("tại nhà", "dịch vụ", "tận nơi", "Q1", "vi tính")
    const shared1 = evaluateDuplicateCandidate('sửa máy tính quận 1', {
      title: 'Dịch vụ sửa chữa máy vi tính tận nơi Q1 giá rẻ uy tín 2026',
    });
    assert.equal(shared1.matched, true);
    assert.equal(shared1.matchType, 'shared_intent');
    assert.ok(shared1.similarity >= 90, `expected >= 90, got ${shared1.similarity}`);

    const shared2 = evaluateDuplicateCandidate('dịch vụ sửa máy tính tại nhà quận 1', {
      title: 'Sửa Máy Tính Quận 1',
      url: 'https://itsieuviet.com/sua-may-tinh-quan-1/',
    });
    assert.equal(shared2.matched, true);
    assert.equal(shared2.matchType, 'shared_intent');
    assert.equal(
      extractCoreSearchQuery('dịch vụ sửa máy tính tại nhà quận 1'),
      'sửa máy tính quận 1',
    );

    // 3. Broader city / NFD combining accent match ("Sửa máy tính tại ✅ TP.HCM")
    const broad = evaluateDuplicateCandidate('sửa máy tính quận 1', {
      title: 'Sư\u0309a ma\u0301y ti\u0301nh ta\u0323i ✅ TP.HCM',
      url: 'https://itsieuviet.com/sua-may-tinh-tai-tp-hcm/',
    });
    assert.equal(broad.matched, true);
    assert.equal(broad.matchType, 'related_intent');

    // 4. Negative guards: Quận 12 / Quận 10 / Máy in Quận 1 / Biên Hoà MUST NOT falsely match Quận 1
    const q12 = evaluateDuplicateCandidate('sửa máy tính quận 1', {
      title: 'Sửa Máy Tính Quận 12',
      url: 'https://itsieuviet.com/sua-may-tinh-quan-12/',
    });
    assert.equal(q12.matched, false, 'Quận 12 must not match Quận 1');

    const q10 = evaluateDuplicateCandidate('sửa máy tính quận 1', {
      title: 'Sửa Chữa Máy Vi Tính Quận 10',
      url: 'https://itsieuviet.com/sua-chua-may-vi-tinh-quan-10/',
    });
    assert.equal(q10.matched, false, 'Quận 10 must not match Quận 1');

    const printerQ1 = evaluateDuplicateCandidate('sửa máy tính quận 1', {
      title: 'Sửa máy in quận 1',
      url: 'https://itsieuviet.com/sua-may-in-quan-1/',
    });
    assert.equal(printerQ1.matched, false, 'Máy in must not match Máy tính');

    const bienHoa = evaluateDuplicateCandidate('sửa máy tính quận 1', {
      title: 'Sửa máy tính tại Biên Hoà',
      url: 'https://itsieuviet.com/sua-may-tinh-tai-bien-hoa/',
    });
    assert.equal(bienHoa.matched, false, 'Biên Hoà must not match Quận 1');
  },
);

const failed = results.filter((r) => !r.pass);
console.log(
  `test-content-seo-module summary: ${results.length - failed.length}/${results.length} PASS`,
);
if (failed.length > 0) process.exit(1);
