'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/content-seo-api';
import { useWorkspaceDock, useWorkspaceDockTracker } from '@/providers/workspace-dock-provider';
import { clampPreviewText } from '@/lib/workspace-draft-dock';
import { AutoUpdatePanel } from './auto-update-panel';
import { BulkWriterPanel } from './bulk-writer-panel';
import { ContentEditor } from './content-editor';
import { WritingSkillsPanel } from './writing-skills-panel';
import { computeSeoScoreClient, normalizeSiteHostClient, slugifyViClient } from './seo-score-local';
import {
  AllProjectsModal,
  InternalLinkModal,
  MediaModal,
  PublishModal,
  SeoScoreModal,
} from './step-modals';
import type {
  ConnectedSiteItem,
  ContentAiBootstrap,
  ContentAiProjectItem,
  KnowledgeConfigState,
  PublishingCategory,
  WritingSkillSummary,
} from './types';

type MainTab = 'single' | 'bulk' | 'auto_update' | 'skills';
type WordCountMode = '1000' | '1500' | '2000' | 'auto' | 'custom';

const CONTENT_AI_DRAFT_STORAGE_KEY = 'siteauto_content_ai_workspace_v1';

type PersistedWorkspaceDraft = {
  projectId: string | null;
  activeJobId: string | null;
  isWriting: boolean;
  mainTab: MainTab;
  primaryKeyword: string;
  targetWebsite: string;
  title: string;
  slug: string;
  slugTouched: boolean;
  secondaryKeywords: string;
  metaDescription: string;
  tags: string;
  wordCountMode: WordCountMode;
  targetWordCount: number;
  wpCategoryId: string;
  wpCategoryName: string;
  competitorUrl: string;
  outlineContent: string;
  llmProvider: string;
  featuredImageUrl: string;
  content: string;
  writingSkillId: string;
  dirty: boolean;
  savedAt: number;
};

function readPersistedDraft(): PersistedWorkspaceDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONTENT_AI_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedWorkspaceDraft>;
    return parsed && typeof parsed === 'object' ? (parsed as PersistedWorkspaceDraft) : null;
  } catch {
    return null;
  }
}

function writePersistedDraft(draft: PersistedWorkspaceDraft): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONTENT_AI_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    /* ignore storage quota errors */
  }
}

function clearPersistedDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CONTENT_AI_DRAFT_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

function syncProjectUrl(nextProjectId: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (nextProjectId) {
      url.searchParams.set('p', nextProjectId);
      url.searchParams.delete('projectId');
    } else {
      url.searchParams.delete('p');
      url.searchParams.delete('projectId');
    }
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  } catch {
    /* ignore */
  }
}

function resolveWordCountMode(modeRaw?: string | null, wcRaw?: number | null): WordCountMode {
  const valid: readonly WordCountMode[] = ['1000', '1500', '2000', 'auto', 'custom'];
  if (modeRaw && (valid as readonly string[]).includes(modeRaw)) {
    return modeRaw as WordCountMode;
  }
  const wc = Number(wcRaw || 1000);
  if (wc === 1000 || wc === 1500 || wc === 2000) {
    return String(wc) as WordCountMode;
  }
  return 'custom';
}

function serializeFormSnapshot(input: {
  primaryKeyword: string;
  targetWebsite: string;
  title: string;
  slug: string;
  secondaryKeywords: string;
  metaDescription: string;
  tags: string;
  wordCountMode: WordCountMode;
  targetWordCount: number;
  wpCategoryId: string;
  wpCategoryName: string;
  competitorUrl: string;
  outlineContent: string;
  llmProvider: string;
  featuredImageUrl: string;
  content: string;
  writingSkillId: string;
}): string {
  return JSON.stringify(input);
}

const SINGLE_STEPS = [
  { id: 'brief', num: 1, label: 'Brief' },
  { id: 'outline', num: 2, label: 'Outline' },
  { id: 'content', num: 3, label: 'Viết bài' },
  { id: 'links', num: 4, label: 'Internal Link' },
  { id: 'media', num: 5, label: 'Ảnh' },
  { id: 'publish', num: 6, label: 'Publish' },
] as const;

