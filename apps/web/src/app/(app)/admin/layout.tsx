'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import {
  Activity,
  Building2,
  CreditCard,
  Coins,
  Handshake,
  LayoutDashboard,
  Plug,
  ScrollText,
  Shield,
  Users,
  Workflow,
} from 'lucide-react';
import { useCurrentUser } from '@/hooks/use-auth';
import { LoadingState } from '@/components/shared/page-state';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/i18n-provider';

const NAV = [
  { href: '/admin', labelKey: 'admin.nav.overview', icon: LayoutDashboard, exact: true },
  { href: '/admin/organizations', labelKey: 'admin.nav.organizations', icon: Building2 },
  { href: '/admin/users', labelKey: 'admin.nav.users', icon: Users },
  { href: '/admin/subscriptions', labelKey: 'admin.nav.subscriptions', icon: CreditCard },
  { href: '/admin/billing', labelKey: 'admin.nav.billing', icon: Shield },
  { href: '/admin/usage', labelKey: 'admin.nav.usage', icon: Activity },
  { href: '/admin/credit-costs', labelKey: 'admin.nav.creditCosts', icon: Coins },
  { href: '/admin/integrations', labelKey: 'admin.nav.integrations', icon: Plug },
  { href: '/admin/jobs', labelKey: 'admin.nav.jobs', icon: Workflow },
  { href: '/admin/audit', labelKey: 'admin.nav.audit', icon: ScrollText },
  { href: '/admin/affiliate', labelKey: 'admin.nav.affiliate', icon: Handshake },
] as const;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const t = useT();
  const { data: user, isLoading } = useCurrentUser();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && user && user.role !== 'SUPER_ADMIN') {
      router.replace('/overview');
    }
  }, [user, isLoading, router]);

  if (isLoading) return <LoadingState />;
  if (!user || user.role !== 'SUPER_ADMIN') {
    return (
      <div className="rounded-xl border border-red-400/30 bg-red-500/10 p-6 text-sm text-red-100">
        {t('admin.noAccess')}
      </div>
    );
  }

  const currentNav =
    NAV.find((item) =>
      'exact' in item && item.exact ? pathname === item.href : pathname.startsWith(item.href),
    ) ?? NAV[0];

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
      {/* Mobile & Tablet (< lg): dropdown selector for 11 admin sections */}
      <div className="lg:hidden">
        <Select value={currentNav.href} onValueChange={(href) => router.push(href)}>
          <SelectTrigger aria-label="Chọn mục quản trị" className="h-11 w-full font-medium">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {NAV.map((item) => (
              <SelectItem key={item.href} value={item.href}>
                {t(item.labelKey)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Desktop (lg+): vertical sidebar nav */}
      <nav className="hidden shrink-0 flex-col gap-1 lg:flex lg:w-56">
        {NAV.map((item) => {
          const { href, labelKey, icon: Icon } = item;
          const active =
            'exact' in item && item.exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors',
                active
                  ? 'bg-primary/10 font-medium text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {t(labelKey)}
            </Link>
          );
        })}
      </nav>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
