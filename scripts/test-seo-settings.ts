/**
 * Unit tests for SeoSettings backend (crypto, SSRF safe-fetch/crawl, HTML extraction, WP plugin zip).
 * Run: pnpm --filter @marketingspa/database exec tsx ../../scripts/test-seo-settings.ts
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  decryptSecret,
  encryptSecret,
  maskSecret,
} from '../apps/api/src/seo-settings/seo-crypto.util';
import {
  assertSafeOutboundUrl,
  UnsafeUrlError,
} from '../apps/api/src/seo-settings/safe-fetch.util';
import { isPublicCrawlAddress } from '../apps/api/src/seo-settings/safe-crawl.util';
import { extractReadableTextFromHtml } from '../apps/api/src/seo-settings/seo-crawl.util';
import {
  PUBLISHING_PLATFORM_IDS,
  WP_PLUGIN_FILENAME,
  WP_PLUGIN_SLUG,
  WP_PLUGIN_VERSION,
} from '../apps/api/src/seo-settings/seo-settings.constants';
import { SeoSettingsService } from '../apps/api/src/seo-settings/seo-settings.service';

type CaseResult = { name: string; pass: boolean; detail: string };
const results: CaseResult[] = [];

async function runCase(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    results.push({ name, pass: true, detail: 'OK' });
    console.log(`PASS: ${name}`);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    results.push({ name, pass: false, detail });
    console.error(`FAILED: ${name} — ${detail}`);
  }
}

async function main() {
  const prevSecret = process.env.SEO_CRYPTO_SECRET;
  process.env.SEO_CRYPTO_SECRET = 'test-seo-crypto-secret-for-unit-suite-2026';

  try {
    await runCase('seo-crypto encrypt/decrypt round-trip + random IV', () => {
      const plain = 'wp-app-pass-ABCD-1234-EFGH-5678';
      const c1 = encryptSecret(plain);
      const c2 = encryptSecret(plain);
      assert.notEqual(c1, plain, 'ciphertext must not equal plaintext');
      assert.notEqual(c1, c2, 'each encryption must use a fresh random IV');
      assert.equal(decryptSecret(c1), plain);
      assert.equal(decryptSecret(c2), plain);
    });

    await runCase('seo-crypto maskSecret hides middle characters', () => {
      const masked = maskSecret('sk-proj-1234567890abcdef');
      assert.ok(masked.startsWith('sk-p') || masked.includes('...'), `unexpected mask: ${masked}`);
      assert.ok(!masked.includes('1234567890'), 'mask must not expose secret body');
    });

    await runCase('safe-crawl isPublicCrawlAddress blocks private/loopback/metadata IPs', () => {
      const blocked = [
        '127.0.0.1',
        '10.0.0.5',
        '172.16.0.1',
        '192.168.1.10',
        '169.254.169.254',
        '::1',
      ];
      for (const ip of blocked) {
        assert.equal(isPublicCrawlAddress(ip), false, `expected ${ip} blocked`);
      }
      assert.equal(isPublicCrawlAddress('93.184.216.34'), true, 'public IPv4 should pass');
    });

    await runCase(
      'safe-fetch assertSafeOutboundUrl rejects localhost, metadata, and non-HTTP schemes',
      async () => {
        const badUrls = [
          'http://localhost:4000/secret',
          'http://127.0.0.1/admin',
          'http://169.254.169.254/latest/meta-data/',
          'ftp://example.com/file.txt',
        ];
        for (const url of badUrls) {
          let threw = false;
          try {
            await assertSafeOutboundUrl(url);
          } catch (err) {
            threw = err instanceof UnsafeUrlError || err instanceof Error;
          }
          assert.equal(threw, true, `expected assertSafeOutboundUrl to reject ${url}`);
        }
      },
    );

    await runCase(
      'extractReadableTextFromHtml strips scripts/styles and preserves title + text',
      () => {
        const html = `<!doctype html><html><head><title>  Dich vu SEO  </title><style>body{color:red}</style></head>
        <body><script>alert(1)</script><h1>Huong dan SEO</h1><p>Noi dung chuan SEO &amp; ro rang.</p></body></html>`;
        const out = extractReadableTextFromHtml(html, 'fallback');
        assert.equal(out.title, 'Dich vu SEO');
        assert.ok(out.text.includes('Huong dan SEO'));
        assert.ok(out.text.includes('Noi dung chuan SEO & ro rang.'));
        assert.ok(!out.text.includes('alert(1)'));
        assert.ok(!out.text.includes('color:red'));
      },
    );

    await runCase(
      'WordPress plugin archive maz-seo.zip exists, has valid ZIP header and maz-seo/maz-seo.php entry',
      () => {
        assert.equal(WP_PLUGIN_SLUG, 'maz-seo');
        assert.equal(WP_PLUGIN_FILENAME, 'maz-seo.zip');
        const mainPhp = fs.readFileSync(
          path.resolve(process.cwd(), 'packages/wp-plugin/maz-seo/maz-seo.php'),
          'utf8',
        );
        const verMatch = mainPhp.match(/^\s*\*\s*Version:\s*([0-9.]+)/m);
        assert.ok(verMatch?.[1], 'maz-seo.php must declare a Version header');
        assert.equal(WP_PLUGIN_VERSION, verMatch[1]);
        const zipPath = path.resolve(process.cwd(), 'apps/api/assets/maz-seo.zip');
        assert.ok(fs.existsSync(zipPath), `missing ${zipPath}`);
        const buf = fs.readFileSync(zipPath);
        assert.ok(buf.byteLength > 10_000, `zip too small: ${buf.byteLength}`);
        assert.equal(buf[0], 0x50);
        assert.equal(buf[1], 0x4b);
        assert.equal(buf[2], 0x03);
        assert.equal(buf[3], 0x04);
        assert.ok(
          buf.includes(Buffer.from('maz-seo/maz-seo.php', 'utf8')),
          'ZIP archive must contain root entry maz-seo/maz-seo.php',
        );
      },
    );

    await runCase(
      'Publishing platforms cover all 8 supported CMS platforms and validate Haravan/Shopify/Webflow/Wix fields',
      async () => {
        assert.deepEqual(
          [...PUBLISHING_PLATFORM_IDS],
          ['wordpress', 'shopify', 'haravan', 'webcake', 'wix', 'webflow', 'sapo', 'other'],
        );
        const fakePrisma = {} as never;
        const fakeConfig = { get: (_k: string, d?: string) => d ?? '' } as never;
        const svc = new SeoSettingsService(fakePrisma, fakeConfig);
        try {
          const haravanNoToken = await svc.testPublishingConnection({
            platform: 'haravan',
            siteUrl: 'https://example.com',
            username: '1000123456',
            credential: '',
          });
          assert.equal(haravanNoToken.ok, false);
          assert.ok(haravanNoToken.message.includes('com.read_contents'));

          const haravanBadBlog = await svc.testPublishingConnection({
            platform: 'haravan',
            siteUrl: 'https://example.com',
            username: 'not-a-number',
            credential: 'hrv-token-123',
          });
          assert.equal(haravanBadBlog.ok, false);
          assert.ok(haravanBadBlog.message.includes('Blog ID'));

          const webflowMissingCol = await svc.testPublishingConnection({
            platform: 'webflow',
            siteUrl: 'https://example.com',
            username: '',
            credential: 'wf-token',
          });
          assert.equal(webflowMissingCol.ok, false);
          assert.ok(webflowMissingCol.message.includes('Collection ID'));

          const wixMissingSite = await svc.testPublishingConnection({
            platform: 'wix',
            siteUrl: 'https://example.com',
            username: '',
            credential: 'wix-token',
          });
          assert.equal(wixMissingSite.ok, false);
          assert.ok(wixMissingSite.message.includes('Wix Site ID'));

          const otherOk = await svc.testPublishingConnection({
            platform: 'other',
            siteUrl: 'https://example.com',
          });
          assert.equal(otherOk.ok, true);
        } finally {
          svc.onModuleDestroy();
        }
      },
    );
  } finally {
    if (prevSecret === undefined) delete process.env.SEO_CRYPTO_SECRET;
    else process.env.SEO_CRYPTO_SECRET = prevSecret;
  }

  const failed = results.filter((r) => !r.pass);
  console.log(
    `test-seo-settings summary: ${results.length - failed.length}/${results.length} PASS`,
  );
  if (failed.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