export function ContentAiWorkspace() {
  const dock = useWorkspaceDock();
  const [sessionEdited, setSessionEdited] = useState(false);
  const [mainTab, setMainTab] = useState<MainTab>('single');
  const [activeStep, setActiveStep] = useState<string>('brief');
  const [bootstrap, setBootstrap] = useState<ContentAiBootstrap | null>(null);
  const [projects, setProjects] = useState<ContentAiProjectItem[]>([]);
  const [connectedSites, setConnectedSites] = useState<ConnectedSiteItem[]>([]);
  const [siteFilterNorm, setSiteFilterNorm] = useState<string | null>(null);
  const [projectPage, setProjectPage] = useState(1);
  const layoutGridRef = useRef<HTMLDivElement>(null);
  const leftRailSlotRef = useRef<HTMLDivElement>(null);
  const centerTabsSlotRef = useRef<HTMLDivElement>(null);
  const centerTabsNavRef = useRef<HTMLElement>(null);
  const rightRailSlotRef = useRef<HTMLDivElement>(null);
  const [railPos, setRailPos] = useState<{
    left: number;
    leftWidth: number;
    centerLeft: number;
    centerWidth: number;
    tabsHeight: number;
    rightLeft: number;
    rightWidth: number;
  } | null>(null);

  // Single Writer Form State
  const [projectId, setProjectId] = useState<string | null>(null);
  const [primaryKeyword, setPrimaryKeyword] = useState('');
  const [targetWebsite, setTargetWebsite] = useState('');
  const [customWebsiteMode, setCustomWebsiteMode] = useState(false);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [secondaryKeywords, setSecondaryKeywords] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [tags, setTags] = useState('');
  const [wordCountMode, setWordCountMode] = useState<WordCountMode>('1000');
  const [targetWordCount, setTargetWordCount] = useState(1000);
  const [wpCategoryId, setWpCategoryId] = useState('');
  const [wpCategoryName, setWpCategoryName] = useState('');
  const [competitorUrl, setCompetitorUrl] = useState('');
  const [replaceFrom, setReplaceFrom] = useState('');
  const [replaceTo, setReplaceTo] = useState('');
  const [outlineContent, setOutlineContent] = useState('');
  const [llmProvider, setLlmProvider] = useState('auto');
  const [featuredImageUrl, setFeaturedImageUrl] = useState('');
  const [content, setContent] = useState('');
  const [writingSkills, setWritingSkills] = useState<WritingSkillSummary[]>([]);
  const [defaultWritingSkillId, setDefaultWritingSkillId] = useState<string | null>(null);
  const [writingSkillId, setWritingSkillId] = useState<string>('none');
  const [bulkWritingSkillId, setBulkWritingSkillId] = useState<string>('none');
  const skillInitRef = useRef(false);
  const hydratedRef = useRef(false);
  const hydratedSkillRef = useRef(false);
  const lastSyncedSigRef = useRef<string>(
    serializeFormSnapshot({
      primaryKeyword: '',
      targetWebsite: '',
      title: '',
      slug: '',
      secondaryKeywords: '',
      metaDescription: '',
      tags: '',
      wordCountMode: '1000',
      targetWordCount: 1000,
      wpCategoryId: '',
      wpCategoryName: '',
      competitorUrl: '',
      outlineContent: '',
      llmProvider: 'auto',
      featuredImageUrl: '',
      content: '',
      writingSkillId: 'none',
    }),
  );
  const [bulkKnowledgeConfig, setBulkKnowledgeConfig] = useState<KnowledgeConfigState>({
    knowledgeMode: 'seo_kb',
    seoKbId: '',
    ragKbId: '',
    topicalMapId: '',
    topicalNodeId: '',
  });

  // Status & UI flags
  const [checkingDup, setCheckingDup] = useState(false);
  const [dupStatus, setDupStatus] = useState<{
    checked: boolean;
    found: boolean;
    message: string;
    matches?: Array<{
      id: string;
      title: string;
      primaryKeyword: string;
      url?: string | null;
      source: 'website' | 'project';
      sourceLabel: string;
      matchType: 'exact' | 'shared_intent' | 'related_intent';
      matchLabel: string;
      similarity: number;
      reason: string;
      status?: string;
    }>;
  } | null>(null);
  const [suggestingField, setSuggestingField] = useState<string | null>(null);
  const [outlineLoading, setOutlineLoading] = useState(false);
  const [catLoading, setCatLoading] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [autosaveLabel, setAutosaveLabel] = useState('Đã lưu nháp');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err' | 'info'; text: string } | null>(null);

  // Writing Job State
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [isWriting, setIsWriting] = useState(false);
  const [writeProgress, setWriteProgress] = useState(0);
  const [writeMessage, setWriteMessage] = useState('');

  // Bulk Writer State
  const [bulkSelectedIds, setBulkSelectedIds] = useState<string[]>([]);
  const [bulkBrandName, setBulkBrandName] = useState('');
  const [bulkJobId, setBulkJobId] = useState<string | null>(null);
  const [bulkWriting, setBulkWriting] = useState(false);
  const [bulkProgress, setBulkProgress] = useState(0);
  const [bulkMessage, setBulkMessage] = useState('');
  const [bulkRefreshSignal, setBulkRefreshSignal] = useState(0);

  // Modals
  const [linksModalOpen, setLinksModalOpen] = useState(false);
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [seoModalOpen, setSeoModalOpen] = useState(false);
  const [allProjectsModalOpen, setAllProjectsModalOpen] = useState(false);
  const [studioModalOpen, setStudioModalOpen] = useState(false);
  const [mobileLeftRailOpen, setMobileLeftRailOpen] = useState(false);

  const briefRef = useRef<HTMLDivElement>(null);
  const outlineRef = useRef<HTMLDivElement>(null);
  const editorWrapRef = useRef<HTMLDivElement>(null);

  const loadData = useCallback(async () => {
    try {
      const [boot, projRes] = await Promise.all([
        api<ContentAiBootstrap>('/content-ai/bootstrap'),
        api<{ items: ContentAiProjectItem[] }>('/content-ai/projects?limit=60'),
      ]);
      const nextSites = boot.connectedSites || [];
      setBootstrap(boot);
      setConnectedSites(nextSites);
      setProjects(projRes.items || []);
      const firstSite = nextSites[0];
      if (firstSite) {
        const defaultSiteUrl = firstSite.siteUrl;
        setTargetWebsite((prev) => (prev.trim() ? prev : defaultSiteUrl));
      }
      const nextSkills = Array.isArray(boot.writingSkills) ? boot.writingSkills : [];
      const nextDefaultId = boot.defaultWritingSkillId || null;
      setWritingSkills(nextSkills);
      setDefaultWritingSkillId(nextDefaultId);
      if (!skillInitRef.current) {
        skillInitRef.current = true;
        if (nextDefaultId && !hydratedSkillRef.current) {
          setWritingSkillId(nextDefaultId);
          setBulkWritingSkillId(nextDefaultId);
        }
      }
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không tải được dữ liệu Content AI',
      });
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Auto-sync connected WordPress sites when returning from Cài đặt → Xuất bản or across browser tabs.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onSync = () => {
      void loadData();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void loadData();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'siteauto_publishing_sites_sync') void loadData();
    };
    window.addEventListener('focus', onSync);
    window.addEventListener('pageshow', onSync);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('storage', onStorage);
    window.addEventListener('siteauto:publishing-sites-updated', onSync);
    let ch: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel('siteauto_publishing_sites');
      ch.onmessage = onSync;
    }
    return () => {
      window.removeEventListener('focus', onSync);
      window.removeEventListener('pageshow', onSync);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('siteauto:publishing-sites-updated', onSync);
      ch?.close();
    };
  }, [loadData]);

  // Slug luôn lấy theo Từ khóa chính nếu người dùng chưa tự sửa tay
  useEffect(() => {
    if (slugTouched) return;
    const base = primaryKeyword.trim();
    setSlug(base ? slugifyViClient(base) : '');
  }, [primaryKeyword, slugTouched]);

  const activeWritingSkills = useMemo(
    () => writingSkills.filter((s) => s.isActive),
    [writingSkills],
  );
  const selectedWritingSkill = useMemo(
    () => activeWritingSkills.find((s) => s.id === writingSkillId) || null,
    [activeWritingSkills, writingSkillId],
  );

  // Live SEO Score computation
  const seo = useMemo(
    () =>
      computeSeoScoreClient({
        primaryKeyword,
        title,
        slug,
        metaDescription,
        content,
        targetWordCount,
      }),
    [primaryKeyword, title, slug, metaDescription, content, targetWordCount],
  );

  // Categories resolved from connected site matching targetWebsite
  const availableCategories = useMemo<PublishingCategory[]>(() => {
    const norm = normalizeSiteHostClient(targetWebsite);
    const matched = connectedSites.find((s) => s.siteUrlNorm === norm) || connectedSites[0];
    return matched?.categoriesJson || [];
  }, [connectedSites, targetWebsite]);

  // Filtered projects for Right Rail
  const filteredProjects = useMemo(() => {
    if (!siteFilterNorm) return projects;
    return projects.filter((p) => p.targetWebsiteNorm === siteFilterNorm);
  }, [projects, siteFilterNorm]);

  const PAGE_SIZE = 5;
  const totalPages = Math.max(1, Math.ceil(filteredProjects.length / PAGE_SIZE));
  const pagedProjects = filteredProjects.slice(
    (projectPage - 1) * PAGE_SIZE,
    projectPage * PAGE_SIZE,
  );

  // Job Polling
  useEffect(() => {
    if (!activeJobId || !isWriting) return;
    let stopped = false;
    const timer = setInterval(async () => {
      if (stopped) return;
      try {
        const job = await api<{
          id: string;
          state: string;
          progress: number;
          message: string;
          error?: string;
          resultPayload?: {
            projectId: string;
            title: string;
            slug: string;
            metaDescription?: string;
            outlineContent?: string;
            content: string;
          };
        }>(`/content-ai/jobs/${activeJobId}`);
        if (stopped) return;
        setWriteProgress(job.progress ?? 0);
        setWriteMessage(job.message || '');

        if (job.state === 'completed' && job.resultPayload) {
          setIsWriting(false);
          setActiveJobId(null);
          const r = job.resultPayload;
          if (r.projectId) {
            setProjectId(r.projectId);
            syncProjectUrl(r.projectId);
          }
          const nextTitle = r.title || title;
          const nextSlug = r.slug || slug;
          const nextMeta = r.metaDescription ?? metaDescription;
          const nextOutline = r.outlineContent ?? outlineContent;
          const nextContent = r.content || content;
          if (r.title) setTitle(r.title);
          if (r.slug) {
            setSlug(r.slug);
            setSlugTouched(true);
          }
          if (r.metaDescription) setMetaDescription(r.metaDescription);
          if (r.outlineContent) setOutlineContent(r.outlineContent);
          if (r.content) setContent(r.content);
          lastSyncedSigRef.current = serializeFormSnapshot({
            primaryKeyword,
            targetWebsite,
            title: nextTitle,
            slug: nextSlug,
            secondaryKeywords,
            metaDescription: nextMeta,
            tags,
            wordCountMode,
            targetWordCount,
            wpCategoryId,
            wpCategoryName,
            competitorUrl,
            outlineContent: nextOutline,
            llmProvider,
            featuredImageUrl,
            content: nextContent,
            writingSkillId,
          });
          setAutosaveLabel('Đã lưu bài AI');
          setNotice({ type: 'ok', text: job.message || 'AI đã viết xong bài SEO!' });
          void loadData();
        } else if (job.state === 'failed' || job.state === 'cancelled') {
          setIsWriting(false);
          setActiveJobId(null);
          setNotice({
            type: job.state === 'cancelled' ? 'info' : 'err',
            text: job.error || job.message || 'Tác vụ viết bài đã dừng.',
          });
        }
      } catch {
        /* keep polling */
      }
    }, 1500);

    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [activeJobId, isWriting, loadData]);

  function resetForm() {
    const defaultSiteUrl = connectedSites[0]?.siteUrl || '';
    setProjectId(null);
    setActiveJobId(null);
    setIsWriting(false);
    setPrimaryKeyword('');
    setTargetWebsite(defaultSiteUrl);
    setTitle('');
    setSlug('');
    setSlugTouched(false);
    setSecondaryKeywords('');
    setMetaDescription('');
    setTags('');
    setWordCountMode('1000');
    setTargetWordCount(1000);
    setWpCategoryId('');
    setWpCategoryName('');
    setCompetitorUrl('');
    setReplaceFrom('');
    setReplaceTo('');
    setOutlineContent('');
    setFeaturedImageUrl('');
    setContent('');
    const nextSkill = defaultWritingSkillId || 'none';
    setWritingSkillId(nextSkill);
    hydratedSkillRef.current = false;
    setDupStatus(null);
    setNotice(null);
    setAutosaveLabel('Đã làm mới form');
    lastSyncedSigRef.current = serializeFormSnapshot({
      primaryKeyword: '',
      targetWebsite: defaultSiteUrl,
      title: '',
      slug: '',
      secondaryKeywords: '',
      metaDescription: '',
      tags: '',
      wordCountMode: '1000',
      targetWordCount: 1000,
      wpCategoryId: '',
      wpCategoryName: '',
      competitorUrl: '',
      outlineContent: '',
      llmProvider,
      featuredImageUrl: '',
      content: '',
      writingSkillId: nextSkill,
    });
    syncProjectUrl(null);
    clearPersistedDraft();
    setSessionEdited(false);
    dock?.dismissSession('content-marketing');
  }

  const applyFormFields = useCallback(
    (fields: {
      projectId: string | null;
      primaryKeyword: string;
      targetWebsite: string;
      title: string;
      slug: string;
      slugTouched: boolean;
      secondaryKeywords: string;
      metaDescription: string;
      tags: string;
      wordCountMode: WordCountMode;
      targetWordCount: number;
      wpCategoryId: string;
      wpCategoryName: string;
      competitorUrl: string;
      outlineContent: string;
      llmProvider: string;
      featuredImageUrl: string;
      content: string;
      writingSkillId: string;
    }) => {
      setProjectId(fields.projectId);
      setPrimaryKeyword(fields.primaryKeyword);
      setTargetWebsite(fields.targetWebsite);
      setTitle(fields.title);
      setSlug(fields.slug);
      setSlugTouched(fields.slugTouched);
      setSecondaryKeywords(fields.secondaryKeywords);
      setMetaDescription(fields.metaDescription);
      setTags(fields.tags);
      setWordCountMode(fields.wordCountMode);
      setTargetWordCount(fields.targetWordCount);
      setWpCategoryId(fields.wpCategoryId);
      setWpCategoryName(fields.wpCategoryName);
      setCompetitorUrl(fields.competitorUrl);
      setOutlineContent(fields.outlineContent);
      setLlmProvider(fields.llmProvider);
      setFeaturedImageUrl(fields.featuredImageUrl);
      setContent(fields.content);
      setWritingSkillId(fields.writingSkillId);
      if (fields.writingSkillId && fields.writingSkillId !== 'none') {
        hydratedSkillRef.current = true;
      }
    },
    [],
  );

  const loadProjectIntoForm = useCallback(
    async (
      id: string,
      opts?: { preserveDirtyCached?: PersistedWorkspaceDraft | null; silent?: boolean },
    ) => {
      try {
        const p = await api<ContentAiProjectItem>(`/content-ai/projects/${id}`);
        const dbFields = {
          projectId: p.id,
          primaryKeyword: p.primaryKeyword || '',
          targetWebsite: p.targetWebsite || '',
          title: p.title || '',
          slug: p.slug || '',
          slugTouched: Boolean(p.slug),
          secondaryKeywords: p.secondaryKeywords || '',
          metaDescription: p.metaDescription || '',
          tags: p.tags || '',
          wordCountMode: resolveWordCountMode(p.wordCountMode, p.targetWordCount),
          targetWordCount: p.targetWordCount || 1000,
          wpCategoryId: p.wpCategoryId || '',
          wpCategoryName: p.wpCategoryName || '',
          competitorUrl: p.competitorUrl || '',
          outlineContent: p.outlineContent || '',
          llmProvider: p.llmProvider || 'auto',
          featuredImageUrl: p.featuredImageUrl || '',
          content: p.content || '',
          writingSkillId: p.payloadJson?.writingSkillId || 'none',
        };
        const dbSig = serializeFormSnapshot({
          primaryKeyword: dbFields.primaryKeyword,
          targetWebsite: dbFields.targetWebsite,
          title: dbFields.title,
          slug: dbFields.slug,
          secondaryKeywords: dbFields.secondaryKeywords,
          metaDescription: dbFields.metaDescription,
          tags: dbFields.tags,
          wordCountMode: dbFields.wordCountMode,
          targetWordCount: dbFields.targetWordCount,
          wpCategoryId: dbFields.wpCategoryId,
          wpCategoryName: dbFields.wpCategoryName,
          competitorUrl: dbFields.competitorUrl,
          outlineContent: dbFields.outlineContent,
          llmProvider: dbFields.llmProvider,
          featuredImageUrl: dbFields.featuredImageUrl,
          content: dbFields.content,
          writingSkillId: dbFields.writingSkillId,
        });
        lastSyncedSigRef.current = dbSig;

        const cached = opts?.preserveDirtyCached;
        if (cached && cached.dirty && cached.projectId === p.id) {
          applyFormFields({
            projectId: p.id,
            primaryKeyword: cached.primaryKeyword ?? dbFields.primaryKeyword,
            targetWebsite: cached.targetWebsite ?? dbFields.targetWebsite,
            title: cached.title ?? dbFields.title,
            slug: cached.slug ?? dbFields.slug,
            slugTouched: Boolean(cached.slugTouched ?? dbFields.slugTouched),
            secondaryKeywords: cached.secondaryKeywords ?? dbFields.secondaryKeywords,
            metaDescription: cached.metaDescription ?? dbFields.metaDescription,
            tags: cached.tags ?? dbFields.tags,
            wordCountMode: cached.wordCountMode || dbFields.wordCountMode,
            targetWordCount: Number(cached.targetWordCount) || dbFields.targetWordCount,
            wpCategoryId: cached.wpCategoryId ?? dbFields.wpCategoryId,
            wpCategoryName: cached.wpCategoryName ?? dbFields.wpCategoryName,
            competitorUrl: cached.competitorUrl ?? dbFields.competitorUrl,
            outlineContent: cached.outlineContent ?? dbFields.outlineContent,
            llmProvider: cached.llmProvider ?? dbFields.llmProvider,
            featuredImageUrl: cached.featuredImageUrl ?? dbFields.featuredImageUrl,
            content: cached.content ?? dbFields.content,
            writingSkillId: cached.writingSkillId ?? dbFields.writingSkillId,
          });
          setAutosaveLabel('Đã khôi phục bản nháp chưa lưu');
        } else {
          applyFormFields(dbFields);
          setAutosaveLabel('Đã tải dự án');
        }
        syncProjectUrl(p.id);
        if (!opts?.silent) {
          setMainTab('single');
          setNotice({ type: 'info', text: `Đang chỉnh sửa: ${p.title || p.primaryKeyword}` });
        }
      } catch (err) {
        if (opts?.silent) {
          syncProjectUrl(null);
          clearPersistedDraft();
          return;
        }
        setNotice({
          type: 'err',
          text: err instanceof Error ? err.message : 'Không tải được dự án',
        });
      }
    },
    [applyFormFields],
  );

  async function handleDuplicateCheck() {
    if (!primaryKeyword.trim()) {
      setDupStatus({
        checked: true,
        found: false,
        message: 'Hãy nhập từ khóa chính trước để kiểm tra trùng.',
        matches: [],
      });
      return;
    }
    setCheckingDup(true);
    try {
      const res = await api<{
        found: boolean;
        message: string;
        matches?: Array<{
          id: string;
          title: string;
          primaryKeyword: string;
          url?: string | null;
          source: 'website' | 'project';
          sourceLabel: string;
          matchType: 'exact' | 'shared_intent' | 'related_intent';
          matchLabel: string;
          similarity: number;
          reason: string;
          status?: string;
        }>;
      }>('/content-ai/duplicate-check', {
        method: 'POST',
        body: JSON.stringify({
          primaryKeyword: primaryKeyword.trim(),
          targetWebsite: targetWebsite.trim() || undefined,
          excludeProjectId: projectId || undefined,
        }),
      });
      setDupStatus({
        checked: true,
        found: res.found,
        message: res.message,
        matches: Array.isArray(res.matches) ? res.matches : [],
      });
    } catch (err) {
      setDupStatus({
        checked: true,
        found: false,
        message:
          err instanceof Error
            ? `Không thể kiểm tra trùng: ${err.message}`
            : 'Không thể kiểm tra trùng lúc này.',
        matches: [],
      });
    } finally {
      setCheckingDup(false);
    }
  }

  async function handleSuggestField(field: string) {
    if (!primaryKeyword.trim()) {
      setNotice({ type: 'err', text: 'Hãy nhập Từ khóa chính trước để kích hoạt gợi ý AI.' });
      return;
    }
    setSuggestingField(field);
    setNotice(null);
    try {
      const res = await api<{ value: string; slug?: string }>('/content-ai/suggest', {
        method: 'POST',
        body: JSON.stringify({
          field,
          primaryKeyword: primaryKeyword.trim(),
          title: title.trim() || undefined,
          secondaryKeywords: secondaryKeywords.trim() || undefined,
          targetWebsite: targetWebsite.trim() || undefined,
          targetWordCount,
          llmProvider,
          knowledgeMode: 'seo_kb',
          writingSkillId,
        }),
      });
      if (field === 'title') {
        setTitle(res.value);
      } else if (field === 'secondary_keywords') {
        setSecondaryKeywords(res.value);
      } else if (field === 'meta_description') {
        setMetaDescription(res.value);
      } else if (field === 'tags') {
        setTags(res.value);
      } else if (field === 'outline_content') {
        setOutlineContent(res.value);
      }
      setNotice({ type: 'ok', text: `AI đã gợi ý xong ${field}.` });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Lỗi gợi ý AI',
      });
    } finally {
      setSuggestingField(null);
    }
  }

  async function handleOutlineReference() {
    if (!competitorUrl.trim()) {
      setNotice({ type: 'err', text: 'Vui lòng nhập Link đối thủ để lấy outline tham khảo.' });
      return;
    }
    setOutlineLoading(true);
    setNotice(null);
    try {
      const res = await api<{ outline: string; message: string }>('/content-ai/outline-reference', {
        method: 'POST',
        body: JSON.stringify({
          url: competitorUrl.trim(),
          primaryKeyword: primaryKeyword.trim() || undefined,
        }),
      });
      setOutlineContent(res.outline);
      setNotice({ type: 'ok', text: res.message });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không lấy được outline đối thủ',
      });
    } finally {
      setOutlineLoading(false);
    }
  }

  function handleReplaceAllOutline() {
    if (!replaceFrom) return;
    setOutlineContent((prev) => prev.split(replaceFrom).join(replaceTo));
    setNotice({ type: 'info', text: `Đã thay "${replaceFrom}" thành "${replaceTo}".` });
  }

  async function handleLoadWpCategories() {
    const norm = targetWebsite
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0];
    const site = connectedSites.find((s) => s.siteUrlNorm === norm) || connectedSites[0];
    if (!site) {
      setNotice({
        type: 'err',
        text: 'Chưa có website kết nối. Bấm "Thêm site đăng bài" ở cột phải để kết nối WordPress.',
      });
      return;
    }
    setCatLoading(true);
    try {
      const res = await api<{ ok: boolean; message: string }>(
        `/seo-settings/publishing-sites/${site.id}/verify`,
        { method: 'POST' },
      );
      await loadData();
      setNotice({ type: res.ok ? 'ok' : 'err', text: res.message });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không tải được danh mục',
      });
    } finally {
      setCatLoading(false);
    }
  }

  const saveProjectSnapshot = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!primaryKeyword.trim()) {
        if (!opts?.silent) {
          setNotice({ type: 'err', text: 'Vui lòng nhập Từ khóa chính trước khi lưu nháp.' });
        }
        return null;
      }
      if (!opts?.silent) setSavingDraft(true);
      setAutosaveLabel(opts?.silent ? 'Đang tự lưu...' : 'Đang lưu...');
      try {
        const snapshotInput = {
          primaryKeyword: primaryKeyword.trim(),
          targetWebsite: targetWebsite.trim(),
          title: title.trim() || primaryKeyword.trim(),
          slug: slug.trim(),
          secondaryKeywords: secondaryKeywords.trim(),
          metaDescription: metaDescription.trim(),
          tags: tags.trim(),
          wordCountMode,
          targetWordCount,
          wpCategoryId,
          wpCategoryName,
          competitorUrl: competitorUrl.trim(),
          outlineContent,
          llmProvider,
          featuredImageUrl: featuredImageUrl.trim(),
          content,
          writingSkillId,
        };
        const saved = await api<ContentAiProjectItem>('/content-ai/projects', {
          method: 'POST',
          body: JSON.stringify({
            id: projectId || undefined,
            title: snapshotInput.title,
            slug: snapshotInput.slug || undefined,
            primaryKeyword: snapshotInput.primaryKeyword,
            secondaryKeywords: snapshotInput.secondaryKeywords || undefined,
            metaDescription: snapshotInput.metaDescription || undefined,
            tags: snapshotInput.tags || undefined,
            targetWebsite: snapshotInput.targetWebsite || undefined,
            competitorUrl: snapshotInput.competitorUrl || undefined,
            outlineContent: snapshotInput.outlineContent || undefined,
            content: snapshotInput.content,
            targetWordCount: snapshotInput.targetWordCount,
            wordCountMode: snapshotInput.wordCountMode,
            llmProvider: snapshotInput.llmProvider,
            wpCategoryId: snapshotInput.wpCategoryId || undefined,
            wpCategoryName: snapshotInput.wpCategoryName || undefined,
            featuredImageUrl: snapshotInput.featuredImageUrl || undefined,
            knowledgeMode: 'seo_kb',
            writingSkillId: snapshotInput.writingSkillId,
          }),
        });
        setProjectId(saved.id);
        syncProjectUrl(saved.id);
        lastSyncedSigRef.current = serializeFormSnapshot({
          primaryKeyword,
          targetWebsite,
          title,
          slug,
          secondaryKeywords,
          metaDescription,
          tags,
          wordCountMode,
          targetWordCount,
          wpCategoryId,
          wpCategoryName,
          competitorUrl,
          outlineContent,
          llmProvider,
          featuredImageUrl,
          content,
          writingSkillId,
        });
        const hhmm = new Date().toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
        });
        setAutosaveLabel(`Đã lưu lúc ${hhmm}`);
        if (!opts?.silent) {
          setNotice({ type: 'ok', text: 'Đã lưu nháp dự án vào PostgreSQL.' });
        }
        await loadData();
        return saved;
      } catch (err) {
        setAutosaveLabel('Lỗi lưu');
        if (!opts?.silent) {
          setNotice({
            type: 'err',
            text: err instanceof Error ? err.message : 'Không thể lưu nháp',
          });
        }
        return null;
      } finally {
        if (!opts?.silent) setSavingDraft(false);
      }
    },
    [
      competitorUrl,
      content,
      featuredImageUrl,
      llmProvider,
      loadData,
      metaDescription,
      outlineContent,
      primaryKeyword,
      projectId,
      secondaryKeywords,
      slug,
      tags,
      targetWebsite,
      targetWordCount,
      title,
      wordCountMode,
      wpCategoryId,
      wpCategoryName,
      writingSkillId,
    ],
  );

  async function handleSaveDraft() {
    const saved = await saveProjectSnapshot({ silent: false });
    if (saved) {
      setSessionEdited(false);
      dock?.dismissSession('content-marketing');
    }
  }

  // Hydrate workspace state across F5 reload (URL ?p=... + localStorage + running AI job).
  useEffect(() => {
    if (hydratedRef.current || typeof window === 'undefined') return;
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const urlProjectId = params.get('p') || params.get('projectId');
    const urlTab = params.get('tab') as MainTab | null;
    const cached = readPersistedDraft();

    const validTabs: readonly MainTab[] = ['single', 'bulk', 'auto_update', 'skills'];
    if (urlTab && validTabs.includes(urlTab)) {
      setMainTab(urlTab);
    } else if (cached?.mainTab && validTabs.includes(cached.mainTab)) {
      setMainTab(cached.mainTab);
    }

    const resumeId = urlProjectId || cached?.projectId || null;
    if (cached && (!resumeId || cached.projectId === resumeId)) {
      applyFormFields({
        projectId: resumeId,
        primaryKeyword: cached.primaryKeyword || '',
        targetWebsite: cached.targetWebsite || '',
        title: cached.title || '',
        slug: cached.slug || '',
        slugTouched: Boolean(cached.slugTouched),
        secondaryKeywords: cached.secondaryKeywords || '',
        metaDescription: cached.metaDescription || '',
        tags: cached.tags || '',
        wordCountMode: resolveWordCountMode(cached.wordCountMode, cached.targetWordCount),
        targetWordCount: Number(cached.targetWordCount) || 1000,
        wpCategoryId: cached.wpCategoryId || '',
        wpCategoryName: cached.wpCategoryName || '',
        competitorUrl: cached.competitorUrl || '',
        outlineContent: cached.outlineContent || '',
        llmProvider: cached.llmProvider || 'auto',
        featuredImageUrl: cached.featuredImageUrl || '',
        content: cached.content || '',
        writingSkillId: cached.writingSkillId || 'none',
      });
      if (!cached.dirty) {
        lastSyncedSigRef.current = serializeFormSnapshot({
          primaryKeyword: cached.primaryKeyword || '',
          targetWebsite: cached.targetWebsite || '',
          title: cached.title || '',
          slug: cached.slug || '',
          secondaryKeywords: cached.secondaryKeywords || '',
          metaDescription: cached.metaDescription || '',
          tags: cached.tags || '',
          wordCountMode: resolveWordCountMode(cached.wordCountMode, cached.targetWordCount),
          targetWordCount: Number(cached.targetWordCount) || 1000,
          wpCategoryId: cached.wpCategoryId || '',
          wpCategoryName: cached.wpCategoryName || '',
          competitorUrl: cached.competitorUrl || '',
          outlineContent: cached.outlineContent || '',
          llmProvider: cached.llmProvider || 'auto',
          featuredImageUrl: cached.featuredImageUrl || '',
          content: cached.content || '',
          writingSkillId: cached.writingSkillId || 'none',
        });
      }
      if (cached.activeJobId && cached.isWriting) {
        setActiveJobId(cached.activeJobId);
        setIsWriting(true);
        setWriteMessage('Đang tiếp tục theo dõi tiến trình AI viết bài...');
      }
    }

    hydratedRef.current = true;

    void (async () => {
      if (cached?.activeJobId && cached.isWriting) {
        try {
          const job = await api<{
            id: string;
            state: string;
            progress: number;
            message: string;
            resultPayload?: { projectId?: string };
          }>(`/content-ai/jobs/${cached.activeJobId}`);
          if (cancelled) return;
          if (job.state === 'queued' || job.state === 'running') {
            setWriteProgress(job.progress ?? 15);
            setWriteMessage(job.message || 'AI đang viết bài SEO...');
          } else {
            setIsWriting(false);
            setActiveJobId(null);
            if (job.state === 'completed' && job.resultPayload?.projectId) {
              await loadProjectIntoForm(job.resultPayload.projectId, { silent: true });
              return;
            }
          }
        } catch {
          if (!cancelled) {
            setIsWriting(false);
            setActiveJobId(null);
          }
        }
      }
      if (resumeId && !cancelled) {
        await loadProjectIntoForm(resumeId, {
          preserveDirtyCached: cached?.dirty && cached.projectId === resumeId ? cached : null,
          silent: true,
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [applyFormFields, loadProjectIntoForm]);

  // Persist current workspace snapshot to localStorage + debounced PostgreSQL autosave.
  useEffect(() => {
    if (!hydratedRef.current) return;
    const sig = serializeFormSnapshot({
      primaryKeyword,
      targetWebsite,
      title,
      slug,
      secondaryKeywords,
      metaDescription,
      tags,
      wordCountMode,
      targetWordCount,
      wpCategoryId,
      wpCategoryName,
      competitorUrl,
      outlineContent,
      llmProvider,
      featuredImageUrl,
      content,
      writingSkillId,
    });
    const dirty = sig !== lastSyncedSigRef.current;
    if (dirty || isWriting) {
      setSessionEdited(true);
    }

    writePersistedDraft({
      projectId,
      activeJobId,
      isWriting,
      mainTab,
      primaryKeyword,
      targetWebsite,
      title,
      slug,
      slugTouched,
      secondaryKeywords,
      metaDescription,
      tags,
      wordCountMode,
      targetWordCount,
      wpCategoryId,
      wpCategoryName,
      competitorUrl,
      outlineContent,
      llmProvider,
      featuredImageUrl,
      content,
      writingSkillId,
      dirty,
      savedAt: Date.now(),
    });

    const canAutoSaveToDb =
      dirty &&
      !isWriting &&
      !savingDraft &&
      Boolean(primaryKeyword.trim()) &&
      (Boolean(projectId) || content.trim().length > 20 || outlineContent.trim().length > 20);

    if (!canAutoSaveToDb) return;

    setAutosaveLabel('Chưa lưu...');
    const timer = setTimeout(() => {
      void saveProjectSnapshot({ silent: true });
    }, 1500);
    return () => clearTimeout(timer);
  }, [
    activeJobId,
    competitorUrl,
    content,
    featuredImageUrl,
    isWriting,
    llmProvider,
    mainTab,
    metaDescription,
    outlineContent,
    primaryKeyword,
    projectId,
    saveProjectSnapshot,
    savingDraft,
    secondaryKeywords,
    slug,
    slugTouched,
    tags,
    targetWebsite,
    targetWordCount,
    title,
    wordCountMode,
    wpCategoryId,
    wpCategoryName,
    writingSkillId,
  ]);

  async function handleCreateContent() {
    if (!primaryKeyword.trim()) {
      setNotice({ type: 'err', text: 'Từ khóa chính (bắt buộc) chưa được nhập.' });
      briefRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    setIsWriting(true);
    setSessionEdited(true);
    setWriteProgress(5);
    setWriteMessage('Đang gửi yêu cầu AI viết bài...');
    setNotice(null);
    requestAnimationFrame(() => {
      editorWrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    try {
      const res = await api<{ jobId: string; projectId: string }>('/content-ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          projectId: projectId || undefined,
          primaryKeyword: primaryKeyword.trim(),
          title: title.trim() || undefined,
          slug: slug.trim() || undefined,
          secondaryKeywords: secondaryKeywords.trim() || undefined,
          metaDescription: metaDescription.trim() || undefined,
          tags: tags.trim() || undefined,
          targetWebsite: targetWebsite.trim() || undefined,
          outlineContent: outlineContent.trim() || undefined,
          targetWordCount,
          wordCountMode,
          llmProvider,
          wpCategoryId: wpCategoryId || undefined,
          wpCategoryName: wpCategoryName || undefined,
          featuredImageUrl: featuredImageUrl.trim() || undefined,
          knowledgeMode: 'seo_kb',
          writingSkillId,
        }),
      });
      setActiveJobId(res.jobId);
      setProjectId(res.projectId);
      syncProjectUrl(res.projectId);
      editorWrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      setIsWriting(false);
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể khởi chạy AI viết bài',
      });
    }
  }

  async function handleDeleteProject(id: string) {
    try {
      await api(`/content-ai/projects/${id}`, { method: 'DELETE' });
      if (projectId === id) {
        resetForm();
      }
      await loadData();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể xóa dự án',
      });
    }
  }

  async function handleDeleteSite(siteId: string) {
    try {
      await api(`/seo-settings/publishing-sites/${siteId}`, { method: 'DELETE' });
      await loadData();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể xóa website',
      });
    }
  }

  function handleStepClick(stepId: string) {
    setActiveStep(stepId);
    if (stepId === 'brief')
      briefRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (stepId === 'outline')
      outlineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (stepId === 'content')
      editorWrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (stepId === 'links') setLinksModalOpen(true);
    if (stepId === 'media') setMediaModalOpen(true);
    if (stepId === 'publish') setPublishModalOpen(true);
  }

  async function handleStartBulkWrite(idsToWrite: string[]) {
    if (!idsToWrite || idsToWrite.length === 0) {
      setNotice({
        type: 'err',
        text: 'Hãy tích chọn ít nhất 1 từ khóa trong bảng để bắt đầu viết.',
      });
      return;
    }
    setBulkWriting(true);
    setBulkProgress(2);
    setBulkMessage(`Chuẩn bị viết ${idsToWrite.length} bài...`);
    setNotice(null);
    try {
      const res = await api<{ jobId: string; total: number }>('/content-ai/bulk/write', {
        method: 'POST',
        body: JSON.stringify({
          projectIds: idsToWrite,
          targetWebsite: targetWebsite.trim() || undefined,
          brandName: bulkBrandName.trim() || undefined,
          llmProvider,
          knowledgeMode: bulkKnowledgeConfig.knowledgeMode,
          seoKbId: bulkKnowledgeConfig.seoKbId || undefined,
          ragKbId: bulkKnowledgeConfig.ragKbId || undefined,
          writingSkillId: bulkWritingSkillId,
        }),
      });
      setBulkJobId(res.jobId);
      setBulkRefreshSignal((s) => s + 1);
    } catch (err) {
      setBulkWriting(false);
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể bắt đầu viết hàng loạt',
      });
    }
  }

  async function handleStopBulkWrite() {
    if (bulkJobId) {
      await api(`/content-ai/jobs/${bulkJobId}/cancel`, { method: 'POST' }).catch(() => {});
    }
    setBulkWriting(false);
  }

  useEffect(() => {
    if (!bulkJobId || !bulkWriting) return;
    let stopped = false;
    const timer = setInterval(async () => {
      if (stopped) return;
      try {
        const job = await api<{ state: string; progress: number; message: string; error?: string }>(
          `/content-ai/jobs/${bulkJobId}`,
        );
        if (stopped) return;
        setBulkProgress(job.progress ?? 0);
        setBulkMessage(job.message || '');
        setBulkRefreshSignal((s) => s + 1);
        if (['completed', 'failed', 'cancelled'].includes(job.state)) {
          setBulkWriting(false);
          setBulkJobId(null);
          setNotice({
            type: job.state === 'completed' ? 'ok' : job.state === 'cancelled' ? 'info' : 'err',
            text: job.error || job.message || 'Đã kết thúc tác vụ viết hàng loạt.',
          });
          void loadData();
        }
      } catch {
        // ignore transient poll error
      }
    }, 1800);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [bulkJobId, bulkWriting, loadData]);

  useEffect(() => {
    function syncRailPositions() {
      if (typeof window === 'undefined' || window.innerWidth < 1280) {
        setRailPos(null);
        return;
      }
      const leftRect = leftRailSlotRef.current?.getBoundingClientRect();
      const centerRect = centerTabsSlotRef.current?.getBoundingClientRect();
      const centerNavRect = centerTabsNavRef.current?.getBoundingClientRect();
      const rightRect = rightRailSlotRef.current?.getBoundingClientRect();
      if (
        !leftRect ||
        !centerRect ||
        !rightRect ||
        leftRect.width <= 0 ||
        centerRect.width <= 0 ||
        rightRect.width <= 0
      )
        return;
      setRailPos({
        left: Math.round(leftRect.left),
        leftWidth: Math.round(leftRect.width),
        centerLeft: Math.round(centerRect.left),
        centerWidth: Math.round(centerRect.width),
        tabsHeight: Math.ceil(centerNavRect?.height || 56),
        rightLeft: Math.round(rightRect.left),
        rightWidth: Math.round(rightRect.width),
      });
    }

    syncRailPositions();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncRailPositions) : null;
    if (ro) {
      if (layoutGridRef.current) ro.observe(layoutGridRef.current);
      if (leftRailSlotRef.current) ro.observe(leftRailSlotRef.current);
      if (centerTabsSlotRef.current) ro.observe(centerTabsSlotRef.current);
      if (centerTabsNavRef.current) ro.observe(centerTabsNavRef.current);
      if (rightRailSlotRef.current) ro.observe(rightRailSlotRef.current);
      const appSidebar = document.querySelector('.wg-dashboard-sidebar');
      if (appSidebar) ro.observe(appSidebar);
    }
    window.addEventListener('resize', syncRailPositions);
    window.addEventListener('transitionend', syncRailPositions);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncRailPositions);
      window.removeEventListener('transitionend', syncRailPositions);
    };
  }, []);

  const seoPlainSummary = useMemo(
    () =>
      clampPreviewText(
        content.replace(/<[^>]+>/g, ' ') || outlineContent || metaDescription || secondaryKeywords,
        220,
      ),
    [content, outlineContent, metaDescription, secondaryKeywords],
  );
  const seoDockFields = useMemo(
    () => [
      { label: 'Từ khóa', value: primaryKeyword.trim() || 'Chưa nhập' },
      { label: 'Website', value: targetWebsite.trim() || 'Chưa chọn' },
    ],
    [primaryKeyword, targetWebsite],
  );
  useWorkspaceDockTracker({
    tabKey: 'content-marketing',
    subLabel: 'Content SEO AI',
    resumeHref: projectId ? `/content-seo?p=${encodeURIComponent(projectId)}` : '/content-seo',
    previewTitle: title.trim() || primaryKeyword.trim() || 'Bài viết Content SEO',
    previewSummary: seoPlainSummary,
    previewFields: seoDockFields,
    progressLabel: isWriting
      ? 'AI đang viết bài…'
      : autosaveLabel.includes('Đã lưu')
        ? autosaveLabel
        : 'Đang viết nháp',
    dirty: Boolean(
      sessionEdited &&
      (isWriting ||
        primaryKeyword.trim() ||
        title.trim() ||
        outlineContent.trim() ||
        content.trim()),
    ),
    enabled: hydratedRef.current,
    suppressAutoClear: true,
  });

  return (
    <div className="text-slate-100">
      <div
        ref={layoutGridRef}
        className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[218px_minmax(0,1fr)_268px]"
      >
        {/* LEFT RAIL — 6 Steps Workflow */}
        <div ref={leftRailSlotRef} className="min-w-0 xl:w-[218px]">
          <aside
            aria-label="Menu Content AI"
            data-ca-rail="left"
            style={
              railPos ? { left: `${railPos.left}px`, width: `${railPos.leftWidth}px` } : undefined
            }
            className="rounded-2xl border border-white/10 bg-[#0d1526]/95 p-3 sm:p-3.5 xl:fixed xl:top-[calc(var(--app-fixed-top-offset,3.5rem)+1.25rem)] xl:z-20 xl:max-h-[calc(100dvh-var(--app-fixed-top-offset,3.5rem)-2.25rem)] xl:overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                CONTENT AI {mainTab === 'bulk' ? '' : `· Bước ${activeStep}`}
              </div>
              <button
                type="button"
                aria-expanded={mobileLeftRailOpen}
                onClick={() => setMobileLeftRailOpen((v) => !v)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 text-xs font-semibold text-slate-200 xl:hidden"
              >
                <span>{mobileLeftRailOpen ? 'Thu gọn ▴' : 'Quy trình & Tạo ▾'}</span>
              </button>
            </div>

            <div className={!mobileLeftRailOpen ? 'hidden xl:block' : 'block'}>
              {mainTab === 'bulk' ? (
                <nav className="mt-3 flex flex-col gap-1" aria-label="Quy trình viết hàng loạt">
                  <button
                    type="button"
                    onClick={() =>
                      document
                        .getElementById('bulkImportSection')
                        ?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="flex items-center gap-2.5 rounded-xl border border-emerald-500/45 bg-emerald-500/15 px-3 py-2 text-left text-xs font-semibold text-emerald-300"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#00e676] text-[11px] font-extrabold text-slate-950">
                      1
                    </span>
                    <span>Import</span>
                  </button>
                  <div className="my-0.5 text-center text-[10px] leading-none text-slate-600">
                    ⌄
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      document
                        .getElementById('bulkPanelSetup')
                        ?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="flex items-center gap-2.5 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2 text-left text-xs font-semibold text-slate-300 hover:border-white/20 hover:text-white"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[11px] font-extrabold text-slate-300">
                      2
                    </span>
                    <span>Cài đặt</span>
                  </button>
                  <div className="my-0.5 text-center text-[10px] leading-none text-slate-600">
                    ⌄
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleStartBulkWrite(bulkSelectedIds)}
                    className="flex items-center gap-2.5 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2 text-left text-xs font-semibold text-slate-300 hover:border-white/20 hover:text-white"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[11px] font-extrabold text-slate-300">
                      3
                    </span>
                    <span>Bắt đầu viết</span>
                  </button>

                  <div className="my-1.5 space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-2.5">
                    <button
                      type="button"
                      onClick={() => void handleStartBulkWrite(bulkSelectedIds)}
                      disabled={bulkWriting}
                      className="w-full rounded-xl bg-[#00e676] py-2 text-xs font-extrabold text-slate-950 hover:brightness-110 disabled:opacity-50"
                    >
                      {bulkWriting ? `Đang viết (${bulkProgress}%)...` : 'Bắt đầu viết'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleStopBulkWrite()}
                      disabled={!bulkWriting}
                      className="w-full rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-bold text-slate-300 hover:bg-white/10 disabled:opacity-45"
                    >
                      Dừng viết
                    </button>
                  </div>

                  <div className="my-0.5 text-center text-[10px] leading-none text-slate-600">
                    ⌄
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      document
                        .getElementById('caBulkStatusWrap')
                        ?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="flex items-center gap-2.5 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2 text-left text-xs font-semibold text-slate-300 hover:border-white/20 hover:text-white"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[11px] font-extrabold text-slate-300">
                      4
                    </span>
                    <span>Review</span>
                  </button>
                </nav>
              ) : (
                <nav className="mt-3 flex flex-col gap-1">
                  {SINGLE_STEPS.map((st, idx) => {
                    const isAct = activeStep === st.id;
                    return (
                      <div key={st.id} className="flex flex-col items-stretch">
                        <button
                          type="button"
                          onClick={() => handleStepClick(st.id)}
                          className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                            isAct
                              ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                              : 'border-white/5 bg-white/[0.03] text-slate-300 hover:border-white/20 hover:text-white'
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                              isAct ? 'bg-[#00e676] text-slate-950' : 'bg-white/10 text-slate-300'
                            }`}
                          >
                            {st.num}
                          </span>
                          <span className="truncate">{st.label}</span>
                        </button>
                        {idx < SINGLE_STEPS.length - 1 && (
                          <div className="my-0.5 text-center text-[10px] leading-none text-slate-600">
                            ⌄
                          </div>
                        )}
                      </div>
                    );
                  })}
                </nav>
              )}

              <button
                type="button"
                onClick={() => setStudioModalOpen(true)}
                className="mt-3 flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-left transition hover:border-emerald-500/40"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs text-[#00e676]">
                  ✦
                </span>
                <span className="min-w-0">
                  <strong className="block truncate text-xs text-white">Content AI Studio</strong>
                  <span className="block text-[10px] text-slate-400">
                    Gói: {bootstrap?.user?.plan || 'FREE'}
                  </span>
                </span>
              </button>

              <div className="mt-3 space-y-2">
                {mainTab !== 'bulk' && (
                  <button
                    type="button"
                    onClick={() => void handleCreateContent()}
                    disabled={isWriting}
                    className="w-full rounded-xl bg-[#00e676] py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/15 transition hover:brightness-110 disabled:opacity-50"
                  >
                    {isWriting ? `Đang viết (${writeProgress}%)...` : 'Tạo content'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetForm}
                  className="w-full rounded-xl border border-emerald-500/35 bg-emerald-950/60 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-900/60"
                >
                  Làm mới form
                </button>
              </div>
            </div>
          </aside>
        </div>

        {/* CENTER MAIN COLUMN */}
        <div className="min-w-0 space-y-4">
          {/* Sub-tabs bar: Viết bài SEO | Viết hàng loạt | Auto Update (fixed on desktop) */}
          <div
            ref={centerTabsSlotRef}
            data-ca-tabs-slot="1"
            style={railPos ? { height: `${railPos.tabsHeight}px` } : undefined}
          >
            <div
              data-ca-tabs-bar="1"
              style={
                railPos
                  ? { left: `${railPos.centerLeft}px`, width: `${railPos.centerWidth}px` }
                  : undefined
              }
              className={
                railPos
                  ? 'xl:fixed xl:top-[var(--app-fixed-top-offset,3.5rem)] xl:z-20 xl:bg-[#070d19]/95 xl:pt-5 xl:pb-2 xl:backdrop-blur-md'
                  : 'sticky top-[var(--app-fixed-top-offset,3.5rem)] z-20 bg-[#070d19]/95 pt-1 pb-2 backdrop-blur-md'
              }
            >
              <nav
                ref={centerTabsNavRef}
                aria-label="Chế độ viết bài"
                className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-[#0b1322] p-1.5 shadow-lg shadow-black/25 sm:grid-cols-4"
              >
                {(
                  [
                    ['single', 'Viết bài SEO'],
                    ['bulk', 'Viết hàng loạt'],
                    ['auto_update', 'Auto Update'],
                    ['skills', 'Skill viết bài'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setMainTab(id);
                      void loadData();
                    }}
                    className={`rounded-xl py-2.5 text-xs font-bold transition sm:text-sm ${
                      mainTab === id
                        ? 'bg-[#00e676] text-slate-950 shadow'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {label}
                    {id === 'skills' && activeWritingSkills.length > 0 && (
                      <span
                        className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                          mainTab === id
                            ? 'bg-slate-950/15 text-slate-950'
                            : 'bg-emerald-500/20 text-[#00e676]'
                        }`}
                      >
                        {activeWritingSkills.length}
                      </span>
                    )}
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {notice && (
            <div
              className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
                notice.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300'
                  : notice.type === 'err'
                    ? 'border-rose-500/40 bg-rose-500/12 text-rose-300'
                    : 'border-sky-500/40 bg-sky-500/12 text-sky-200'
              }`}
            >
              {notice.text}
            </div>
          )}

          {mainTab === 'single' && (
            <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0d1526]/95 p-5">
              {/* STEP 1: BRIEF */}
              <div ref={briefRef} className="space-y-3.5">
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <div className="mb-1.5 flex min-h-[30px] items-center justify-between gap-2">
                      <label
                        htmlFor="primaryKeyword"
                        className="text-xs font-semibold text-slate-300"
                      >
                        Từ khóa chính (bắt buộc)
                      </label>
                      <button
                        type="button"
                        disabled={checkingDup}
                        onClick={() => void handleDuplicateCheck()}
                        className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-50"
                      >
                        {checkingDup ? 'Đang kiểm tra...' : '🔍 Kiểm tra trùng'}
                      </button>
                    </div>
                    <input
                      id="primaryKeyword"
                      value={primaryKeyword}
                      onChange={(e) => setPrimaryKeyword(e.target.value)}
                      placeholder="Ví dụ: Đào tạo seo"
                      className="h-[42px] w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                    />
                    <p className="mt-1 text-[11px] text-slate-400">
                      Hãy nhập từ khóa chính trước để kích hoạt toàn bộ gợi ý AI.
                    </p>
                  </div>

                  {(() => {
                    const matchedSite = connectedSites.find(
                      (s) => s.siteUrlNorm === normalizeSiteHostClient(targetWebsite),
                    );
                    const showCustomInput =
                      connectedSites.length === 0 ||
                      customWebsiteMode ||
                      (Boolean(targetWebsite.trim()) && !matchedSite);
                    return (
                      <div>
                        <div className="mb-1.5 flex min-h-[30px] items-center justify-between gap-2">
                          <label
                            htmlFor="targetWebsite"
                            className="text-xs font-semibold text-slate-300"
                          >
                            Target website{' '}
                            <span className="font-normal text-slate-400">
                              (đồng bộ Cài đặt · {connectedSites.length} site)
                            </span>
                          </label>
                          <div className="flex items-center gap-2">
                            {connectedSites.length > 0 && showCustomInput && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomWebsiteMode(false);
                                  if (!matchedSite && connectedSites[0]) {
                                    setTargetWebsite(connectedSites[0].siteUrl);
                                  }
                                }}
                                className="text-[11px] font-semibold text-emerald-300 hover:underline"
                              >
                                Chọn site
                              </button>
                            )}
                            <Link
                              href="/settings?tab=websites#publishing"
                              className="text-[11px] font-semibold text-sky-300 hover:underline"
                            >
                              Cài đặt site →
                            </Link>
                          </div>
                        </div>
                        {!showCustomInput ? (
                          <select
                            id="targetWebsite"
                            aria-label="Chọn website đã kết nối cho bài viết"
                            value={matchedSite?.siteUrl || ''}
                            onChange={(e) => {
                              if (e.target.value === '__custom__') {
                                setCustomWebsiteMode(true);
                                return;
                              }
                              setCustomWebsiteMode(false);
                              setTargetWebsite(e.target.value);
                            }}
                            className="h-[42px] w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                          >
                            <option value="">— Chọn website đã kết nối tại Cài đặt —</option>
                            {connectedSites.map((s) => (
                              <option key={s.id} value={s.siteUrl}>
                                {s.name} ({s.siteUrlNorm})
                              </option>
                            ))}
                            <option value="__custom__">+ Nhập URL website khác...</option>
                          </select>
                        ) : (
                          <>
                            <input
                              id="targetWebsite"
                              list="caTargetWebsiteList"
                              value={targetWebsite}
                              onChange={(e) => setTargetWebsite(e.target.value)}
                              placeholder="https://example.com"
                              className="h-[42px] w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                            />
                            <datalist id="caTargetWebsiteList">
                              {connectedSites.map((s) => (
                                <option key={s.id} value={s.siteUrl} />
                              ))}
                            </datalist>
                          </>
                        )}
                        <p className="mt-1 truncate text-[11px] text-slate-400">
                          {targetWebsite.trim()
                            ? `URL đích: ${targetWebsite.trim()}`
                            : 'Chọn website đã kết nối để đồng bộ danh mục và đăng bài.'}
                        </p>
                      </div>
                    );
                  })()}
                </div>

                {dupStatus && (
                  <div
                    className={`rounded-xl border px-3.5 py-3 text-xs space-y-2.5 ${
                      dupStatus.found
                        ? 'border-amber-500/50 bg-amber-500/10 text-amber-100'
                        : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    }`}
                  >
                    <div className="font-semibold">
                      {dupStatus.found ? '⚠️ ' : '✓ '}
                      {dupStatus.message}
                    </div>
                    {dupStatus.found && dupStatus.matches && dupStatus.matches.length > 0 && (
                      <div className="space-y-1.5">
                        {dupStatus.matches.map((m) => (
                          <div
                            key={m.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#080e1a]/80 px-3 py-2"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    m.matchType === 'exact'
                                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                      : m.matchType === 'shared_intent'
                                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                        : 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                                  }`}
                                >
                                  {m.matchLabel} · {m.similarity}%
                                </span>
                                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-300">
                                  {m.sourceLabel}
                                </span>
                              </div>
                              <div className="truncate font-semibold text-white">{m.title}</div>
                              <div className="text-[11px] text-slate-400">{m.reason}</div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              {m.url && (
                                <a
                                  href={m.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
                                >
                                  Xem bài ↗
                                </a>
                              )}
                              {m.source === 'project' && (
                                <button
                                  type="button"
                                  onClick={() => void loadProjectIntoForm(m.id)}
                                  className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
                                >
                                  Mở dự án
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label htmlFor="title" className="text-xs font-semibold text-slate-300">
                        Title
                      </label>
                      <button
                        type="button"
                        onClick={() => void handleSuggestField('title')}
                        disabled={suggestingField === 'title'}
                        className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-50"
                      >
                        {suggestingField === 'title' ? 'Đang gợi ý...' : 'Gợi ý AI'}
                      </button>
                    </div>
                    <input
                      id="title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5">
                      <label htmlFor="slug" className="text-xs font-semibold text-slate-300">
                        Slug
                      </label>
                    </div>
                    <input
                      id="slug"
                      value={slug}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (!v.trim()) {
                          setSlugTouched(false);
                          setSlug(
                            primaryKeyword.trim() ? slugifyViClient(primaryKeyword.trim()) : '',
                          );
                        } else {
                          setSlugTouched(true);
                          setSlug(v);
                        }
                      }}
                      placeholder="dao-tao-seo"
                      className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="secondaryKeywords"
                      className="text-xs font-semibold text-slate-300"
                    >
                      Từ khóa phụ (comma separated)
                    </label>
                    <button
                      type="button"
                      onClick={() => void handleSuggestField('secondary_keywords')}
                      disabled={suggestingField === 'secondary_keywords'}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-50"
                    >
                      {suggestingField === 'secondary_keywords' ? 'Đang gợi ý...' : 'Gợi ý AI'}
                    </button>
                  </div>
                  <input
                    id="secondaryKeywords"
                    value={secondaryKeywords}
                    onChange={(e) => setSecondaryKeywords(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="meta" className="text-xs font-semibold text-slate-300">
                      Meta description (optional)
                    </label>
                    <button
                      type="button"
                      onClick={() => void handleSuggestField('meta_description')}
                      disabled={suggestingField === 'meta_description'}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-50"
                    >
                      {suggestingField === 'meta_description' ? 'Đang gợi ý...' : 'Gợi ý AI'}
                    </button>
                  </div>
                  <input
                    id="meta"
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="tags" className="text-xs font-semibold text-slate-300">
                      Tags (optional, comma separated)
                    </label>
                    <button
                      type="button"
                      onClick={() => void handleSuggestField('tags')}
                      disabled={suggestingField === 'tags'}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-50"
                    >
                      {suggestingField === 'tags' ? 'Đang gợi ý...' : 'Gợi ý AI'}
                    </button>
                  </div>
                  <input
                    id="tags"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                  />
                </div>

                {/* Word count presets */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Số từ content
                  </label>
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {(
                      [
                        ['1000', '1000', 1000],
                        ['1500', '1500', 1500],
                        ['2000', '2000', 2000],
                        ['auto', 'AI tự quyết', 1200],
                        ['custom', 'Tùy chỉnh', targetWordCount],
                      ] as const
                    ).map(([id, label, val]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setWordCountMode(id);
                          if (id !== 'custom') setTargetWordCount(val);
                        }}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                          wordCountMode === id
                            ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                            : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={200}
                    step={50}
                    value={targetWordCount}
                    onChange={(e) => {
                      setWordCountMode('custom');
                      setTargetWordCount(Math.max(200, Number(e.target.value) || 1000));
                    }}
                    className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">
                    Chọn preset, nhập tùy chỉnh, hoặc <strong>AI tự quyết</strong> — hệ thống xác
                    định độ dài phù hợp theo chủ đề, từ khóa và mục đích bài (sai lệch tối đa ±10%).
                  </p>
                </div>

                {/* Danh mục */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Danh mục
                  </label>
                  <div className="grid gap-2 sm:grid-cols-[1fr_1fr]">
                    <select
                      value={wpCategoryId}
                      onChange={(e) => {
                        setWpCategoryId(e.target.value);
                        const found = availableCategories.find((c) => c.id === e.target.value);
                        setWpCategoryName(found?.name || '');
                      }}
                      className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                    >
                      <option value="">-- Chọn danh mục --</option>
                      {availableCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => void handleLoadWpCategories()}
                      disabled={catLoading}
                      className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/15 disabled:opacity-50"
                    >
                      {catLoading ? 'Đang tải...' : 'Tải danh mục'}
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Danh mục tự tải theo website đã kết nối. Đổi website để xem đúng danh mục, không
                    cần tải lại.
                  </p>
                </div>
              </div>

              {/* STEP 2: OUTLINE */}
              <div ref={outlineRef} className="space-y-3 border-t border-white/10 pt-3.5">
                <div>
                  <label
                    htmlFor="competitorUrl"
                    className="mb-1.5 block text-xs font-semibold text-slate-300"
                  >
                    Link đối thủ (tham khảo outline)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      id="competitorUrl"
                      value={competitorUrl}
                      onChange={(e) => setCompetitorUrl(e.target.value)}
                      placeholder="https://domain-doi-thu.com/bai-viet"
                      className="min-w-[220px] flex-1 rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                    />
                    <button
                      type="button"
                      onClick={() => void handleOutlineReference()}
                      disabled={outlineLoading}
                      className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/15"
                    >
                      {outlineLoading ? 'Đang lấy...' : 'Outline tham khảo'}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="outlineContent"
                    className="mb-1.5 block text-xs font-semibold text-slate-300"
                  >
                    Outline content
                  </label>
                  <div className="mb-2 flex flex-wrap gap-2">
                    <input
                      value={replaceFrom}
                      onChange={(e) => setReplaceFrom(e.target.value)}
                      placeholder="Từ cần thay (vd: Vua Web Digi)"
                      className="min-w-[160px] flex-1 rounded-xl border border-white/15 bg-[#080e1a] px-3 py-1.5 text-xs text-white"
                    />
                    <input
                      value={replaceTo}
                      onChange={(e) => setReplaceTo(e.target.value)}
                      placeholder="Thay bằng (vd: Thế Giới Digi)"
                      className="min-w-[160px] flex-1 rounded-xl border border-white/15 bg-[#080e1a] px-3 py-1.5 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={handleReplaceAllOutline}
                      className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
                    >
                      Replace All
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSuggestField('outline_content')}
                      className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
                    >
                      Làm mới Outline
                    </button>
                  </div>
                  <textarea
                    id="outlineContent"
                    rows={5}
                    value={outlineContent}
                    onChange={(e) => setOutlineContent(e.target.value)}
                    placeholder="H2: Giới thiệu...&#10;H2: Lợi ích...&#10;H2: Câu hỏi thường gặp"
                    className="w-full rounded-xl border border-white/20 bg-[#080e1a] p-3 text-sm text-white outline-none focus:border-[#00e676]"
                  />
                  <div className="mt-1.5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => void handleSuggestField('outline_content')}
                      disabled={suggestingField === 'outline_content'}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
                    >
                      {suggestingField === 'outline_content' ? 'Đang tạo...' : 'Gợi ý AI'}
                    </button>
                  </div>
                </div>
              </div>

              {/* AI Provider, Skill viết bài & Lưu Nháp Row */}
              <div className="space-y-2.5 border-t border-white/10 pt-3">
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contentAiLlmProvider"
                      className="mb-1.5 block text-xs font-semibold text-slate-300"
                    >
                      AI viết bài
                    </label>
                    <select
                      id="contentAiLlmProvider"
                      value={llmProvider}
                      onChange={(e) => setLlmProvider(e.target.value)}
                      className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                    >
                      <option value="auto">Tự động – Khuyên dùng</option>
                      <option value="openai">OpenAI GPT</option>
                      <option value="google_gemini">Google Gemini</option>
                      <option value="anthropic">Claude</option>
                      <option value="deepseek">DeepSeek</option>
                      <option value="openrouter">OpenRouter</option>
                    </select>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label
                        htmlFor="contentAiWritingSkill"
                        className="text-xs font-semibold text-slate-300"
                      >
                        Skill viết bài (tùy chọn)
                      </label>
                      <button
                        type="button"
                        onClick={() => setMainTab('skills')}
                        className="text-[11px] font-semibold text-[#00e676] hover:underline"
                      >
                        Quản lý / Tạo Skill →
                      </button>
                    </div>
                    <select
                      id="contentAiWritingSkill"
                      value={writingSkillId}
                      onChange={(e) => setWritingSkillId(e.target.value)}
                      className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                    >
                      <option value="none">Không dùng Skill (Chuẩn SEO mặc định)</option>
                      {activeWritingSkills.map((sk) => (
                        <option key={sk.id} value={sk.id}>
                          {sk.name}
                          {sk.isDefault ? ' (Mặc định)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>
                    {selectedWritingSkill
                      ? `Đang áp dụng Skill "${selectedWritingSkill.name}"${selectedWritingSkill.writingTone ? ` · Giọng: ${selectedWritingSkill.writingTone}` : ''}`
                      : 'Hệ thống chọn AI phù hợp theo loại bài, tối ưu tốc độ và chi phí.'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleSaveDraft()}
                    disabled={savingDraft}
                    className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/15 disabled:opacity-50"
                  >
                    {savingDraft ? 'Đang lưu...' : 'Lưu Nháp'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPublishModalOpen(true)}
                    className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-bold text-slate-950 hover:brightness-110"
                  >
                    Publish WordPress
                  </button>
                </div>
              </div>

              {isWriting && (
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3">
                  <div className="mb-1 flex justify-between text-xs text-emerald-200">
                    <span>{writeMessage}</span>
                    <strong>{writeProgress}%</strong>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full bg-[#00e676] transition-all duration-300"
                      style={{ width: `${writeProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* STEP 3: CONTENT EDITOR */}
              <div ref={editorWrapRef}>
                <ContentEditor
                  value={content}
                  onChange={(html) => setContent(html)}
                  stats={seo.stats}
                  autosaveLabel={autosaveLabel}
                  isWriting={isWriting}
                  writeProgress={writeProgress}
                  writeMessage={writeMessage}
                  onStopWrite={async () => {
                    if (activeJobId) {
                      await api(`/content-ai/jobs/${activeJobId}/cancel`, { method: 'POST' });
                    }
                    setIsWriting(false);
                  }}
                />
              </div>
            </div>
          )}

          {mainTab === 'bulk' && (
            <BulkWriterPanel
              sites={connectedSites}
              onOpenInSingleEditor={(id) => void loadProjectIntoForm(id)}
              bulkWriting={bulkWriting}
              bulkProgress={bulkProgress}
              bulkMessage={bulkMessage}
              selectedIds={bulkSelectedIds}
              setSelectedIds={setBulkSelectedIds}
              targetWebsite={targetWebsite}
              setTargetWebsite={setTargetWebsite}
              brandName={bulkBrandName}
              setBrandName={setBulkBrandName}
              knowledgeConfig={bulkKnowledgeConfig}
              onChangeKnowledgeConfig={(patch) =>
                setBulkKnowledgeConfig((prev) => ({ ...prev, ...patch }))
              }
              writingSkills={activeWritingSkills}
              writingSkillId={bulkWritingSkillId}
              onChangeWritingSkillId={setBulkWritingSkillId}
              onOpenSkillsTab={() => setMainTab('skills')}
              onStartBulkWrite={(ids) => void handleStartBulkWrite(ids)}
              refreshSignal={bulkRefreshSignal}
            />
          )}

          {mainTab === 'auto_update' && (
            <AutoUpdatePanel
              sites={connectedSites}
              onReloadSites={loadData}
              writingSkills={activeWritingSkills}
              defaultSkillId={defaultWritingSkillId}
              onOpenSkillsTab={() => setMainTab('skills')}
            />
          )}

          {mainTab === 'skills' && (
            <WritingSkillsPanel
              llmProvider={llmProvider}
              selectedSkillId={writingSkillId}
              onUseSkillInSingle={(id) => {
                setWritingSkillId(id);
                setMainTab('single');
                setNotice({ type: 'info', text: 'Đã chọn Skill cho tab Viết bài SEO.' });
              }}
              onSkillsChanged={loadData}
            />
          )}
        </div>

        {/* RIGHT RAIL */}
        <div ref={rightRailSlotRef} className="min-w-0 xl:w-[268px]">
          <aside
            aria-label="Thông tin SEO và dự án Content AI"
            data-ca-rail="right"
            style={
              railPos
                ? { left: `${railPos.rightLeft}px`, width: `${railPos.rightWidth}px` }
                : undefined
            }
            className="space-y-4 xl:fixed xl:top-[calc(var(--app-fixed-top-offset,3.5rem)+1.25rem)] xl:z-20 xl:max-h-[calc(100dvh-var(--app-fixed-top-offset,3.5rem)-2.25rem)] xl:overflow-y-auto xl:pr-0.5"
          >
            {/* SEO Score Card */}
            <button
              type="button"
              onClick={() => setSeoModalOpen(true)}
              className="flex w-full items-center gap-3.5 rounded-2xl border border-white/10 bg-[#0d1526]/95 p-4 text-left transition hover:border-emerald-500/45"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-emerald-500/60 bg-emerald-500/10 text-sm font-extrabold text-[#00e676]">
                {seo.stats.words > 0 ? seo.score : '—'}
              </span>
              <div>
                <strong className="block text-sm text-white">SEO Score</strong>
                <span className="text-xs text-slate-400">Bấm để xem chi tiết</span>
              </div>
            </button>

            {/* Website đã kết nối */}
            <div className="rounded-2xl border border-white/10 bg-[#0d1526]/95 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-white">Website đã kết nối</h3>
                <button
                  type="button"
                  onClick={() => setSiteFilterNorm(null)}
                  className="rounded border border-white/15 bg-white/10 px-1.5 py-0.5 text-[11px] text-slate-200 hover:bg-white/20"
                  title="Bỏ lọc website"
                >
                  ✕
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-400">Project</span>
                <Link
                  href="/settings?tab=websites#publishing"
                  className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
                >
                  Thêm site đăng bài
                </Link>
              </div>

              <div className="mt-3 space-y-2">
                {connectedSites.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/15 p-3 text-center text-xs text-slate-400">
                    Chưa có website kết nối.
                  </div>
                ) : (
                  connectedSites.map((s) => {
                    const isFiltered = siteFilterNorm === s.siteUrlNorm;
                    return (
                      <div
                        key={s.id}
                        onClick={() => {
                          setSiteFilterNorm(isFiltered ? null : s.siteUrlNorm);
                          if (!targetWebsite) setTargetWebsite(s.siteUrl);
                        }}
                        className={`cursor-pointer rounded-xl border p-2.5 transition ${
                          isFiltered
                            ? 'border-[#00e676] bg-emerald-500/10'
                            : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="h-2 w-2 shrink-0 rounded-full bg-[#00e676]" />
                            <span className="truncate text-xs font-bold text-white">
                              {s.siteUrlNorm}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleDeleteSite(s.id);
                            }}
                            className="rounded border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-300"
                          >
                            Xóa
                          </button>
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-[#00e676]">
                            WP
                          </span>
                          <Link
                            href="/settings?tab=websites#publishing"
                            onClick={(e) => e.stopPropagation()}
                            className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-300 hover:text-white"
                          >
                            Edit
                          </Link>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <button
                type="button"
                onClick={() => setAllProjectsModalOpen(true)}
                className="mt-3 w-full rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                Xem tất cả dự án
              </button>
            </div>

            {/* Dự án Content AI */}
            <div className="rounded-2xl border border-white/10 bg-[#0d1526]/95 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white">Dự án Content AI</h3>
                <button
                  type="button"
                  onClick={resetForm}
                  title="Tạo dự án mới"
                  className="flex h-6 w-6 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-sm font-bold text-white hover:bg-white/15"
                >
                  +
                </button>
              </div>

              <div className="mt-3 space-y-2">
                {pagedProjects.length === 0 ? (
                  <p className="text-xs text-slate-400">Chưa có dự án.</p>
                ) : (
                  pagedProjects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => void loadProjectIntoForm(p.id)}
                      className={`w-full truncate rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                        projectId === p.id
                          ? 'border-[#00e676] bg-emerald-500/15 text-[#00e676]'
                          : 'border-sky-500/25 bg-sky-950/35 text-sky-100 hover:border-sky-400/50'
                      }`}
                    >
                      {p.title || p.primaryKeyword}
                    </button>
                  ))
                )}
              </div>

              {filteredProjects.length > PAGE_SIZE && (
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                  <button
                    type="button"
                    disabled={projectPage <= 1}
                    onClick={() => setProjectPage((p) => Math.max(1, p - 1))}
                    className="rounded border border-white/15 px-2 py-0.5 disabled:opacity-40"
                  >
                    Trước
                  </button>
                  <span>
                    {projectPage}/{totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={projectPage >= totalPages}
                    onClick={() => setProjectPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded border border-white/15 px-2 py-0.5 disabled:opacity-40"
                  >
                    Sau
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setAllProjectsModalOpen(true)}
                className="mt-3 w-full rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                Xem tất cả bài viết cho tôi
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* Modals */}
      <InternalLinkModal
        open={linksModalOpen}
        onClose={() => setLinksModalOpen(false)}
        primaryKeyword={primaryKeyword}
        targetWebsite={targetWebsite}
        content={content}
        onApplyHtml={(html) => setContent(html)}
      />

      <MediaModal
        open={mediaModalOpen}
        onClose={() => setMediaModalOpen(false)}
        primaryKeyword={primaryKeyword}
        featuredImageUrl={featuredImageUrl}
        onSetFeaturedImage={(url) => setFeaturedImageUrl(url)}
        onInsertImage={(imgUrl, alt) => {
          setContent((prev) => `${prev}\n<p><img src="${imgUrl}" alt="${alt}" /></p>`);
          if (!featuredImageUrl) setFeaturedImageUrl(imgUrl);
        }}
      />

      <PublishModal
        open={publishModalOpen}
        onClose={() => setPublishModalOpen(false)}
        sites={connectedSites}
        targetWebsite={targetWebsite}
        projectId={projectId}
        title={title || primaryKeyword}
        slug={slug}
        content={content}
        metaDescription={metaDescription}
        featuredImageUrl={featuredImageUrl}
        wpCategoryId={wpCategoryId}
        seoScore={seo.score}
        onPublished={async () => {
          setSessionEdited(false);
          dock?.dismissSession('content-marketing');
          await loadData();
        }}
      />

      <SeoScoreModal
        open={seoModalOpen}
        onClose={() => setSeoModalOpen(false)}
        seo={seo}
        primaryKeyword={primaryKeyword}
        title={title}
        metaDescription={metaDescription}
        content={content}
        targetWordCount={targetWordCount}
        llmProvider={llmProvider}
        writingSkillId={writingSkillId}
        onApplyContent={(html) => setContent(html)}
        onOpenPublish={() => setPublishModalOpen(true)}
      />

      <AllProjectsModal
        open={allProjectsModalOpen}
        onClose={() => setAllProjectsModalOpen(false)}
        projects={projects}
        onLoadProject={(id) => void loadProjectIntoForm(id)}
        onDeleteProject={(id) => void handleDeleteProject(id)}
      />

      {studioModalOpen && (
        <div
          className="fixed inset-0 z-[92] flex items-center justify-center bg-black/75 p-4"
          onClick={() => setStudioModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0f172a] p-6 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-extrabold text-white">✦ Content AI Studio</h3>
              <button
                type="button"
                onClick={() => setStudioModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                <div className="font-bold text-[#00e676]">
                  Gói hiện tại: {bootstrap?.user?.plan || 'FREE'}
                </div>
                <div className="mt-1 text-slate-300">
                  API Keys khả dụng: <strong>{bootstrap?.apiKeysCount ?? 0}</strong> · Tổng bài
                  viết: <strong>{bootstrap?.stats.totalProjects ?? 0}</strong>
                </div>
              </div>
              <p className="text-slate-400">
                Content AI tự động tham khảo AI Knowledge Base trong phần Cài đặt và bộ lọc SEO 9
                tiêu chí 100 điểm khi sinh nội dung.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <Link
                  href="/settings?tab=websites#ai-knowledge-base"
                  className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 font-semibold text-white"
                >
                  Cấu hình Knowledge Base
                </Link>
                <button
                  type="button"
                  onClick={() => setStudioModalOpen(false)}
                  className="rounded-xl bg-[#00e676] px-4 py-2 font-bold text-slate-950"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
