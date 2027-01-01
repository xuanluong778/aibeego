import { sidebarNavGroups, type NavGroup, type NavItem } from '@/config/navigation';
import { CONTENT_AUTO_POST_BASE } from '@/lib/content-auto-post-routes';

/** Canonicalize create-section for active match (`ads-check` -> `facebook-check`). */
export function normalizeContentSection(section: string | null | undefined): string {
  const value = (section || 'ad').trim();
  if (value === 'ads-check') return 'facebook-check';
  return value || 'ad';
}

export function isContentStudioPath(pathname: string): boolean {
  return (
    pathname === CONTENT_AUTO_POST_BASE ||
    pathname.startsWith(`${CONTENT_AUTO_POST_BASE}/`) ||
    pathname === '/ai' ||
    pathname.startsWith('/ai/') ||
    pathname === '/auto-post' ||
    pathname.startsWith('/auto-post/')
  );
}

/** Matches a child nav item against current pathname + query string. */
export function isNavItemActive(
  item: NavItem,
  pathname: string,
  currentPathWithQuery: string,
): boolean {
  if (!item.href) return false;

  try {
    const want = new URL(item.href, 'http://local');
    const have = new URL(currentPathWithQuery, 'http://local');

    if (item.href.startsWith(`${CONTENT_AUTO_POST_BASE}?`)) {
      if (have.pathname !== CONTENT_AUTO_POST_BASE) return false;
      const wantTab = want.searchParams.get('tab');
      const haveTab = have.searchParams.get('tab') || 'create';
      if (wantTab !== haveTab) return false;
      const wantSection = want.searchParams.get('section');
      if (wantSection) {
        return (
          normalizeContentSection(have.searchParams.get('section')) ===
          normalizeContentSection(wantSection)
        );
      }
      return true;
    }

    if (want.pathname === '/automation' && want.searchParams.has('tab')) {
      if (have.pathname !== '/automation') return false;
      const wantTab = want.searchParams.get('tab');
      const haveTab = have.searchParams.get('tab') || 'campaigns';
      if (wantTab === 'flows') {
        return (
          haveTab === 'flows' ||
          haveTab === 'templates' ||
          haveTab === 'logs' ||
          haveTab === 'channels'
        );
      }
      return wantTab === haveTab;
    }

    if (want.pathname === '/automation' && !want.search) {
      if (have.pathname !== '/automation') return false;
      const haveTab = have.searchParams.get('tab') || 'campaigns';
      return (
        haveTab === 'flows' ||
        haveTab === 'templates' ||
        haveTab === 'logs' ||
        haveTab === 'channels'
      );
    }

    if (want.search) {
      if (have.pathname !== want.pathname) return false;
      if (want.pathname === '/settings' && want.searchParams.get('tab') === 'account') {
        const haveTab = have.searchParams.get('tab');
        // Hub (/settings without tab) is not the Account child
        return haveTab === 'account' || haveTab === 'general';
      }
      for (const [key, value] of want.searchParams.entries()) {
        if (key === 'tab' && want.pathname === '/settings') {
          const haveTab = have.searchParams.get('tab');
          if (value === 'knowledge') {
            return haveTab === 'knowledge' || haveTab === 'knowledge-base' || haveTab === 'kb';
          }
          if (value === 'connections') {
            return (
              haveTab === 'connections' ||
              haveTab === 'connect' ||
              haveTab === 'zalo' ||
              haveTab === 'zalo-oa'
            );
          }
          if (value === 'websites') {
            return (
              haveTab === 'websites' ||
              haveTab === 'website' ||
              haveTab === 'publishing' ||
              haveTab === 'wordpress' ||
              haveTab === 'seo-settings'
            );
          }
          if (value === 'api') {
            return haveTab === 'api' || haveTab === 'integrations';
          }
          if (value === 'system') {
            return haveTab === 'system' || haveTab === 'general';
          }
        }
        if (have.searchParams.get(key) !== value) return false;
      }
      return true;
    }
  } catch {
    return currentPathWithQuery === item.href;
  }

  return (
    pathname === item.href ||
    pathname.startsWith(`${item.href}/`) ||
    (item.href === CONTENT_AUTO_POST_BASE &&
      (pathname === '/ai' ||
        pathname.startsWith('/ai/') ||
        pathname === '/auto-post' ||
        pathname.startsWith('/auto-post/')))
  );
}

