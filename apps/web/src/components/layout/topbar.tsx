'use client';

import { usePathname, useRouter } from 'next/navigation';
import {
  Menu,
  ChevronRight,
  LogOut,
  User,
  Handshake,
  Shield,
  Languages,
  Sparkles,
} from 'lucide-react';
import { getPageTitleKey } from '@/config/navigation';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useCurrentUser, useLogout } from '@/hooks/use-auth';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/utils';
import { MessagesHeaderIcon } from './messages-header-icon';
import { WorkNotificationsHeaderIcon } from './work-notifications-header-icon';
import { HeaderCreditChip } from './header-credit-chip';
import { HeaderSubscriptionChips } from './header-subscription-chips';
import { HeaderEditingDock } from './header-editing-dock';

/** Keep header dropdowns/popovers above all builder toolbars, inspector panels, and canvas overlays. */
export const HEADER_POPUP_Z_CLASS = 'z-[11000]';

interface TopbarProps {
  onMenuClick: () => void;
  menuOpen?: boolean;
  menuButtonRef?: React.Ref<HTMLButtonElement>;
}

export function Topbar({ onMenuClick, menuOpen, menuButtonRef }: TopbarProps) {
  const t = useT();
  const pathname = usePathname();
  const router = useRouter();
  const { data: user } = useCurrentUser();
  const logout = useLogout();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const lpBuilderActive = Boolean(pathname && pathname.includes('/landing-pages/builder/'));
  const hideAssistantFab = Boolean(pathname && pathname.startsWith('/teleprompter'));

  const initials = user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header
      className={cn(
        'sticky top-0 z-[48] flex h-14 min-w-0 items-center gap-1 overflow-x-clip border-b border-white/10 bg-[#0A3D30] px-1.5 text-white sm:gap-2.5 sm:px-4',
        lpBuilderActive && 'z-[65]',
      )}
    >
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 shrink-0 text-white hover:bg-white/10 hover:text-white sm:h-10 sm:w-10 md:hidden"
        onClick={onMenuClick}
        aria-label="Mở menu chính"
        aria-haspopup="dialog"
        aria-expanded={menuOpen}
        ref={menuButtonRef}
      >
        <Menu className="h-5 w-5" />
      </Button>

      <div className="hidden min-w-0 items-center gap-1.5 text-sm text-white/70 md:flex md:flex-1 lg:max-w-[210px] lg:flex-none xl:max-w-[260px]">
        <span className="hidden shrink-0 lg:inline">{t('common.brandName')}</span>
        <ChevronRight className="hidden h-4 w-4 shrink-0 lg:inline" />
        <span className="truncate font-medium text-[hsl(var(--heading))]">
          {t(getPageTitleKey(pathname))}
        </span>
      </div>

      {/* Đẩy cụm Dock + Icon sang phải gọn gàng khi ẩn tiêu đề tab trên mobile */}
      <div className="flex-1 md:hidden" aria-hidden />

      {/* Thanh các tính năng đang chỉnh sửa (tối đa 10 icon, hover xem trước & đóng nhanh) */}
      <div className="flex shrink-0 items-center justify-end lg:min-w-0 lg:flex-1 lg:justify-center">
        <HeaderEditingDock />
      </div>

      {/* Thông báo tin nhắn & công việc (realtime Socket) — góc phải header, trước avatar */}
      <div className="flex min-w-0 shrink-0 items-center gap-1 sm:gap-1.5">
        {hideAssistantFab && (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('mkspa:assistant-toggle'))}
            title="Mở Trợ lý AI"
            aria-label="Mở Trợ lý AI"
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-sky-300/40 bg-sky-500/20 px-1.5 text-[11px] font-semibold text-sky-100 transition-colors hover:bg-sky-500/30 sm:h-8 sm:px-2 sm:text-xs"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">AI</span>
          </button>
        )}
        <HeaderCreditChip />
        <div className="hidden min-w-0 items-center gap-2 xl:flex">
          <HeaderSubscriptionChips />
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <MessagesHeaderIcon tone="dark" className="h-8 w-8 sm:h-10 sm:w-10" />
          <WorkNotificationsHeaderIcon tone="dark" className="h-8 w-8 sm:h-10 sm:w-10" />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              data-testid="header-account-trigger"
              className="relative h-8 w-8 shrink-0 rounded-full p-0 text-white hover:bg-white/10 hover:text-white sm:h-10 sm:w-10"
            >
              <Avatar className="h-7 w-7 sm:h-9 sm:w-9">
                <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                  {initials ?? 'U'}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            sideOffset={8}
            data-testid="header-account-dropdown"
            className={`${HEADER_POPUP_Z_CLASS} w-56`}
          >
            <div className="px-2 py-1.5">
              <p className="text-sm font-medium">{user?.name}</p>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push('/affiliate')}>
              <Handshake className="mr-2 h-4 w-4" />
              {t('nav.affiliate')}
            </DropdownMenuItem>
            {isSuperAdmin && (
              <DropdownMenuItem onClick={() => router.push('/admin')}>
                <Shield className="mr-2 h-4 w-4" />
                {t('nav.admin')}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => router.push('/settings?tab=language')}>
              <Languages className="mr-2 h-4 w-4" />
              {t('settings.tabs.language')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push('/settings')}>
              <User className="mr-2 h-4 w-4" />
              {t('nav.settings')}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                logout.mutate(undefined, { onSuccess: () => router.push('/login') });
              }}
            >
              <LogOut className="mr-2 h-4 w-4" />
              {t('auth.logout')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
