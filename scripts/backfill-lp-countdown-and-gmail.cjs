#!/usr/bin/env node
/**
 * Idempotent DB backfill helper for Landing Page Countdown + Optional Gmail (gift note).
 * Reads exported JSON rows from stdin/file, writes a timestamped backup BEFORE making
 * any changes, and produces a transactional PostgreSQL SQL file (never modifies unrelated rows).
 *
 * Usage:
 *   node scripts/backfill-lp-countdown-and-gmail.cjs \
 *     --input tmp/backups/lp-export.json \
 *     --backup tmp/backups/lp-backup.json \
 *     --sql-out tmp/backups/lp-backfill.sql \
 *     --include-slugs spa-wellness-booking-first-2
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const OPTIONAL_EMAIL_LABEL = 'Email / Gmail (nhận quà tặng)';
const OPTIONAL_EMAIL_PLACEHOLDER = 'Nhập Gmail của bạn (không bắt buộc)';
const DEFAULT_SUBHEADLINE =
  'Ưu đãi áp dụng trong thời gian giới hạn — đăng ký sớm để giữ suất.';
const DEFAULT_EXPIRE_MESSAGE =
  'Chương trình ưu đãi đã kết thúc — để lại thông tin để được tư vấn trực tiếp.';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const eq = a.indexOf('=');
    if (eq > 0) {
      args[a.slice(2, eq)] = a.slice(eq + 1);
    } else {
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        args[a.slice(2)] = next;
        i += 1;
      } else {
        args[a.slice(2)] = 'true';
      }
    }
  }
  return args;
}

function futureIsoPlusDaysVietnam(days = 7, nowMs = Date.now()) {
  const target = new Date(nowMs + days * 24 * 60 * 60 * 1000 + 7 * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${target.getUTCFullYear()}-${pad(target.getUTCMonth() + 1)}-${pad(target.getUTCDate())}` +
    `T23:59:59+07:00`
  );
}

function buildCountdownHeadline(category, name) {
  if (category === 'fashion') return 'Ưu đãi bộ sưu tập — số lượng có hạn';
  if (category === 'cosmetics') return 'Ưu đãi chăm sóc da — đăng ký sớm';
  if (category === 'spa') return 'Ưu đãi đặt lịch liệu trình';
  if (category === 'clinic') return 'Ưu đãi đặt lịch thăm khám';
  if (name && typeof name === 'string') return `Ưu đãi có thời hạn — ${name}`;
  return 'Ưu đãi có thời hạn';
}

function transformCountdownBlock(block, futureEndsAt, isPageRow) {
  let changed = false;
  const next = { ...block };
  const parsed = Date.parse(String(next.endsAt || ''));
  if (!Number.isFinite(parsed) || parsed <= Date.now()) {
    next.endsAt = futureEndsAt;
    changed = true;
  }
  if (!next.timezone) {
    next.timezone = 'Asia/Ho_Chi_Minh';
    changed = true;
  }
  if (next.hidden === true) {
    next.hidden = false;
    changed = true;
  }
  if (next.enabled === false) {
    next.enabled = true;
    changed = true;
  }
  if (!isPageRow) {
    const rawSub = String(next.subheadline || '');
    if (!rawSub || /mốc demo|cần bổ sung/i.test(rawSub)) {
      next.subheadline = DEFAULT_SUBHEADLINE;
      changed = true;
    }
    const rawExp = String(next.expireMessage || '');
    if (!rawExp || /mốc demo/i.test(rawExp)) {
      next.expireMessage = DEFAULT_EXPIRE_MESSAGE;
      changed = true;
    }
    if (!String(next.headline || '').trim()) {
      next.headline = 'Ưu đãi có thời hạn';
      changed = true;
    }
  }
  return { block: next, changed };
}

function transformLeadFormFields(fields, isPageRow) {
  const list = Array.isArray(fields) ? fields.map((f) => ({ ...f })) : [];
  let changed = false;
  const existingIdx = list.findIndex((f) => f && (f.name === 'email' || f.fieldType === 'email'));
  if (existingIdx >= 0) {
    const f = list[existingIdx];
    if (!isPageRow && f.required !== true) {
      if (f.label === 'Email' && (!f.placeholder || f.placeholder === 'Email của bạn' || f.placeholder === 'ban@email.com')) {
        f.label = OPTIONAL_EMAIL_LABEL;
        f.placeholder = OPTIONAL_EMAIL_PLACEHOLDER;
        changed = true;
      }
    }
    return { fields: list, changed };
  }
  const emailField = {
    id: 'field_email_gift',
    name: 'email',
    label: OPTIONAL_EMAIL_LABEL,
    fieldType: 'email',
    required: false,
    placeholder: OPTIONAL_EMAIL_PLACEHOLDER,
  };
  const phoneIdx = list.findIndex((f) => f && (f.name === 'phone' || f.fieldType === 'tel'));
  if (phoneIdx >= 0) list.splice(phoneIdx + 1, 0, emailField);
  else list.push(emailField);
  return { fields: list, changed: true };
}

function transformSpec(spec, { category, name, futureEndsAt, ensureCountdown, isPageRow }) {
  if (!spec || typeof spec !== 'object' || !Array.isArray(spec.blocks)) {
    return { spec, changed: false, stats: { cdUpdated: false, cdAdded: false, emailAdded: false } };
  }
  let changed = false;
  let cdUpdated = false;
  let cdAdded = false;
  let emailAdded = false;

  const nextBlocks = spec.blocks.map((block) => {
    if (!block || typeof block !== 'object') return block;
    if (block.type === 'Countdown') {
      const res = transformCountdownBlock(block, futureEndsAt, isPageRow);
      if (res.changed) {
        changed = true;
        cdUpdated = true;
      }
      return res.block;
    }
    if (block.type === 'LeadForm') {
      const hadEmail = Array.isArray(block.fields)
        ? block.fields.some((f) => f && (f.name === 'email' || f.fieldType === 'email'))
        : false;
      const res = transformLeadFormFields(block.fields, isPageRow);
      if (res.changed) {
        changed = true;
        if (!hadEmail) emailAdded = true;
        return { ...block, fields: res.fields };
      }
    }
    return block;
  });

  if (ensureCountdown && !nextBlocks.some((b) => b && b.type === 'Countdown')) {
    const newCd = {
      id: 'campaign-countdown',
      type: 'Countdown',
      enabled: true,
      spacing: 'md',
      headline: buildCountdownHeadline(category, name),
      subheadline: DEFAULT_SUBHEADLINE,
      endsAt: futureEndsAt,
      timezone: 'Asia/Ho_Chi_Minh',
      showDays: true,
      showHours: true,
      showMinutes: true,
      showSeconds: true,
      expireBehavior: 'message',
      expireMessage: DEFAULT_EXPIRE_MESSAGE,
      expireCtaLabel: 'Đăng ký ngay',
      expireCtaUrl: '#lead-form',
      styleVariant: 'boxes',
    };
    const leadIdx = nextBlocks.findIndex((b) => b && b.type === 'LeadForm');
    const heroIdx = nextBlocks.findIndex((b) => b && b.type === 'Hero');
    const footerIdx = nextBlocks.findIndex((b) => b && b.type === 'Footer');
    const insertAt =
      leadIdx >= 0 ? leadIdx : heroIdx >= 0 ? heroIdx + 1 : footerIdx >= 0 ? footerIdx : nextBlocks.length;
    nextBlocks.splice(insertAt, 0, newCd);
    changed = true;
    cdAdded = true;
  }

  return {
    spec: changed ? { ...spec, blocks: nextBlocks } : spec,
    changed,
    stats: { cdUpdated, cdAdded, emailAdded },
  };
}

function sqlJsonLiteral(obj) {
  const json = JSON.stringify(obj);
  let tag = '$lp_json_' + crypto.randomBytes(4).toString('hex') + '$';
  while (json.includes(tag)) {
    tag = '$lp_json_' + crypto.randomBytes(6).toString('hex') + '$';
  }
  return `${tag}${json}${tag}::jsonb`;
}

function sqlStrLiteral(s) {
  return `'${String(s).replace(/'/g, "''")}'`;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.input || !args.backup || !args['sql-out']) {
    console.error('Missing --input, --backup, or --sql-out');
    process.exit(1);
  }
  const includeSlugs = new Set(
    String(args['include-slugs'] || 'spa-wellness-booking-first-2')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
  const days = Math.max(1, Number(args.days || 14));
  const futureEndsAt = futureIsoPlusDaysVietnam(days);

  const rawText = fs.readFileSync(args.input, 'utf8').trim();
  const payload = JSON.parse(rawText);
  const templates = Array.isArray(payload.templates) ? payload.templates : [];
  const pages = Array.isArray(payload.pages) ? payload.pages : [];

  fs.mkdirSync(path.dirname(args.backup), { recursive: true });
  fs.writeFileSync(
    args.backup,
    JSON.stringify(
      {
        capturedAt: new Date().toISOString(),
        futureEndsAt,
        templateCount: templates.length,
        pageCount: pages.length,
        templates,
        pages,
      },
      null,
      2,
    ),
    'utf8',
  );

  const sqlStmts = ['BEGIN;'];
  const summary = {
    futureEndsAt,
    templatesTotal: templates.length,
    templatesChanged: 0,
    templatesCountdownRefreshed: 0,
    templatesCountdownAdded: 0,
    templatesEmailAdded: 0,
    pagesInspected: pages.length,
    pagesChanged: 0,
    updatedPageSlugs: [],
  };

  for (const row of templates) {
    const opts = {
      category: row.category,
      name: row.name,
      futureEndsAt,
      ensureCountdown: true,
      isPageRow: false,
    };
    const defRes = transformSpec(row.definition, opts);
    const pubRes = row.published_definition
      ? transformSpec(row.published_definition, opts)
      : { spec: null, changed: false, stats: { cdUpdated: false, cdAdded: false, emailAdded: false } };

    if (defRes.changed || pubRes.changed) {
      summary.templatesChanged += 1;
      if (defRes.stats.cdUpdated || pubRes.stats.cdUpdated) summary.templatesCountdownRefreshed += 1;
      if (defRes.stats.cdAdded || pubRes.stats.cdAdded) summary.templatesCountdownAdded += 1;
      if (defRes.stats.emailAdded || pubRes.stats.emailAdded) summary.templatesEmailAdded += 1;

      const sets = [];
      if (defRes.changed) sets.push(`definition = ${sqlJsonLiteral(defRes.spec)}`);
      if (pubRes.changed) sets.push(`published_definition = ${sqlJsonLiteral(pubRes.spec)}`);
      sets.push('updated_at = NOW()');
      sqlStmts.push(
        `UPDATE landing_page_templates SET ${sets.join(', ')} WHERE id = ${sqlStrLiteral(row.id)};`,
      );
    }
  }

  for (const page of pages) {
    if (!includeSlugs.has(page.slug)) continue;
    const opts = {
      category: page.category || 'spa',
      name: page.name || page.slug,
      futureEndsAt,
      ensureCountdown: false,
      isPageRow: true,
    };
    const draftRes = page.draft_spec ? transformSpec(page.draft_spec, opts) : { spec: null, changed: false };
    const pubRes = page.published_spec ? transformSpec(page.published_spec, opts) : { spec: null, changed: false };

    if (draftRes.changed || pubRes.changed) {
      summary.pagesChanged += 1;
      summary.updatedPageSlugs.push(page.slug);
      const sets = [];
      if (draftRes.changed) sets.push(`draft_spec = ${sqlJsonLiteral(draftRes.spec)}`);
      if (pubRes.changed) sets.push(`published_spec = ${sqlJsonLiteral(pubRes.spec)}`);
      sets.push('updated_at = NOW()');
      sqlStmts.push(`UPDATE landing_pages SET ${sets.join(', ')} WHERE id = ${sqlStrLiteral(page.id)};`);
    }
  }

  sqlStmts.push('COMMIT;');
  fs.mkdirSync(path.dirname(args['sql-out']), { recursive: true });
  fs.writeFileSync(args['sql-out'], sqlStmts.join('\n') + '\n', 'utf8');
  if (args['report-out']) {
    fs.writeFileSync(args['report-out'], JSON.stringify(summary, null, 2), 'utf8');
  }
  console.log(JSON.stringify(summary, null, 2));
}

main();
