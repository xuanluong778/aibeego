import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { applyTemplateContent } from '@marketingspa/shared';
import { LandingPageTemplateContentDialog } from '/workspace/apps/web/src/components/landing-pages/landing-page-template-content-dialog';
import { makeSpec } from '/workspace/scripts/test-lab/lp-ai-p0/fixture.cjs';
const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
function Harness() {
  const [spec, setSpec] = useState(makeSpec);
  const [open, setOpen] = useState(true);
  const [applied, setApplied] = useState<any>(null);
  const published = React.useRef(makeSpec());
  (window as any).__QA_SPEC = spec;
  (window as any).__QA_PUBLISHED = published.current;
  (window as any).__QA_APPLIED = applied;
  return <QueryClientProvider client={client}><div>
    {open && <LandingPageTemplateContentDialog pageId="qa-p0" currentSpec={spec} onClose={() => setOpen(false)} onApply={(snapshot, proposals, selected, images, confirmed) => {
      const out = applyTemplateContent(spec, snapshot, proposals, selected, images, confirmed);
      if (!out.conflicts.length) setSpec(out.spec);
      setApplied({ applied: out.applied, conflicts: out.conflicts });
      return out;
    }} />}
  </div></QueryClientProvider>;
}
createRoot(document.getElementById('root')!).render(<Harness />);
