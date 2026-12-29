'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/shared/page-header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ContentCreatePanel } from '@/components/content-auto-post/content-create-panel';
import { ContentLibraryPanel } from '@/components/content-auto-post/content-library-panel';
import { AutoPostPublishPanel } from '@/components/content-auto-post/auto-post-publish-panel';
import { AutoPostSchedulePanel } from '@/components/content-auto-post/auto-post-schedule-panel';
import { AutoPostChannelsPanel } from '@/components/content-auto-post/auto-post-channels-panel';
import {
  getContentAutoPostMenuDescription,
  CONTENT_AUTO_POST_TABS,
  buildContentAutoPostHref,
  getContentAutoPostTabLabel,
  isContentAutoPostTab,
  legacyTabToContentAutoPostTab,
  resolveContentCreateSection,
  type ContentAutoPostTab,
} from '@/lib/content-auto-post-routes';
import { useFacebookReviewLocale } from '@/lib/facebook-review-locale';
import type { ContentHistoryItem } from '@/types/content-marketing';

/** Fallback spacer when bar not measured yet (single-row tab height). */
const CONTENT_TAB_BAR_FALLBACK_PX = 48;

export function ContentAutoPostShell() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fbLocale = useFacebookReviewLocale();
  const tabParam = searchParams.get('tab');
  const sectionParam = searchParams.get('section');
  const activeTab: ContentAutoPostTab = isContentAutoPostTab(tabParam)
    ? tabParam
    : (legacyTabToContentAutoPostTab(tabParam) ?? 'create');
  const { section: resolvedSection, invalid: sectionInvalid } =
    resolveContentCreateSection(sectionParam);

  const [historyEditItem, setHistoryEditItem] = useState<ContentHistoryItem | null>(null);
  const [libraryRefreshKey, setLibraryRefreshKey] = useState(0);
  const [scheduleRefreshKey, setScheduleRefreshKey] = useState(0);
  const tabBarRef = useRef<HTMLDivElement>(null);
  const [tabBarHeight, setTabBarHeight] = useState(CONTENT_TAB_BAR_FALLBACK_PX);

  const setTab = useCallback(
    (tab: ContentAutoPostTab) => {
      const extra: Record<string, string> = {};
      const from = searchParams.get('from');
      const facebook = searchParams.get('facebook');
      const message = searchParams.get('message');
      const section = searchParams.get('section');
      if (tab === 'create' && section) extra.section = section;
      if (tab === 'auto-post' && from) extra.from = from;
      if (tab === 'channels' && facebook) {
        extra.facebook = facebook;
        if (message) extra.message = message;
      }
      router.replace(buildContentAutoPostHref(tab, Object.keys(extra).length ? extra : undefined));
    },
    [router, searchParams],
  );

  useEffect(() => {
    if (!isContentAutoPostTab(tabParam) && !legacyTabToContentAutoPostTab(tabParam)) {
      router.replace(buildContentAutoPostHref('create'));
      return;
    }
    if (activeTab === 'create') {
      if (sectionInvalid) {
        router.replace(buildContentAutoPostHref('create', { section: 'ad' }));
        return;
      }
      if (sectionParam === 'ads-check') {
        router.replace(buildContentAutoPostHref('create', { section: 'facebook-check' }));
      }
    }
  }, [tabParam, activeTab, sectionParam, sectionInvalid, router]);

  useLayoutEffect(() => {
    const el = tabBarRef.current;
    if (!el) return;
    const measure = () => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h > 0) setTabBarHeight(h);
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const handleHistoryChange = useCallback(() => {
    setLibraryRefreshKey((k) => k + 1);
  }, []);

  const handleHistoryEditApplied = useCallback(() => {
    setHistoryEditItem(null);
  }, []);

  const handleEditFromLibrary = useCallback((item: ContentHistoryItem) => {
    setHistoryEditItem(item);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div
      className={activeTab === 'create' && resolvedSection === 'facebook-check' ? 'pb-0' : 'pb-10'}
    >
      <Tabs value={activeTab} onValueChange={(v) => setTab(v as ContentAutoPostTab)}>
        {/*
          fixed ngay dưới Topbar (h-14) theo viewport — không phụ thuộc sticky/main padding.
          lg:left-64 tránh đè sidebar.
          Mobile: horizontal scroll (no wrap) to avoid overlap / wrong spacer height.
        */}
        <div
          ref={tabBarRef}
          className="fixed inset-x-0 top-14 z-40 border-b border-white/10 bg-[#0A3D30] lg:left-64"
        >
          <TabsList className="flex h-auto w-full flex-nowrap justify-start gap-1 overflow-x-auto overscroll-x-contain rounded-none bg-transparent p-2 text-white [scrollbar-width:thin]">
            {CONTENT_AUTO_POST_TABS.map((t) => (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className="shrink-0 rounded-md px-2.5 text-xs sm:px-3 sm:text-sm data-[state=active]:bg-white data-[state=active]:text-black data-[state=inactive]:text-white/80"
              >
                {getContentAutoPostTabLabel(t.value, fbLocale)}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <div style={{ height: tabBarHeight }} aria-hidden />

        <div className="mt-4 space-y-6">
          {!(activeTab === 'create' && resolvedSection === 'facebook-check') && (
            <PageHeader
              title="Content Studio"
              description={getContentAutoPostMenuDescription(fbLocale)}
              titleClassName="text-2xl font-bold tracking-tight text-[#F97316] sm:text-3xl"
            />
          )}

          <TabsContent value="create" className="mt-0">
            <ContentCreatePanel
              initialTab={resolvedSection}
              historyEditItem={historyEditItem}
              onHistoryEditApplied={handleHistoryEditApplied}
              onHistoryChange={handleHistoryChange}
            />
          </TabsContent>

          <TabsContent value="library" className="mt-0">
            <ContentLibraryPanel
              refreshKey={libraryRefreshKey}
              onEditItem={handleEditFromLibrary}
              onNavigateTab={setTab}
            />
          </TabsContent>

          <TabsContent value="auto-post" className="mt-0">
            <AutoPostPublishPanel
              libraryRefreshKey={libraryRefreshKey}
              onScheduled={() => setScheduleRefreshKey((k) => k + 1)}
            />
          </TabsContent>

          <TabsContent value="schedule" className="mt-0" key={scheduleRefreshKey}>
            <AutoPostSchedulePanel />
          </TabsContent>

          <TabsContent value="channels" className="mt-0">
            <AutoPostChannelsPanel />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
