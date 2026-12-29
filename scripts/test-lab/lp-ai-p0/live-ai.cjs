// Executed as a short-lived child in marketingspa-api; the running Nest service is not modified.
const { ConfigService } = require('/app/node_modules/@nestjs/config');
const { creditCallContext } = require('/app/node_modules/@marketingspa/database');
const S = require('/app/node_modules/@marketingspa/shared');
const { OpenAiService } = require('/app/dist/openai/openai.service');
const { LandingPageAiService } = require('/app/dist/landing-pages/landing-page-ai.service');
const fs = require('node:fs');
setTimeout(() => process.exit(124), 130000).unref();
(async () => {
  const input = JSON.parse(fs.readFileSync(0, 'utf8'));
  const charges = [];
  const credit = { getFeatureCost: async () => 1, runPaidFeature: async p => {
    charges.push({ featureCode: p.featureCode, amount: p.amount });
    return p.fn({ markProviderStarted() {} });
  } };
  const provider = new OpenAiService(new ConfigService(), credit);
  if (!provider.isConfigured()) throw Error('AI_NOT_CONFIGURED');
  const captures = [];
  const originalChat = provider.chatCompletion.bind(provider);
  provider.chatCompletion = async (params) => {
    const raw = await originalChat(params);
    try {
      const parsed = S.extractJsonObject(raw);
      captures.push({ proposals: (parsed.proposals || []).map(p => ({
        slotId: p.slotId, text: typeof p.text === 'string' ? p.text.slice(0, 2000) : undefined,
        status: p.status, evidence: p.evidence, factIds: p.factIds,
      })) });
    } catch { captures.push({ parseError: true, length: raw.length }); }
    return raw;
  };
  const originalFetch = global.fetch;
  let calls = 0, success = 0;
  const allowed = new URL(provider.getBaseUrl()).origin;
  global.fetch = async (url, init) => {
    if (new URL(String(url)).origin !== allowed) throw Error('UNEXPECTED_PROVIDER_ORIGIN');
    calls++;
    const res = await originalFetch(url, init); if (res.ok) success++; return res;
  };
  const brief = S.normalizeTemplateContentBrief(input.brief);
  const snapshot = S.sanitizeLandingPageSpec(input.snapshot);
  const slots = S.collectTemplateContentSlots(snapshot);
  const manifest = S.buildTemplateContentManifest(snapshot);
  const outline = S.planTemplateContent(slots, brief, manifest);
  const ai = new LandingPageAiService(provider);
  const generated = await creditCallContext.run({ organizationId: 'p0-isolated-copy', featureCode: 'ai.landing-page.template-content', referenceId: 'p0-local-check' }, () => ai.generateTemplateContent(slots, brief, outline, manifest));
  console.log('P0_LIVE_RESULT ' + JSON.stringify({ ...generated, slots, images: [], protectedSlotIds: S.protectedTemplateSlotIds(snapshot, input.template || snapshot), captures, telemetry: { configured: true, calls, successfulCalls: success, aiSlots: generated.proposals.filter(p => p.source === 'ai').length, provider: provider.getProvider(), model: provider.getDefaultModel(), creditFixtureOperations: charges.length, ledger: 'isolated-memory-fixture-no-account-mutation' } }));
})().catch(e => { console.error('P0 live generation failed:', String(e.message).replace(/(?:sk-|Bearer\s+)[\w-]+/gi, '[redacted]')); process.exitCode = 1; });
