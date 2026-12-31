import assert from 'node:assert/strict';
import test from 'node:test';
import * as S from '../../../packages/shared/src/index';
import { publishedFormVersions } from '../../../apps/api/src/landing-pages/landing-page-form-contract';
import {
  INSPECTOR_RAIL_WIDTH,
  INSPECTOR_ROOT_NAV_ENTRY,
  inspectorNavKey,
  pushInspectorNavHistory,
  resolveInspectorBackTarget,
} from '../../../apps/web/src/components/landing-pages/landing-page-inspector-rail';

const h = require('../../../scripts/helpers/security-regression-harness.cjs');
const { emit } = require('../../../scripts/test-lab/events.cjs');

async function step(
  caseId: string,
  title: string,
  input: unknown,
  expected: unknown,
  read: () => unknown,
) {
  const actual = await read();
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  emit({
    type: 'assertion',
    caseId,
    title,
    input,
    expected,
    actual,
    status: ok ? 'PASS' : 'FAILED',
  });
  assert.deepEqual(actual, expected);
}

test('LPSC-01..06: Sidebar Phải & Widget Liên Hệ Nổi Contracts', async (t) => {
  await t.test('LPSC-01: Sanitize Zalo, Hotline, Messenger, Map & block unsafe URIs', async () => {
    const caseId = 'LPSC-01';
    emit({
      type: 'case-start',
      id: caseId,
      caseId,
      title: 'Sanitize Zalo phone, tel:, m.me handle, Maps query & reject XSS/SSRF URIs',
      input: { zaloPhone: '0909 123 456', evilZalo: 'https://evilzalo.me/x' },
      layer: 'Shared pure unit contract',
    });

    await step(
      caseId,
      'Normalize Vietnamese Zalo phone and reject fake domain suffix',
      { phone: '0909 123 456', plus84: '+84909123456', evil: 'https://evilzalo.me/abc' },
      {
        normPhone: 'https://zalo.me/0909123456',
        normPlus84: 'https://zalo.me/0909123456',
        evilRejected: null,
      },
      () => ({
        normPhone: S.normalizeZaloContactLink('0909 123 456'),
        normPlus84: S.normalizeZaloContactLink('+84909123456'),
        evilRejected: S.normalizeZaloContactLink('https://evilzalo.me/abc'),
      }),
    );

    await step(
      caseId,
      'Resolve safe channel hrefs & block javascript/data/localhost SSRF',
      { messengerHandle: '@suongspa', ssrf: 'http://127.0.0.1/fb', xss: 'javascript:alert(1)' },
      {
        phoneHref: 'tel:0909123456',
        messengerHref: 'https://m.me/suongspa',
        mapHref: 'https://www.google.com/maps/search/?api=1&query=Q1%20HCM',
        ssrfRejected: null,
        xssRejected: null,
      },
      () => ({
        phoneHref: S.resolveLandingPageContactChannelHref('phone', '0909 123 456'),
        messengerHref: S.resolveLandingPageContactChannelHref('messenger', '@suongspa'),
        mapHref: S.resolveLandingPageContactChannelHref('map', 'Q1 HCM'),
        ssrfRejected: S.resolveLandingPageContactChannelHref('messenger', 'http://127.0.0.1/fb'),
        xssRejected: S.resolveLandingPageContactChannelHref('zalo', 'javascript:alert(1)'),
      }),
    );

    const dirtyDraft = S.sanitizeLandingPageContactConfig(
      {
        enabled: true,
        presetId: 'floating-dock-circles',
        channels: [
          {
            id: 'c1',
            type: 'zalo',
            enabled: true,
            label: '<b>Zalo</b>',
            value: 'javascript:alert(1)',
          },
        ],
      },
      { mode: 'persist' },
    );
    await step(
      caseId,
      'Strip dangerous URI value and HTML tags during config sanitization',
      { label: '<b>Zalo</b>', value: 'javascript:alert(1)' },
      { cleanedLabel: 'bZalo/b', clearedValue: '' },
      () => ({
        cleanedLabel: dirtyDraft?.channels[0]?.label,
        clearedValue: dirtyDraft?.channels[0]?.value,
      }),
    );

    emit({ type: 'case-end', caseId, status: 'PASS' });
  });

  await t.test(
    'LPSC-02: Default position stack-above-chatbot, public builder & template strip',
    async () => {
      const caseId = 'LPSC-02';
      emit({
        type: 'case-start',
        id: caseId,
        caseId,
        title:
          'Default position places Contact above Chatbot & template strip clears private numbers',
        input: {},
        layer: 'Shared pure unit contract',
      });

      const def = S.defaultLandingPageContactConfig();
      const disabledPublic = S.buildLandingPageContactPublicConfig({
        config: {
          ...def,
          enabled: false,
          channels: [
            { id: 'p', type: 'phone', enabled: true, label: 'Hotline', value: '0909123456' },
          ],
        },
      });
      const enabledPublic = S.buildLandingPageContactPublicConfig({
        config: {
          ...def,
          enabled: true,
          presetId: 'mini-concierge-card',
          channels: [
            { id: 'p', type: 'phone', enabled: true, label: 'Hotline', value: '0909123456' },
            { id: 'z', type: 'zalo', enabled: true, label: 'Zalo', value: '0909123456' },
            { id: 'm', type: 'messenger', enabled: false, label: 'Msg', value: 'suongspa' },
          ],
        },
        fallbackBrandName: 'Sương Spa',
      });
      const stripped = S.stripLandingPageContactOrgBindings({
        ...def,
        enabled: true,
        presetId: 'soft-pill-bar',
        channels: [
          { id: 'p', type: 'phone', enabled: true, label: 'Hotline', value: '0909123456' },
          {
            id: 'b',
            type: 'booking_anchor',
            enabled: true,
            label: 'Đặt lịch',
            value: '#lead-form',
          },
        ],
      });

      await step(
        caseId,
        'Verify default position, active public channel filter & stripped template export',
        {},
        {
          defaultPosition: 'stack-above-chatbot',
          disabledIsNull: true,
          publicEnabled: true,
          publicPosition: 'stack-above-chatbot',
          publicChannelTypes: ['phone', 'zalo'],
          strippedEnabled: false,
          strippedPreset: 'soft-pill-bar',
          strippedPhoneValue: '',
          strippedAnchorValue: '#lead-form',
        },
        () => ({
          defaultPosition: def.position,
          disabledIsNull: disabledPublic === null,
          publicEnabled: enabledPublic?.enabled,
          publicPosition: enabledPublic?.position,
          publicChannelTypes: enabledPublic?.channels.map((c) => c.type),
          strippedEnabled: stripped?.enabled,
          strippedPreset: stripped?.presetId,
          strippedPhoneValue: stripped?.channels.find((c) => c.type === 'phone')?.value,
          strippedAnchorValue: stripped?.channels.find((c) => c.type === 'booking_anchor')?.value,
        }),
      );

      emit({ type: 'case-end', caseId, status: 'PASS' });
    },
  );

  await t.test(
    'LPSC-03: 1-click BusinessProfile autofill maps hotline, Zalo, Facebook & brand',
    async () => {
      const caseId = 'LPSC-03';
      emit({
        type: 'case-start',
        id: caseId,
        caseId,
        title: 'BusinessProfile 1-click autofill maps Hotline -> Phone+Zalo, Facebook -> Messenger',
        input: { brandName: 'Sương Spa', hotline: '0909888777' },
        layer: 'Shared pure unit contract',
      });

      const filled = S.buildLandingPageContactFromBusinessProfile(
        S.defaultLandingPageContactConfig(),
        {
          brandName: 'Sương Spa',
          hotline: '0909888777',
          facebookUrl: 'https://facebook.com/suongspa',
          address: '12 Nguyễn Huệ, Q1',
          brandColor: '#059669',
        },
      );

      await step(
        caseId,
        'Autofill enables widget and maps channels accurately',
        { hotline: '0909888777', facebookUrl: 'https://facebook.com/suongspa' },
        {
          enabled: true,
          labelText: 'Tư vấn Sương Spa',
          primaryColor: '#059669',
          phoneVal: '0909888777',
          zaloVal: '0909888777',
          msgVal: 'https://facebook.com/suongspa',
          mapVal: '12 Nguyễn Huệ, Q1',
        },
        () => ({
          enabled: filled.enabled,
          labelText: filled.labelText,
          primaryColor: filled.primaryColor,
          phoneVal: filled.channels.find((c) => c.type === 'phone')?.value,
          zaloVal: filled.channels.find((c) => c.type === 'zalo')?.value,
          msgVal: filled.channels.find((c) => c.type === 'messenger')?.value,
          mapVal: filled.channels.find((c) => c.type === 'map')?.value,
        }),
      );

      emit({ type: 'case-end', caseId, status: 'PASS' });
    },
  );

  await t.test(
    'LPSC-04: LandingPageSpec lifecycle preserves contactWidget on sanitize & clone',
    async () => {
      const caseId = 'LPSC-04';
      emit({
        type: 'case-start',
        id: caseId,
        caseId,
        title: 'sanitizeLandingPageSpec & cloneLandingPageSpecWithNewIds preserve contactWidget',
        input: { presetId: 'expandable-fab' },
        layer: 'Shared pure unit contract',
      });

      const spec = {
        ...S.createEmptyLandingPageSpec('MODERN'),
        contactWidget: {
          ...S.defaultLandingPageContactConfig(),
          enabled: true,
          presetId: 'expandable-fab' as const,
          channels: [
            {
              id: 'ch_1',
              type: 'phone' as const,
              enabled: true,
              label: 'Hotline',
              value: '0901234567',
            },
          ],
        },
      };
      const sanitized = S.sanitizeLandingPageSpec(spec);
      const cloned = S.cloneLandingPageSpecWithNewIds(sanitized);

      await step(
        caseId,
        'Sanitized and cloned spec keep contactWidget intact',
        {},
        {
          sanitizedPreset: 'expandable-fab',
          sanitizedPhone: '0901234567',
          clonedPreset: 'expandable-fab',
          clonedPhone: '0901234567',
        },
        () => ({
          sanitizedPreset: sanitized.contactWidget?.presetId,
          sanitizedPhone: sanitized.contactWidget?.channels[0]?.value,
          clonedPreset: cloned.contactWidget?.presetId,
          clonedPhone: cloned.contactWidget?.channels[0]?.value,
        }),
      );

      emit({ type: 'case-end', caseId, status: 'PASS' });
    },
  );

  await t.test(
    'LPSC-05: API getPublicBySlug & getPublicByPreviewToken expose safe contactConfig & strip raw spec',
    async () => {
      const caseId = 'LPSC-05';
      emit({
        type: 'case-start',
        id: caseId,
        caseId,
        title:
          'Real API getPublicBySlug & getPublicByPreviewToken expose only active channels and strip spec.contactWidget',
        input: { enabledPhone: '0909123456', disabledEmail: 'internal@secret.local' },
        layer: 'Source-extracted NestJS LandingPagesService (no HTTP/DB)',
      });

      const prevJwtSecret = process.env.JWT_SECRET;
      process.env.JWT_SECRET =
        prevJwtSecret || 'qa-test-jwt-secret-sidebar-contact-0123456789abcdef';
      try {
        const rawSpec = {
          ...S.createEmptyLandingPageSpec('MODERN'),
          contactWidget: {
            ...S.defaultLandingPageContactConfig(),
            enabled: true,
            presetId: 'soft-pill-bar',
            channels: [
              { id: 'ch_p', type: 'phone', enabled: true, label: 'Gọi ngay', value: '0909123456' },
              {
                id: 'ch_e',
                type: 'email',
                enabled: false,
                label: 'Internal',
                value: 'internal@secret.local',
              },
            ],
          },
        };

        const methods = h.methods(
          'apps/api/src/landing-pages/landing-pages.service.ts',
          ['parseSpec', 'toPublicSpec', 'getPublicByPreviewToken', 'getPublicBySlug'],
          {
            ...S,
            publishedFormVersions,
            isPlatformDomainKey: () => false,
            domainMethods: { getPublicByDomainKey: async () => null },
            LandingPageStatus: { ARCHIVED: 'ARCHIVED', PUBLISHED: 'PUBLISHED' },
            NotFoundException: Error,
          },
        );

        const row = {
          id: 'pg-test-1',
          organizationId: 'org-test-1',
          slug: 'suong-spa',
          name: 'Sương Spa',
          theme: 'MODERN',
          draftSpec: rawSpec,
          publishedSpec: rawSpec,
          seoTitle: 'Sương Spa',
          seoDescription: 'Phun môi 3D',
          seoCanonical: null,
          ogImage: null,
          robotsIndex: true,
          trackingConfig: null,
          subdomainSlug: 'suong-spa',
          customDomain: null,
          customDomainStatus: null,
          publishedAt: new Date(),
        };

        const ctx: any = {
          ...methods,
          rateLimit: {
            consumeOrThrow: async () => {},
            assertWithinLimit: async () => {},
          },
          buildPublicChatbotConfig: async () => null,
          resolvePublishedPage: async () => row,
          prisma: {
            landingPage: {
              findFirst: async () => row,
            },
          },
        };

        const pub = await ctx.getPublicBySlug('suong-spa', 'org-test-1');
        const prev = await ctx.getPublicByPreviewToken('a'.repeat(32));

        await step(
          caseId,
          'Public and preview payloads return clean contactConfig without leaking disabled raw spec',
          {},
          {
            pubEnabled: true,
            pubPreset: 'soft-pill-bar',
            pubChannelCount: 1,
            pubChannelHref: 'tel:0909123456',
            pubRawContactWidgetStripped: true,
            prevEnabled: true,
            prevChannelCount: 1,
            prevRawContactWidgetStripped: true,
          },
          () => ({
            pubEnabled: pub.contactConfig?.enabled,
            pubPreset: pub.contactConfig?.presetId,
            pubChannelCount: pub.contactConfig?.channels?.length,
            pubChannelHref: pub.contactConfig?.channels?.[0]?.href,
            pubRawContactWidgetStripped: !('contactWidget' in (pub.spec || {})),
            prevEnabled: prev.contactConfig?.enabled,
            prevChannelCount: prev.contactConfig?.channels?.length,
            prevRawContactWidgetStripped: !('contactWidget' in (prev.spec || {})),
          }),
        );

        emit({ type: 'case-end', caseId, status: 'PASS' });
      } catch (err) {
        emit({
          type: 'case-end',
          caseId,
          status: 'FAILED',
          error: err instanceof Error ? err.message : String(err),
        });
        throw err;
      } finally {
        if (prevJwtSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = prevJwtSecret;
      }
    },
  );

  await t.test(
    'LPSC-06: Labeled 68px Right Rail & Page-Settings Back navigation contract',
    async () => {
      const caseId = 'LPSC-06';
      emit({
        type: 'case-start',
        id: caseId,
        caseId,
        title: 'Inspector rail width (68px) and Back history resolve page-settings cleanly',
        input: { historyFrom: 'element:content', to: 'page-settings' },
        layer: 'Pure UI navigation state logic',
      });

      const h1 = pushInspectorNavHistory(
        [],
        { kind: 'element', tab: 'content' },
        { kind: 'page-settings' },
      );
      const backFromSettings = resolveInspectorBackTarget(h1, { kind: 'page-settings' });
      const backAtRootFallback = resolveInspectorBackTarget([], { kind: 'page-settings' });

      await step(
        caseId,
        'Nav history tracks page-settings and falls back to Layers root',
        {},
        {
          railWidth: 68,
          settingsKey: 'page-settings',
          backKind: 'element',
          rootKind: INSPECTOR_ROOT_NAV_ENTRY.kind,
        },
        () => ({
          railWidth: INSPECTOR_RAIL_WIDTH,
          settingsKey: inspectorNavKey({ kind: 'page-settings' }),
          backKind: backFromSettings?.target.kind,
          rootKind: backAtRootFallback?.target.kind,
        }),
      );

      emit({ type: 'case-end', caseId, status: 'PASS' });
    },
  );

  await t.test(
    'LPSC-07: Benefits numbered 3 items heal legacy preserve Tiêu đề/Nội dung rows into 1 Row 3 Columns (4/12)',
    async () => {
      const caseId = 'LPSC-07';
      emit({
        type: 'case-start',
        id: caseId,
        caseId,
        title:
          'Benefits numbered (3 items) with stale preserve Tiêu đề/Nội dung rows heals into Row(12) + Row(4,4,4) while preserving custom rows',
        input: { variant: 'numbered', itemCount: 3, legacyLabels: ['Tiêu đề', 'Nội dung'] },
        layer: 'Shared pure Flatsome hierarchy contract',
      });

      try {
        const staleBenefitsBlock = {
          id: 'benefits_3_stale',
          type: 'Benefits',
          enabled: true,
          variant: 'numbered',
          headline: 'Đôi môi đẹp theo cách của riêng bạn',
          subheadline: 'Mỗi người có một mong muốn khác nhau.',
          items: [
            { id: 'it_1', title: 'Mong muốn riêng', description: 'Mô tả 1' },
            { id: 'it_2', title: 'Giữ nét tự nhiên', description: 'Mô tả 2' },
            { id: 'it_3', title: 'Tư vấn 1:1', description: 'Mô tả 3' },
          ],
          style: {
            lpRows: [
              {
                id: 'row_legacy_hdr',
                label: 'Tiêu đề',
                mode: 'grid12',
                presetId: 'one-col',
                nativeFlow: 'preserve',
                columns: [
                  { id: 'col_hdr', spanDesktop: 12, nativeSlots: ['headline', 'subheadline'] },
                ],
              },
              {
                id: 'row_legacy_1',
                label: 'Nội dung',
                mode: 'grid12',
                presetId: 'one-col',
                nativeFlow: 'preserve',
                columns: [{ id: 'col_1', spanDesktop: 12, nativeSlots: ['item:it_1'] }],
              },
              {
                id: 'row_legacy_2',
                label: 'Nội dung',
                mode: 'grid12',
                presetId: 'one-col',
                nativeFlow: 'preserve',
                columns: [{ id: 'col_2', spanDesktop: 12, nativeSlots: ['item:it_2'] }],
              },
              {
                id: 'row_legacy_3',
                label: 'Nội dung',
                mode: 'grid12',
                presetId: 'one-col',
                nativeFlow: 'preserve',
                columns: [{ id: 'col_3', spanDesktop: 12, nativeSlots: ['item:it_3'] }],
              },
            ],
          },
        };

        const customProtectedBlock = {
          id: 'benefits_custom_keep',
          type: 'Benefits',
          enabled: true,
          variant: 'numbered',
          headline: 'Lợi ích tùy chỉnh',
          items: [
            { id: 'c_1', title: 'Mục A', description: 'Mô tả A' },
            { id: 'c_2', title: 'Mục B', description: 'Mô tả B' },
            { id: 'c_3', title: 'Mục C', description: 'Mô tả C' },
          ],
          style: {
            lpRows: [
              {
                id: 'row_custom_vip',
                label: 'Bảng giá VIP',
                mode: 'grid12',
                presetId: 'one-col',
                nativeFlow: 'custom',
                columns: [
                  {
                    id: 'col_vip',
                    spanDesktop: 12,
                    nativeSlots: ['headline', 'item:c_1', 'item:c_2', 'item:c_3'],
                  },
                ],
              },
            ],
          },
        };

        const rawSpec = {
          version: 1,
          theme: 'MODERN',
          blocks: [staleBenefitsBlock, customProtectedBlock],
        } as Parameters<typeof S.stampCanonicalTemplateLpRows>[0];
        const beforeSnapshot = JSON.stringify(rawSpec);
        const healedOnce = S.stampCanonicalTemplateLpRows(rawSpec);
        const healedTwice = S.stampCanonicalTemplateLpRows(healedOnce);
        const healedRows = S.readSectionLpRows(healedOnce.blocks[0]);
        const keptRows = S.readSectionLpRows(healedOnce.blocks[1]);

        await step(
          caseId,
          'Heals stale 12/12 preserve rows into Row(12) + Row(4,4,4) cleanly, purely, idempotently while keeping custom rows',
          { staleRowCount: 4 },
          {
            pure: true,
            idempotent: true,
            rowCount: 2,
            rowLabels: ['Row', 'Row'],
            colCounts: [1, 3],
            secondRowSpans: [4, 4, 4],
            secondRowSlots: [['item:it_1'], ['item:it_2'], ['item:it_3']],
            customLabelKept: 'Bảng giá VIP',
            customSpanKept: [12],
          },
          () => ({
            pure: JSON.stringify(rawSpec) === beforeSnapshot,
            idempotent: JSON.stringify(healedOnce) === JSON.stringify(healedTwice),
            rowCount: healedRows.length,
            rowLabels: healedRows.map((r) => r.label),
            colCounts: healedRows.map((r) => r.columns.length),
            secondRowSpans: healedRows[1]?.columns.map((c) => c.spanDesktop),
            secondRowSlots: healedRows[1]?.columns.map((c) => c.nativeSlots),
            customLabelKept: keptRows[0]?.label,
            customSpanKept: keptRows[0]?.columns.map((c) => c.spanDesktop),
          }),
        );

        emit({ type: 'case-end', caseId, status: 'PASS' });
      } catch (err) {
        emit({
          type: 'case-end',
          caseId,
          status: 'FAILED',
          error: err instanceof Error ? err.message : String(err),
        });
        throw err;
      }
    },
  );

  await t.test(
    'LPSC-08: API assertChatbotReadyForPublish rejects enabled+no-bot with CHATBOT_BOT_REQUIRED and accepts ACTIVE RAG KB bot',
    async () => {
      const caseId = 'LPSC-08';
      emit({
        type: 'case-start',
        id: caseId,
        caseId,
        title:
          'LandingPageChatbotService.assertChatbotReadyForPublish catches missing botId cleanly & resolves RAG KB doc UUID scope',
        input: {
          missingBotSpec: { enabled: true },
          ragDocUuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        },
        layer: 'Source-extracted NestJS LandingPageChatbotService (no DB)',
      });

      try {
        class TestBadRequestException extends Error {
          response: unknown;
          constructor(res: unknown) {
            super(
              typeof res === 'string'
                ? res
                : String((res as { message?: string })?.message || 'Bad Request'),
            );
            this.response = res;
          }
        }

        const ACTIVE_BOT_ID = '11111111-1111-4111-8111-111111111111';
        const DRAFT_BOT_ID = '33333333-3333-4333-8333-333333333333';
        const RAG_DOC_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

        const svcMethods = h.methods(
          'apps/api/src/landing-pages/landing-page-chatbot.service.ts',
          ['assertChatbotReadyForPublish', 'resolveBindings', 'loadSharedKbKnowledgeSources'],
          {
            BadRequestException: TestBadRequestException,
            ChatbotBotStatus: { ACTIVE: 'ACTIVE', DRAFT: 'DRAFT', PAUSED: 'PAUSED' },
            ChatbotSourceType: { MANUAL: 'MANUAL' },
            assertLpChatbotOrgTrialAllowed: () => {},
            validateLandingPageChatbotConfigLocal: S.validateLandingPageChatbotConfigLocal,
          },
        );

        const fakeSvc = {
          ...svcMethods,
          chatbot: {
            getReadyKnowledge: async () => [],
          },
          prisma: {
            chatbotBot: {
              findFirst: async ({ where }: { where: { id: string; organizationId: string } }) => {
                if (where.id === ACTIVE_BOT_ID) {
                  return {
                    id: ACTIVE_BOT_ID,
                    organizationId: where.organizationId,
                    botName: 'Lượng Auto',
                    status: 'ACTIVE',
                    knowledgeBaseId: 'kb-active-1',
                  };
                }
                if (where.id === DRAFT_BOT_ID) {
                  return {
                    id: DRAFT_BOT_ID,
                    organizationId: where.organizationId,
                    botName: 'Bot Nháp',
                    status: 'DRAFT',
                    knowledgeBaseId: null,
                  };
                }
                return null;
              },
            },
            ragKbDocument: {
              findMany: async () => [
                {
                  id: RAG_DOC_ID,
                  title: 'Tài liệu Spa',
                  content: 'Bảng giá phun môi 3D',
                  status: 'ready',
                  updatedAt: new Date('2026-12-31T00:00:00Z'),
                },
              ],
              count: async () => 1,
            },
          },
        };

        let missingCode: string | null = null;
        let missingMsg = '';
        try {
          await fakeSvc.assertChatbotReadyForPublish('org-1', {
            ...S.createEmptyLandingPageSpec('MODERN'),
            chatbot: { enabled: true, displayName: 'Bạch cốt mèo' },
          });
        } catch (e: unknown) {
          const err = e as { response?: { code?: string }; message?: string };
          missingCode = err.response?.code ?? null;
          missingMsg = err.message ?? '';
        }

        let draftCode: string | null = null;
        try {
          await fakeSvc.assertChatbotReadyForPublish('org-1', {
            ...S.createEmptyLandingPageSpec('MODERN'),
            chatbot: { enabled: true, botId: DRAFT_BOT_ID },
          });
        } catch (e: unknown) {
          draftCode = (e as { response?: { code?: string } }).response?.code ?? null;
        }

        await fakeSvc.assertChatbotReadyForPublish('org-1', {
          ...S.createEmptyLandingPageSpec('MODERN'),
          chatbot: { enabled: false, displayName: 'Bạch cốt mèo' },
        });

        const bound = (await fakeSvc.resolveBindings(
          'org-1',
          {
            enabled: true,
            botId: ACTIVE_BOT_ID,
            knowledgeSourceIds: [RAG_DOC_ID],
          },
          true,
        )) as { sources: Array<{ id: string }>; knowledgeSourceIds?: string[] };

        await step(
          caseId,
          'Throws CHATBOT_BOT_REQUIRED when missing botId, allows disabled chatbot, and scopes RAG doc UUIDs',
          { activeBotId: ACTIVE_BOT_ID, ragDocId: RAG_DOC_ID },
          {
            missingCode: 'CHATBOT_BOT_REQUIRED',
            hasFriendlyMsg: true,
            draftCode: 'CHATBOT_BOT_INACTIVE',
            ragSourceCount: 1,
            ragSourceId: `rag:${RAG_DOC_ID}`,
          },
          () => ({
            missingCode,
            hasFriendlyMsg: missingMsg.includes('Chatbot: thiếu bot'),
            draftCode,
            ragSourceCount: bound.sources.length,
            ragSourceId: bound.sources[0]?.id,
          }),
        );

        emit({ type: 'case-end', caseId, status: 'PASS' });
      } catch (err) {
        emit({
          type: 'case-end',
          caseId,
          status: 'FAILED',
          error: err instanceof Error ? err.message : String(err),
        });
        throw err;
      }
    },
  );
});