/** Matches a sidebar nav group against current pathname + query string. */
export function isNavGroupActive(
  group: NavGroup,
  pathname: string,
  currentPathWithQuery: string,
): boolean {
  if (group.items?.some((item) => isNavItemActive(item, pathname, currentPathWithQuery))) {
    return true;
  }
  if (!group.href) return false;

  if (group.href === '/settings') {
    return (
      pathname === '/settings' ||
      pathname.startsWith('/settings/') ||
      pathname === '/knowledge-base' ||
      pathname.startsWith('/knowledge-base/')
    );
  }
  if (group.href === '/content-marketing' || group.href === CONTENT_AUTO_POST_BASE) {
    if (pathname === '/content-marketing' || pathname.startsWith('/content-marketing/')) {
      return true;
    }
    if (pathname === '/teleprompter' || pathname.startsWith('/teleprompter/')) return true;
    if (pathname === '/content-seo' || pathname.startsWith('/content-seo/')) return true;
    return isContentStudioPath(pathname);
  }
  if (group.href === '/hrm') {
    return (
      pathname === '/hrm' ||
      pathname.startsWith('/hrm/') ||
      pathname === '/employees' ||
      pathname.startsWith('/employees/') ||
      pathname.startsWith('/work-management')
    );
  }
  if (group.href === '/messaging') {
    return (
      pathname === '/messaging' ||
      pathname.startsWith('/messaging/') ||
      pathname.startsWith('/automation') ||
      pathname.startsWith('/chatbot-cskh') ||
      pathname.startsWith('/email-marketing') ||
      pathname.startsWith('/zalo-marketing') ||
      pathname.startsWith('/messages')
    );
  }
  if (group.href === '/advertising') {
    return (
      pathname === '/advertising' ||
      pathname.startsWith('/advertising/') ||
      pathname.startsWith('/ads') ||
      pathname.startsWith('/attribution')
    );
  }
  if (group.href === '/finance-billing') {
    return (
      pathname === '/finance-billing' ||
      pathname.startsWith('/finance-billing/') ||
      pathname.startsWith('/finance') ||
      pathname.startsWith('/business-goals') ||
      pathname.startsWith('/affiliate') ||
      pathname.startsWith('/credits')
    );
  }
  if (group.href === '/crm') {
    return (
      pathname === '/crm' ||
      pathname.startsWith('/crm/') ||
      pathname.startsWith('/customers') ||
      pathname.startsWith('/leads') ||
      pathname.startsWith('/funnel')
    );
  }
  if (group.href === '/sales') {
    return pathname === '/sales' || pathname.startsWith('/sales/');
  }

  return pathname === group.href || pathname.startsWith(`${group.href}/`);
}

const GROUP_SHORT_TITLE_KEY: Record<string, string> = {
  'nav.crmCustomers': 'moduleHub.short.crmCustomers',
  'nav.landingPages': 'moduleHub.short.landingPages',
  'nav.contentMarketing': 'moduleHub.short.contentMarketing',
  'nav.adsGroup': 'moduleHub.short.adsGroup',
  'nav.messagesChatbot': 'moduleHub.short.messagesChatbot',
  'nav.hrm': 'moduleHub.short.hrm',
  'nav.sales': 'moduleHub.short.sales',
  'nav.financeBilling': 'moduleHub.short.financeBilling',
  'nav.settings': 'moduleHub.short.settings',
};

export interface ModuleContextResolution {
  group: NavGroup;
  hubHref: string;
  shortTitleKey: string;
  /** Sibling pills/dropdown items curated so sub-nav never duplicates existing in-page tabs. */
  items: NavItem[];
  activeHref: string | null;
  activeLabelKey: string | null;
  /** True when page already has its own comprehensive tab bar (e.g. /settings?tab=...). */
  hubBackOnly: boolean;
}

