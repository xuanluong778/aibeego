import { createHmac, timingSafeEqual } from 'crypto';
import {
  isCountdownLaunchStyle,
  resolveLeadFormBlockFromSpec,
  type LandingPageLeadFormCrmConfig,
  type LandingPageSpec,
} from '@marketingspa/shared';

// A Form receipt is bound to the private published Form, including CRM, rather
// than the page revision. Unrelated page edits must not invalidate this Form.
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

function visibleBlock(spec: LandingPageSpec, block: LandingPageSpec['blocks'][number]): boolean {
  const visited = new Set<string>();
  let current: LandingPageSpec['blocks'][number] | undefined = block;
  while (current) {
    if (visited.has(current.id) || current.enabled === false || current.hidden) return false;
    visited.add(current.id);
    const parent: string | undefined = current.sectionPlacement?.sectionId;
    if (!parent) return true;
    current = (spec.blocks ?? []).find((candidate) => candidate.id === parent);
  }
  return false;
}

type PublishedLeadTarget = {
  blockId: string;
  crm?: LandingPageLeadFormCrmConfig;
  contract: unknown;
};

function htmlForms(html: string): string[] {
  // Input has already passed the shared template sanitizer. Include only Form
  // markup, so editing text outside a Form does not invalidate its receipt.
  return html.replace(/<!--[\s\S]*?-->/g, '').match(/<form\b[^>]*>[\s\S]*?<\/form\s*>/gi) || [];
}

export function publishedLeadTarget(
  spec: LandingPageSpec,
  blockId?: string,
): PublishedLeadTarget | null {
  if (!blockId) return null;
  const source = spec.meta?.htmlSource?.trim();
  if (source) {
    const sections =
      spec.meta?.htmlSections?.filter((section) => section.blockId && section.html) || [];
    const fragment = sections.find((section) => section.blockId === blockId);
    if (!sections.length || fragment) {
      if (!sections.length && blockId !== 'html-document') return null;
      if (fragment) {
        const host = (spec.blocks ?? []).find((block) => block.id === blockId);
        if (!host || !visibleBlock(spec, host)) return null;
      }
      const forms = htmlForms(fragment?.html || source);
      if (!forms.length) return null;
      // Imported HTML has always used the page's first LeadForm CRM defaults.
      // Keep that routing explicit; never fall back for an unknown native ID.
      const crm = resolveLeadFormBlockFromSpec(spec)?.crm;
      return { blockId, crm, contract: { kind: 'html', forms, crm } };
    }
  }
  const form = (spec.blocks ?? []).find((block) => block.id === blockId);
  if (form?.type === 'LeadForm' && visibleBlock(spec, form)) {
    return { blockId, crm: form.crm, contract: form };
  }
  if (
    form?.type === 'Countdown' &&
    (form.showSignup === true ||
      (form.showSignup !== false && isCountdownLaunchStyle(form.styleVariant))) &&
    visibleBlock(spec, form)
  ) {
    const crm = resolveLeadFormBlockFromSpec(spec)?.crm;
    return { blockId, crm, contract: { kind: 'countdown', block: form, crm } };
  }
  return null;
}

export function publishedFormVersion(pageId: string, form: unknown): string {
  const key = process.env.JWT_SECRET;
  if (!key) throw new Error('JWT_SECRET is required for published Form receipts');
  return createHmac('sha256', key)
    .update(canonical({ version: 1, pageId, form }))
    .digest('hex');
}

export function publishedFormVersions(
  pageId: string,
  spec: LandingPageSpec,
): Record<string, string> {
  return Object.fromEntries(
    ['html-document', ...(spec.blocks ?? []).map((block) => block.id)].flatMap((id) => {
      const target = publishedLeadTarget(spec, id);
      return target ? [[id, publishedFormVersion(pageId, target.contract)]] : [];
    }),
  );
}

export function matchesPublishedFormVersion(expected: string, received?: string): boolean {
  return (
    typeof received === 'string' &&
    /^[a-f0-9]{64}$/.test(received) &&
    timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(received, 'hex'))
  );
}
