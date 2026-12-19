/**
 * LP06: Form thu lead trên trang công khai
 * Tài liệu: docs/test case/suites/LP06-form-thu-lead-test-suites.md
 * File này được sinh từ tài liệu test suite; mỗi `suite` khớp một Suite, mỗi `tc`/`todo` khớp một Test case (cùng mã).
 * Chạy: xem tests/landing-page/README.md
 */
import assert from 'node:assert/strict';
import { suite, tc, todo } from '../support/harness';
import { actual, expected, fake, sent } from '../support/trace';
import { after } from 'node:test';
import { closeBrowser, horizontalOverflow, withPublicPage } from '../support/browser';
after(closeBrowser);
import { as, pub } from '../support/api';
import { findLeads, getPage, publishedPage, publicGet, submitLead, trackEvent, useCleanup, newPage, newSavedPage, autosave } from '../support/lp';
import { LEAD_CASES, VALID_LEAD, FAKE_EVENT, freshEmail, freshIp, freshPhone, leadWith } from '../fixtures/leads';
import { makeSpec, SMOKE } from '../fixtures/specs';
import { uniqSlug } from '../fixtures/run';
import { isSafeWebhookUrl } from '../../../packages/shared/src/funnel-automation';
import { buildLandingPageLeadWebhookPayload } from '../../../packages/shared/src/landing-page-lead-crm';
import { postLandingPageLeadWebhook } from '../../../packages/shared/src/landing-page-webhook';
import { sanitizeLandingPageChatbotConfig, buildLandingPageChatbotPublicConfig, stripLandingPageChatbotOrgBindings } from '../../../packages/shared/src/landing-page-chatbot';

useCleanup();