const WORK_MANAGEMENT_SUB_PATHS = [
  '/work-management/my',
  '/work-management/dashboard',
  '/work-management/calendar',
];

const CONTENT_SIDE_PATHS = ['/teleprompter', '/content-seo'];

/**
 * Resolves the contextual hub back-link + sibling shortcuts for sub-pages.
 * Returns null on exact hub screens, single-screen routes, LP builder, or full-height inbox.
 */
export function resolveModuleContext({
  pathname,
  searchParamsString,
  isPlatformAdmin,
  workOnly,
}: {
  pathname: string;
  searchParamsString: string;
  isPlatformAdmin: boolean;
  workOnly?: boolean;
}): ModuleContextResolution | null {
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';
  if (cleanPath.includes('/landing-pages/builder/')) return null;
  if (cleanPath === '/messages' || cleanPath.startsWith('/messages/')) return null;

  const currentPathWithQuery = `${cleanPath}${searchParamsString ? `?${searchParamsString}` : ''}`;
  const groups = sidebarNavGroups.map((g) =>
    g.items ? { ...g, items: g.items.filter((i) => !i.adminOnly || isPlatformAdmin) } : g,
  );

  const matched = groups.find(
    (g) => Boolean(g.items?.length) && isNavGroupActive(g, cleanPath, currentPathWithQuery),
  );
  if (!matched || !matched.items?.length) return null;

  const hubHref = matched.href || matched.items[0]!.href;

  if (matched.href === '/settings') {
    const tabParam = new URLSearchParams(searchParamsString).get('tab');
    const isHubScreen = !tabParam && !workOnly && cleanPath === '/settings';
    if (isHubScreen) return null;
    if (workOnly) return null;
    return {
      group: matched,
      hubHref,
      shortTitleKey: GROUP_SHORT_TITLE_KEY[matched.title] ?? matched.title,
      items: [],
      activeHref: null,
      activeLabelKey: null,
      hubBackOnly: true,
    };
  }

  if (cleanPath === hubHref) return null;

  let items = matched.items.filter((item) => item.href !== hubHref);

  // Content Studio already displays its 5 tabs in a fixed top bar; surface only sibling tools outside /content.
  if (matched.href === '/content-marketing') {
    if (isContentStudioPath(cleanPath)) {
      items = matched.items.filter((item) => CONTENT_SIDE_PATHS.includes(item.href));
    } else {
      items = matched.items.filter(
        (item) =>
          item.href === `${CONTENT_AUTO_POST_BASE}?tab=create&section=ad` ||
          item.href === `${CONTENT_AUTO_POST_BASE}?tab=create&section=personal` ||
          item.href === `${CONTENT_AUTO_POST_BASE}?tab=library` ||
          item.href === `${CONTENT_AUTO_POST_BASE}?tab=auto-post` ||
          CONTENT_SIDE_PATHS.includes(item.href),
      );
    }
  }

  // Work Management has its own WorkManagementSubNav tabs; collapse the 4 work tabs into 1 representative pill.
  if (matched.href === '/hrm') {
    items = matched.items.filter((item) => !WORK_MANAGEMENT_SUB_PATHS.includes(item.href));
  }

  const activeItems = items.filter((item) =>
    isNavItemActive(item, cleanPath, currentPathWithQuery),
  );
  let activeItem = activeItems.sort((a, b) => b.href.length - a.href.length)[0] ?? null;

  if (!activeItem && matched.href === '/hrm') {
    if (cleanPath.startsWith('/work-management')) {
      activeItem = items.find((i) => i.href === '/work-management') ?? null;
    } else if (cleanPath === '/employees' || cleanPath.startsWith('/employees/')) {
      activeItem = items.find((i) => i.href === '/hrm/employees') ?? null;
    }
  }

  return {
    group: matched,
    hubHref,
    shortTitleKey: GROUP_SHORT_TITLE_KEY[matched.title] ?? matched.title,
    items,
    activeHref: activeItem?.href ?? null,
    activeLabelKey: activeItem?.title ?? null,
    hubBackOnly: false,
  };
}
