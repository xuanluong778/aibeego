import { Suspense } from 'react';
import { LegalFooter } from '@/components/shared/legal-footer';
import { PublicPolicyHeader } from '@/components/shared/public-policy-header';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#0A3D30]">
      <PublicPolicyHeader />
      <main className="flex flex-1 items-center justify-center p-4 py-8">
        <Suspense fallback={null}>{children}</Suspense>
      </main>
      <LegalFooter />
    </div>
  );
}
