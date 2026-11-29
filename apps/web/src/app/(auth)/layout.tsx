import { Suspense } from 'react';
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0A3D30] p-4">
      <Suspense fallback={null}>{children}</Suspense>
    </div>
  );
}