suite("LP06-S01", "Gửi form thành công", () => {
  tc("LP06-S01-TC001", "Gửi form trang smoke và xác nhận lead đúng tổ chức, đúng nguồn [SMOKE] (HTTP)", { prio: 'P0', layer: 'api', accounts: ['ORG_A_OWNER', 'ORG_B_OWNER'], smoke: 'SMOKE-5' }, async () => {
  const a = await as('ORG_A_OWNER');
  const b = await as('ORG_B_OWNER');
  const page = await publishedPage(a, SMOKE.headline);
  const body = leadWith({ fields: { name: SMOKE.leadName, phone: SMOKE.leadPhone, email: SMOKE.leadEmail } });
  const ip = freshIp();
  fake('IP giả gửi qua X-Forwarded-For', ip);
  const r = await submitLead(page.slug, body, ip);
  assert.ok(r.status < 300, `gửi form phải thành công, nhận ${r.status}`);
  assert.equal(r.body.ok, true);
  const mine = await findLeads(a, SMOKE.leadPhone);
  const lead = mine.find((l) => String(l.phone ?? '').replace(/\D/g, '').endsWith(SMOKE.leadPhone.slice(-9)));
  assert.ok(lead, 'lead phải xuất hiện trong CRM của tổ chức A');
  assert.match(JSON.stringify(lead), /landing[_ -]?page/i, 'nguồn lead là Landing Page');
  assert.match(JSON.stringify(lead), new RegExp(page.id), 'lead gắn đúng trang (landingPageId trong ghi chú/trường)');
  const theirs = await findLeads(b, SMOKE.leadPhone);
  assert.equal(theirs.length, 0, 'tổ chức B không thấy lead của tổ chức A');
  });
  tc("LP06-S01-TC002", "Phản hồi API đúng cấu trúc (HTTP)", { prio: 'P0', layer: 'api', accounts: ['ORG_A_OWNER'] }, async () => {
  const c = await as('ORG_A_OWNER');
  const page = await publishedPage(c, 'LEAD-RESP');
  const r = await submitLead(page.slug, leadWith({ fields: { name: 'Resp', phone: freshPhone() } }), freshIp());
  assert.ok(r.status < 300);
  assert.equal(r.body.ok, true);
  assert.notEqual(r.body.skipped, true, 'gửi hợp lệ không bị coi là spam');
  });
  tc("LP06-S01-TC003", "Chỉ có email (HTTP)", { prio: 'P0', layer: 'api', accounts: ['ORG_A_OWNER'] }, async () => {
  const c = await as('ORG_A_OWNER');
  const page = await publishedPage(c, 'LEAD-EMAIL');
  const email = freshEmail();
  const r = await submitLead(page.slug, { fields: { name: 'Chỉ Email', email } }, freshIp());
  assert.ok(r.status < 300);
  assert.equal(r.body.ok, true);
  assert.ok((await findLeads(c, email)).length >= 1);
  });
  tc("LP06-S01-TC004", "Chỉ có số điện thoại (HTTP)", { prio: 'P0', layer: 'api', accounts: ['ORG_A_OWNER'] }, async () => {
  const c = await as('ORG_A_OWNER');
  const page = await publishedPage(c, 'LEAD-PHONE');
  const phone = freshPhone();
  const r = await submitLead(page.slug, { fields: { name: 'Chỉ SĐT', phone } }, freshIp());
  assert.ok(r.status < 300);
  assert.ok((await findLeads(c, phone)).length >= 1);
  });
  todo("LP06-S01-TC005", "Tên trường thay thế được nhận diện", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S01-TC006", "Không có tên", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S01-TC007", "Các trường phụ vào ghi chú", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S01-TC008", "Thuộc tính truy vết mặc định", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S01-TC009", "Thuộc tính truy vết UTM từ link", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S01-TC010", "Gửi từ nhiều khối form", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S01-TC011", "Gửi form khi đang xem Preview", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  tc("LP06-S01-TC012", "Nhấp đúp nút gửi (HTTP)", { prio: 'P0', layer: 'api', accounts: ['ORG_A_OWNER'] }, async () => {
  const c = await as('ORG_A_OWNER');
  const page = await publishedPage(c, 'LEAD-DOUBLE');
  const phone = freshPhone();
  const ip = freshIp();
  const body = { fields: { name: 'Nhấp đúp', phone } };
  const [x, y] = await Promise.all([submitLead(page.slug, body, ip), submitLead(page.slug, body, ip)]);
  fake('2 request y hệt, gửi đồng thời', [x.status, y.status]);
  const leads = await findLeads(c, phone);
  assert.equal(leads.length, 1, 'chỉ có một lead trong CRM dù bấm hai lần');
  });
});

suite("LP06-S02", "Kiểm tra dữ liệu và làm sạch", () => {
  tc("LP06-S02-TC001", "Thiếu cả SĐT và email (HTTP)", { prio: 'P0', layer: 'api', accounts: ['ORG_A_OWNER'] }, async () => {
  const c = await as('ORG_A_OWNER');
  const page = await publishedPage(c, 'LEAD-VALID');
  const r = await submitLead(page.slug, LEAD_CASES.thieuCaHai, freshIp());
  assert.equal(r.status, 400);
  assert.match(JSON.stringify(r.body), /Cần ít nhất Số điện thoại hoặc Email/);
  });
  tc("LP06-S02-TC002", "fields rỗng hoặc sai kiểu (HTTP)", { prio: 'P1', layer: 'api', accounts: ['ORG_A_OWNER'] }, async () => {
  const c = await as('ORG_A_OWNER');
  const page = await publishedPage(c, 'LEAD-TYPES');
  for (const [label, body] of [['thiếu fields', {}], ['fields là chuỗi', { fields: 'abc' }], ['fields là null', { fields: null }]] as const) {
    fake(label, body);
    const r = await submitLead(page.slug, body, freshIp());
    assert.equal(r.status, 400, label);
  }
  });
  todo("LP06-S02-TC003", "SĐT và email chỉ gồm khoảng trắng", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S02-TC004", "Email sai định dạng (LP06-F1)", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S02-TC005", "SĐT chứa chữ và ký tự lạ (LP06-F1)", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S02-TC006", "Trường quá dài", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S02-TC007", "Tên trường lạ bị làm sạch", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  tc("LP06-S02-TC008", "Chèn thẻ HTML (LP06-F4) (HTTP)", { prio: 'P0', layer: 'api', accounts: ['ORG_A_OWNER'] }, async () => {
  const c = await as('ORG_A_OWNER');
  const page = await publishedPage(c, 'LEAD-HTML');
  const phone = freshPhone();
  sent('tên chứa HTML', LEAD_CASES.htmlTrongTen.fields.name);
  const r = await submitLead(page.slug, { fields: { ...LEAD_CASES.htmlTrongTen.fields, phone } }, freshIp());
  assert.ok(r.status < 300);
  const lead = (await findLeads(c, phone))[0];
  actual('lead lưu', lead?.name);
  assert.equal(/<[^>]+>/.test(String(lead?.name)), false, 'thẻ HTML bị loại khỏi tên');
  });
  todo("LP06-S02-TC009", "Ký tự < đứng riêng (LP06-F4)", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S02-TC010", "SQL injection trong trường", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S02-TC011", "Unicode và emoji", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S02-TC012", "Giới hạn kích thước body", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
});

suite("LP06-S03", "Chống spam, chống trùng và giới hạn tần suất", () => {
  tc("LP06-S03-TC001", "Honeypot (HTTP)", { prio: 'P0', layer: 'api', accounts: ['ORG_A_OWNER'] }, async () => {
  const c = await as('ORG_A_OWNER');
  const page = await publishedPage(c, 'LEAD-HONEYPOT');
  const phone = freshPhone();
  const r = await submitLead(page.slug, { fields: { name: 'Bot', phone }, website: 'http://spam.example' }, freshIp());
  assert.equal(r.body.ok, true, 'bot nhận phản hồi thành công giả');
  assert.equal(r.body.skipped, true);
  assert.equal(r.body.reason, 'spam');
  assert.equal((await findLeads(c, phone)).length, 0, 'không tạo lead');
  });
  todo("LP06-S03-TC002", "Honeypot với trang không tồn tại", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  tc("LP06-S03-TC003", "Gửi lặp cùng SĐT trong 12 giây (HTTP)", { prio: 'P0', layer: 'api', accounts: ['ORG_A_OWNER'] }, async () => {
  const c = await as('ORG_A_OWNER');
  const page = await publishedPage(c, 'LEAD-DEDUPE');
  const phone = freshPhone();
  const ip = freshIp();
  const first = await submitLead(page.slug, { fields: { name: 'Lần 1', phone } }, ip);
  assert.ok(first.status < 300);
  const second = await submitLead(page.slug, { fields: { name: 'Lần 2', phone } }, ip);
  assert.equal(second.status, 429, 'gửi lại cùng SĐT trong 12 giây bị chặn');
  assert.match(JSON.stringify(second.body), /Vui lòng đợi một lát trước khi gửi lại/);
  });
  todo("LP06-S03-TC004", "Gửi lại sau 12 giây gộp vào lead cũ", { prio: 'P0', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S03-TC005", "Chống lặp cùng email, khác hoa thường", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  tc("LP06-S03-TC006", "Giới hạn 8 lần mỗi 10 phút cho một trang và một IP (HTTP)", { prio: 'P1', layer: 'api', accounts: ['ORG_A_OWNER'] }, async () => {
  const c = await as('ORG_A_OWNER');
  const page = await publishedPage(c, 'LEAD-RATE');
  const ip = freshIp();
  const results: number[] = [];
  for (let i = 0; i < 9; i++) {
    const r = await submitLead(page.slug, { fields: { name: `Lần ${i + 1}`, phone: freshPhone() } }, ip);
    results.push(r.status);
  }
  actual('mã trạng thái 9 lần gửi', results);
  assert.deepEqual(results.slice(0, 8).every((s) => s < 300), true, '8 lần đầu thành công');
  assert.equal(results[8], 429, 'lần thứ 9 trong 10 phút bị chặn (8 lần/10 phút/trang/IP)');
  });
  todo("LP06-S03-TC007", "Giới hạn 30 lần mỗi giờ cho một IP", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S03-TC008", "Giả IP qua X-Forwarded-For (LP06-F7)", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S03-TC009", "Người dùng thật cùng mạng công ty", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
});

suite("LP06-S04", "Lead trong CRM: đúng tổ chức, nguồn, gán và thẻ", () => {
  tc("LP06-S04-TC001", "Lead hiển thị ở /leads với nguồn Landing Page (HTTP)", { prio: 'P0', layer: 'api', accounts: ['ORG_A_OWNER'] }, async () => {
  const c = await as('ORG_A_OWNER');
  const page = await publishedPage(c, 'LEAD-SOURCE-CHECK');
  const phone = freshPhone();
  const r = await submitLead(page.slug, { fields: { name: 'Khách Nguồn LP', phone, email: freshEmail() } }, freshIp());
  assert.ok(r.status < 300, `gửi lead phải thành công, nhận ${r.status}`);
  const rows = await findLeads(c, phone);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].phone, phone);
  const srcText = JSON.stringify(rows[0].source ?? rows[0].leadSource ?? '').toLowerCase();
  assert.ok(srcText.includes('landing') || rows[0].landingPageId === page.id, 'lead phải gắn đúng nguồn Landing Page');
  });
  tc("LP06-S04-TC002", "Tách dữ liệu giữa hai tổ chức (HTTP)", { prio: 'P0', layer: 'api', accounts: ['ORG_A_OWNER', 'ORG_B_OWNER'] }, async () => {
  const a = await as('ORG_A_OWNER');
  const b = await as('ORG_B_OWNER');
  const pageA = await publishedPage(a, 'LEAD-TENANT-A');
  const phone = freshPhone();
  const r = await submitLead(pageA.slug, { fields: { name: 'Khách Tổ Chức A', phone } }, freshIp());
  assert.ok(r.status < 300);
  assert.equal((await findLeads(a, phone)).length, 1);
  assert.equal((await findLeads(b, phone)).length, 0, 'tổ chức B không được thấy lead của tổ chức A');
  });
  todo("LP06-S04-TC003", "Nguồn lead tự tạo khi chưa có", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S04-TC004", "Nguồn lead bị tắt được bật lại", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S04-TC005", "Cấu hình CRM của khối form", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S04-TC006", "Lead gắn đúng trang", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S04-TC007", "Điểm lead tăng khi gửi form", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S04-TC008", "Xuất lead cho khách agency", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  tc("LP06-S04-TC009", "Webhook form lead chặn SSRF và gắn chữ ký bí mật (logic)", { prio: 'P0', layer: 'unit' }, async () => {
  for (const unsafe of ['http://127.0.0.1:9999/hook', 'http://localhost:3000/hook', 'http://169.254.169.254/latest/meta-data', 'http://10.0.0.5/internal', 'http://192.168.1.1/hook']) {
    fake('SSRF URL', unsafe);
    assert.equal(isSafeWebhookUrl(unsafe), false, `phải chặn SSRF: ${unsafe}`);
    const res = await postLandingPageLeadWebhook(unsafe, buildLandingPageLeadWebhookPayload({
      event: 'landing_page.lead.created',
      organizationId: 'org-1',
      landingPageId: 'page-1',
      landingPageSlug: 'test-slug',
      blockId: 'p0_form',
      leadId: 'lead-1',
      isUpdate: false,
      fields: { name: 'A', phone: '0900000001' },
    }), 'secret-123');
    assert.deepEqual(res, { ok: false, error: 'unsafe_url' });
  }
  assert.equal(isSafeWebhookUrl('https://hooks.example.com/lp-lead'), true);
  const origFetch = globalThis.fetch;
  let capturedHeaders: Record<string, string> | undefined;
  globalThis.fetch = (async (_url: any, init: any) => {
    capturedHeaders = init?.headers as Record<string, string>;
    return new Response('{}', { status: 200 });
  }) as any;
  try {
    const out = await postLandingPageLeadWebhook('https://hooks.example.com/lp-lead', buildLandingPageLeadWebhookPayload({
      event: 'landing_page.lead.created',
      organizationId: 'org-1',
      landingPageId: 'page-1',
      landingPageSlug: 'test-slug',
      blockId: 'p0_form',
      leadId: 'lead-1',
      isUpdate: false,
      fields: { name: 'A', phone: '0900000001' },
    }), 'secret-xyz');
    assert.equal(out.ok, true);
    assert.equal(capturedHeaders?.['X-LP-Webhook-Secret'], 'secret-xyz');
  } finally {
    globalThis.fetch = origFetch;
  }
  });
  todo("LP06-S04-TC010", "Phân biệt trigger Automation lần đầu và gửi lại", { prio: 'P1', why: "cần stack API+DB test; chưa viết code" });
});

suite("LP06-S05", "Theo dõi sự kiện trang công khai", () => {
  tc("LP06-S05-TC001", "Ghi sự kiện xem trang (HTTP)", { prio: 'P1', layer: 'api', accounts: ['ORG_A_OWNER'] }, async () => {
  const c = await as('ORG_A_OWNER');
  const page = await publishedPage(c, 'EVENT-VIEW');
  const r = await trackEvent(page.slug, FAKE_EVENT, freshIp());
  assert.ok(r.status < 300);
  });
  todo("LP06-S05-TC002", "Ghi sự kiện bấm CTA và bắt đầu form", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  tc("LP06-S05-TC003", "eventType không hợp lệ (HTTP)", { prio: 'P1', layer: 'api', accounts: ['ORG_A_OWNER'] }, async () => {
  const c = await as('ORG_A_OWNER');
  const page = await publishedPage(c, 'EVENT-INVALID');
  const r = await trackEvent(page.slug, { ...FAKE_EVENT, eventType: 'HACK' }, freshIp());
  assert.equal(r.status, 400, 'eventType ngoài PAGE_VIEW|CTA_CLICK|FORM_START|FORM_SUBMIT|LEAD bị từ chối');
  });
  todo("LP06-S05-TC004", "Gửi form tạo sự kiện lặp (LP06-F5)", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S05-TC005", "Giới hạn tần suất sự kiện", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S05-TC006", "Sự kiện honeypot", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S05-TC007", "Sự kiện cho trang chưa xuất bản", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S05-TC008", "Khách giả sự kiện LEAD", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
});

suite("LP06-S06", "Trạng thái trang, bản xem trước và định danh tổ chức", () => {
  tc("LP06-S06-TC001", "Trang đã hủy xuất bản không nhận lead (HTTP)", { prio: 'P0', layer: 'api', accounts: ['ORG_A_OWNER'] }, async () => {
  const c = await as('ORG_A_OWNER');
  const page = await publishedPage(c, 'LEAD-UNPUBLISHED');
  await c.post(`/landing-pages/${page.id}/unpublish`);
  const phone = freshPhone();
  const r = await submitLead(page.slug, { fields: { name: 'Sau khi gỡ', phone } }, freshIp());
  assert.equal(r.status, 404);
  assert.equal((await findLeads(c, phone)).length, 0);
  });
  tc("LP06-S06-TC002", "Trang nháp chưa từng xuất bản (HTTP)", { prio: 'P1', layer: 'api', accounts: ['ORG_A_OWNER'] }, async () => {
  const c = await as('ORG_A_OWNER');
  const page = await newSavedPage(c, 'LEAD-DRAFT');
  const r = await submitLead(page.slug, { fields: { name: 'Nháp', phone: freshPhone() } }, freshIp());
  assert.equal(r.status, 404);
  });
  todo("LP06-S06-TC003", "Trang đã lưu trữ", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  tc("LP06-S06-TC004", "Slug không tồn tại (HTTP)", { prio: 'P2', layer: 'api' }, async () => {
  const r = await submitLead('khong-ton-tai-lpt-xyz', { fields: { name: 'X', phone: freshPhone() } }, freshIp());
  assert.equal(r.status, 404);
  });
  tc("LP06-S06-TC005", "Slug trùng giữa hai tổ chức (LP06-F6) (HTTP)", { prio: 'P0', layer: 'api', accounts: ['ORG_A_OWNER', 'ORG_B_OWNER'] }, async () => {
  const a = await as('ORG_A_OWNER');
  const b = await as('ORG_B_OWNER');
  const sharedSlug = uniqSlug('shared-lead');
  const rawA = await newPage(a, uniqSlug('shared-a'));
  const rawB = await newPage(b, uniqSlug('shared-b'));
  assert.ok((await a.patch(`/landing-pages/${rawA.id}`, { slug: sharedSlug })).status < 300);
  assert.ok((await b.patch(`/landing-pages/${rawB.id}`, { slug: sharedSlug })).status < 300);
  await autosave(a, rawA.id, { spec: makeSpec({ headline: 'SHARED-A' }), base: 0, revision: 1, requestId: `req-sa-${rawA.id.slice(-6)}` });
  await autosave(b, rawB.id, { spec: makeSpec({ headline: 'SHARED-B' }), base: 0, revision: 1, requestId: `req-sb-${rawB.id.slice(-6)}` });
  assert.ok((await a.post(`/landing-pages/${rawA.id}/publish`, { clientRevision: 1 })).status < 300);
  assert.ok((await b.post(`/landing-pages/${rawB.id}/publish`, { clientRevision: 1 })).status < 300);
  const orgAId = (await getPage(a, rawA.id)).organizationId;
  assert.ok(orgAId, 'phải lấy được organizationId của trang A');
  const phone = freshPhone();
  const r = await pub.post(`/landing-pages/public/${encodeURIComponent(sharedSlug)}/lead`, { fields: { name: 'Scoped Lead', phone } }, {
    query: { organizationId: orgAId },
    headers: { 'X-Forwarded-For': freshIp() },
  });
  assert.ok(r.status < 300, `gửi form kèm organizationId phải thành công, nhận ${r.status}`);
  assert.equal((await findLeads(a, phone)).length, 1);
  assert.equal((await findLeads(b, phone)).length, 0);
  });
  todo("LP06-S06-TC006", "Form khi chuyển renderer của trang cũ", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S06-TC007", "Mất mạng khi gửi form", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  tc("LP06-S06-TC008", "Trùng slug đa tổ chức phải từ chối 404 khi thiếu scope (LP06-F6) (HTTP)", { prio: 'P0', layer: 'api', accounts: ['ORG_A_OWNER', 'ORG_B_OWNER'] }, async () => {
  const a = await as('ORG_A_OWNER');
  const b = await as('ORG_B_OWNER');
  const sharedSlug = uniqSlug('ambiguous-slug');
  const rawA = await newPage(a, uniqSlug('amb-a'));
  const rawB = await newPage(b, uniqSlug('amb-b'));
  assert.ok((await a.patch(`/landing-pages/${rawA.id}`, { slug: sharedSlug })).status < 300);
  assert.ok((await b.patch(`/landing-pages/${rawB.id}`, { slug: sharedSlug })).status < 300);
  await autosave(a, rawA.id, { spec: makeSpec({ headline: 'AMB-A' }), base: 0, revision: 1, requestId: `req-aa-${rawA.id.slice(-6)}` });
  await autosave(b, rawB.id, { spec: makeSpec({ headline: 'AMB-B' }), base: 0, revision: 1, requestId: `req-ab-${rawB.id.slice(-6)}` });
  assert.ok((await a.post(`/landing-pages/${rawA.id}/publish`, { clientRevision: 1 })).status < 300);
  assert.ok((await b.post(`/landing-pages/${rawB.id}/publish`, { clientRevision: 1 })).status < 300);
  assert.equal((await publicGet(sharedSlug)).status, 404, 'trùng slug thiếu organizationId không được đoán tenant');
  const submit = await submitLead(sharedSlug, { fields: { name: 'Ambiguous', phone: freshPhone() } }, freshIp());
  assert.equal(submit.status, 404, 'gửi lead thiếu organizationId khi trùng slug phải 404');
  });
});

suite("LP06-S07", "Hiển thị form, theo ngành và responsive", () => {
  todo("LP06-S07-TC001", "Form khóa học không có Công ty/Quy mô", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S07-TC002", "Form B2B có Công ty", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S07-TC003", "Form trong hero không nhảy vị trí", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  tc("LP06-S07-TC004", "Form không tràn ngang (HTTP)", { prio: 'P1', layer: 'e2e', accounts: ['ORG_A_OWNER'] }, async () => {
  const c = await as('ORG_A_OWNER');
  const page = await publishedPage(c, 'FORM-KHONG-TRAN');
  for (const vp of ['mobile', 'tablet', 'desktop'] as const) {
    await withPublicPage(page.slug, vp, async (p) => {
      const form = p.locator('form').first();
      assert.ok(await form.isVisible());
      const box = await form.boundingBox();
      actual(`${vp} khung form`, box);
      assert.ok(box && box.x >= 0 && box.x + box.width <= (p.viewportSize()?.width ?? 0) + 1, `${vp}: form nằm trong khung nhìn`);
      assert.equal(await horizontalOverflow(p), 0);
    });
  }
  });
  todo("LP06-S07-TC005", "Thông báo lỗi và thành công hiển thị", { prio: 'P1', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S07-TC006", "Bàn phím và hỗ trợ truy cập", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
  todo("LP06-S07-TC007", "Tự điền của trình duyệt", { prio: 'P2', why: "cần stack API+DB test hoặc giao diện thật; chưa viết code" });
});

suite("LP06-S08", "Chatbot widget trên trang công khai & thu lead qua chatbot", () => {
  tc("LP06-S08-TC001", "Đọc cấu hình chatbot công khai và preview (logic)", { prio: 'P0', layer: 'unit' }, async () => {
  const noBot = sanitizeLandingPageChatbotConfig({ enabled: true, botId: 'not-a-uuid' });
  assert.equal(buildLandingPageChatbotPublicConfig({
    pageId: 'page-1', slug: 'demo-page', config: noBot, fallbackBotName: 'Bot Mặc Định',
  }), null, 'botId không phải UUID hợp lệ phải trả null');

  const valid = sanitizeLandingPageChatbotConfig({
    enabled: true,
    botId: '11111111-1111-4111-8111-111111111111',
    knowledgeSourceIds: ['22222222-2222-4222-8222-222222222222', 'bad-id'],
    displayName: `  ${'Tư vấn '.repeat(20)}  `,
    greeting: 'Xin chào quý khách',
    primaryColor: 'javascript:bad',
    position: 'bottom-left',
    enableHandoff: false,
  });
  assert.ok(valid && valid.enabled);
  assert.equal(valid.displayName!.length <= 80, true, 'displayName bị giới hạn 80 ký tự');
  assert.deepEqual(valid.knowledgeSourceIds, ['22222222-2222-4222-8222-222222222222']);
  assert.equal(valid.position, 'bottom-left');

  const stripped = stripLandingPageChatbotOrgBindings(valid);
  assert.equal('botId' in (stripped || {}), false, 'stripLandingPageChatbotOrgBindings phải bỏ botId nội bộ');
  assert.equal('knowledgeSourceIds' in (stripped || {}), false, 'stripLandingPageChatbotOrgBindings phải bỏ knowledgeSourceIds');

  const cfg = buildLandingPageChatbotPublicConfig({
    pageId: 'page-1',
    slug: 'demo-page',
    config: valid,
    fallbackBotName: 'Bot Mặc Định',
    fallbackGreeting: 'Chào bạn!',
    hotline: '0909000999',
  });
  assert.ok(cfg, 'cấu hình chatbot công khai phải được tạo khi enabled=true và botId hợp lệ');
  assert.equal(cfg.pageId, 'page-1');
  assert.equal(cfg.slug, 'demo-page');
  assert.equal(cfg.hotline, '0909000999');
  assert.equal(cfg.primaryColor, '#0B2115', 'màu không hợp lệ phải quay về mặc định');
  });
  todo("LP06-S08-TC002", "Nhắn tin chatbot khi còn hạn mức vs hết hạn mức (limit_exceeded)", { prio: 'P0', why: "chạy trong Test Lab adapter cô lập (landing-page-api) với AI stub + usage quota" });
  todo("LP06-S08-TC003", "Chế độ nhân viên tiếp quản (humanTakeover)", { prio: 'P0', why: "chạy trong Test Lab adapter cô lập (landing-page-api) để bật tắt humanTakeover" });
  todo("LP06-S08-TC004", "Thu lead qua chatbot và chống trùng trong 10 phút", { prio: 'P0', why: "chạy trong Test Lab adapter cô lập (landing-page-api) với bot ACTIVE" });
  todo("LP06-S08-TC005", "CORS strict trên domain tùy chỉnh đã xác minh", { prio: 'P0', why: "chạy trong Test Lab adapter cô lập (landing-page-api) với verified domain fixture" });
  todo("LP06-S08-TC006", "Cổng trial rollout và giữ chatbot trên custom domain", { prio: 'P1', why: "cần stack API+DB test với env flags; chưa viết code" });
  todo("LP06-S08-TC007", "Giới hạn tần suất tin nhắn và gửi lead chatbot", { prio: 'P1', why: "cần stack API+DB test; chưa viết code" });
});
