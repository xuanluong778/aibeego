'use client';

import { useCallback, useEffect, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AdStudioTabPanel } from '@/components/content-marketing/content-marketing-studio';
import { AdvancedPostStudio } from '@/components/content-marketing/advanced-post-studio';
import { PersonalPostStudio } from '@/components/content-marketing/personal-post-studio';
import { AdsPolicyCheckStudio } from '@/components/content-marketing/ads-policy-check-studio';
import { VideoTranscriptionStudio } from '@/components/content-marketing/video-transcription/video-transcription-studio';
import type { ContentCreateSectionParam } from '@/lib/content-auto-post-routes';
import type { ContentHistoryItem } from '@/types/content-marketing';

type StudioInnerTab = 'ad' | 'advanced' | 'personal' | 'opinion';

function toStudioInnerTab(
  section: ContentCreateSectionParam,
): StudioInnerTab | 'facebook-check' | 'video-transcript' {
  if (section === 'personal') return 'personal';
  if (section === 'advanced') return 'advanced';
  if (section === 'facebook-check' || section === 'ads-check') return 'facebook-check';
  if (section === 'video-transcript') return 'video-transcript';
  return 'ad';
}

export function ContentCreatePanel({
  historyEditItem,
  onHistoryEditApplied,
  onHistoryChange,
  initialTab = 'ad',
}: {
  historyEditItem?: ContentHistoryItem | null;
  onHistoryEditApplied?: () => void;
  onHistoryChange?: () => void;
  /** Canonical section from URL (`ads-check` already resolved to `facebook-check`). */
  initialTab?: ContentCreateSectionParam;
}) {
  const resolved = toStudioInnerTab(initialTab);
  const [innerTab, setInnerTab] = useState<StudioInnerTab>(
    resolved === 'facebook-check' || resolved === 'video-transcript' ? 'ad' : resolved,
  );
  const [personalMode, setPersonalMode] = useState<'topic' | 'opinion'>();
  const handlePersonalModeChange = useCallback((mode: 'topic' | 'opinion') => {
    setPersonalMode(mode);
    setInnerTab((current) =>
      current === 'personal' || current === 'opinion'
        ? mode === 'opinion'
          ? 'opinion'
          : 'personal'
        : current,
    );
  }, []);

  const handleTabChange = (value: string) => {
    const tab = value as StudioInnerTab;
    if (tab === 'personal' || tab === 'opinion') {
      setPersonalMode(tab === 'opinion' ? 'opinion' : 'topic');
    }
    setInnerTab(tab);
  };

  useEffect(() => {
    if (resolved === 'facebook-check' || resolved === 'video-transcript') return;
    setInnerTab(resolved);
  }, [resolved]);

  useEffect(() => {
    if (historyEditItem?.tab === 'advanced') setInnerTab('advanced');
    if (historyEditItem?.tab === 'ad') setInnerTab('ad');
    if (historyEditItem?.tab === 'personal') {
      setInnerTab((current) => (current === 'opinion' ? 'opinion' : 'personal'));
    }
  }, [historyEditItem?.id, historyEditItem?.tab]);

  const handleHistoryChange = useCallback(() => {
    onHistoryChange?.();
  }, [onHistoryChange]);

  if (resolved === 'facebook-check') {
    return (
      <div className="content-create-tab space-y-6">
        <AdsPolicyCheckStudio />
      </div>
    );
  }

  if (resolved === 'video-transcript') {
    return (
      <div className="content-create-tab space-y-6">
        <VideoTranscriptionStudio />
      </div>
    );
  }

  return (
    <div className="content-create-tab space-y-4 sm:space-y-6">
      <Tabs value={innerTab} onValueChange={handleTabChange} className="space-y-4 sm:space-y-6">
        {/* Mobile (< sm): Dropdown selector saves ~120px height above the fold */}
        <div className="sm:hidden">
          <Select value={innerTab} onValueChange={handleTabChange}>
            <SelectTrigger
              aria-label="Chọn chế độ tạo nội dung"
              className="h-11 w-full border-white/25 bg-white/15 font-semibold text-white"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ad">Quảng cáo bán hàng</SelectItem>
              <SelectItem value="advanced">Viết bài nâng cao</SelectItem>
              <SelectItem value="personal">Xây dựng thương hiệu</SelectItem>
              <SelectItem value="opinion">Góc nhìn &amp; Chính kiến</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Tablet & Desktop (sm+): full horizontal tab bar */}
        <TabsList className="hidden h-auto w-full max-w-4xl grid-cols-4 gap-1 bg-white/15 text-white sm:grid">
          <TabsTrigger
            value="ad"
            className="min-w-0 whitespace-normal data-[state=active]:bg-white data-[state=active]:text-black data-[state=inactive]:text-white/80"
          >
            Quảng cáo bán hàng
          </TabsTrigger>
          <TabsTrigger
            value="advanced"
            className="min-w-0 whitespace-normal data-[state=active]:bg-white data-[state=active]:text-black data-[state=inactive]:text-white/80"
          >
            Viết bài nâng cao
          </TabsTrigger>
          <TabsTrigger
            value="personal"
            className="min-w-0 whitespace-normal data-[state=active]:bg-white data-[state=active]:text-black data-[state=inactive]:text-white/80"
          >
            Xây dựng thương hiệu
          </TabsTrigger>
          <TabsTrigger
            value="opinion"
            className="min-w-0 whitespace-normal data-[state=active]:bg-white data-[state=active]:text-black data-[state=inactive]:text-white/80"
          >
            Góc nhìn &amp; Chính kiến
          </TabsTrigger>
        </TabsList>
        <TabsContent value="ad" className="mt-0 text-slate-900">
          <AdStudioTabPanel
            historyEditItem={historyEditItem?.tab === 'ad' ? historyEditItem : null}
            onHistoryEditApplied={onHistoryEditApplied}
            onHistoryChange={handleHistoryChange}
          />
        </TabsContent>
        <TabsContent value="advanced" className="mt-0 text-slate-900">
          <AdvancedPostStudio
            historyEditItem={historyEditItem?.tab === 'advanced' ? historyEditItem : null}
            onHistoryEditApplied={onHistoryEditApplied}
            onHistoryChange={handleHistoryChange}
          />
        </TabsContent>
        <TabsContent
          value={innerTab === 'opinion' ? 'opinion' : 'personal'}
          className="mt-0 text-slate-900"
        >
          <PersonalPostStudio
            creationMode={personalMode}
            onCreationModeChange={handlePersonalModeChange}
            historyEditItem={historyEditItem?.tab === 'personal' ? historyEditItem : null}
            onHistoryEditApplied={onHistoryEditApplied}
            onHistoryChange={handleHistoryChange}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
