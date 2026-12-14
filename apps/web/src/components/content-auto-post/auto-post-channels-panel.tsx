'use client';

import { AutoPostChannelsPanelReviewer } from '@/components/content-auto-post/auto-post-channels-panel-reviewer';

/** Unified Fanpage Connect UI for all users — matches App Review flow; OAuth mode (Business vs standard) is handled server-side. */
export function AutoPostChannelsPanel() {
  return <AutoPostChannelsPanelReviewer />;
}
