'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Bot, Lock, Sparkles, BarChart3, History } from 'lucide-react';
import {
  useConfirmMarketingAutopilotProjectDraft,
  useCreateMarketingAutopilotProject,
  useMarketingAutopilotProjects,
  useMarketingAutopilotProjectDetail,
  useMarketingAutopilotProjectFilterOptions,
  useMarketingAutopilotStatus,
  useMarketingAutopilotFormOptions,
  useMarketingAutopilotContext,
  useApproveMarketingMission,
} from '@/hooks/use-marketing-autopilot';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LoadingState, ErrorState } from '@/components/shared/page-state';
import type { AutopilotBriefFormState } from '@/components/marketing-autopilot/autopilot-brief-form';
import { AutopilotCreateTab } from '@/components/marketing-autopilot/autopilot-create-tab';
import { ProjectHistoryToolbar } from '@/components/marketing-autopilot/project-history-toolbar';
import dynamic from 'next/dynamic';
import {
  buildAutopilotPageQueryString,
  parseAutopilotPageQuery,
  type AutopilotAnalysisView,
  type AutopilotPageTab,
  type MarketingAutopilotPageQuery,
} from '@/lib/marketing-autopilot-project-query';
import type { AutopilotContentIdeaView } from '@/types/marketing-autopilot';
import { cn } from '@/lib/utils';
import { useWorkspaceReadiness } from '@/hooks/use-queries';
import { useWorkspaceDock, useWorkspaceDockTracker } from '@/providers/workspace-dock-provider';
import {
  clampPreviewText,
  clearScopedDraft,
  readScopedDraft,
  writeScopedDraft,
} from '@/lib/workspace-draft-dock';
import { useT } from '@/i18n/i18n-provider';

const AUTOPILOT_BRIEF_DRAFT_ID = 'marketing-autopilot-brief';

const AutopilotAnalysisTab = dynamic(
  () =>
    import('@/components/marketing-autopilot/autopilot-analysis-tab').then((m) => ({
      default: m.AutopilotAnalysisTab,
    })),
  { loading: () => <LoadingState /> },
);
const ProjectHistoryPanel = dynamic(
  () =>
    import('@/components/marketing-autopilot/project-history-panel').then((m) => ({
      default: m.ProjectHistoryPanel,
    })),
  { loading: () => <LoadingState /> },
);

const AUTOPILOT_DRAFT_TYPES = [
  'CONTENT_DRAFT',
  'FUNNEL_DRAFT',
  'AUTOMATION_DRAFT',
  'CAMPAIGN_DRAFT',
] as const;

type AutopilotDraftType = (typeof AUTOPILOT_DRAFT_TYPES)[number];

const DRAFT_EDIT_FALLBACK: Record<AutopilotDraftType, string> = {
  CONTENT_DRAFT: '/teleprompter',
  FUNNEL_DRAFT: '/funnel',
  AUTOMATION_DRAFT: '/automation?tab=flows',
  CAMPAIGN_DRAFT: '/automation?tab=campaigns',
};

function isAutopilotDraftType(raw: unknown): raw is AutopilotDraftType {
  return typeof raw === 'string' && (AUTOPILOT_DRAFT_TYPES as readonly string[]).includes(raw);
}

const defaultForm: AutopilotBriefFormState = {
  projectName: '',
  productId: '',
  productName: '',
  productPrice: 0,
  customerProfile: '',
  customerMode: 'manual',
  segmentId: '',
  targetArea: '',
  monthlyBudget: 0,
  budgetPresetId: '',
  goals: [],
  primaryGoal: '',
};

export default function MarketingAutopilotPage() {
  const t = useT();
  const dock = useWorkspaceDock();
  const scopeKey = dock?.scopeKey ?? null;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const pageQuery = useMemo(() => parseAutopilotPageQuery(searchParams), [searchParams]);
  const activeTab: AutopilotPageTab = pageQuery.tab ?? 'create';

  const status = useMarketingAutopilotStatus();
  const enabled = status.data?.enabled === true;

  const needsAnalysisData = activeTab === 'analysis';
  const needsHistoryData = activeTab === 'history';

  const apiListQuery = useMemo(() => {
    const rest = { ...pageQuery };
    delete rest.projectId;
    delete rest.tab;
    return rest;
  }, [pageQuery]);

  const projects = useMarketingAutopilotProjects(
    apiListQuery,
    enabled && (needsHistoryData || needsAnalysisData),
  );
  const filterOptions = useMarketingAutopilotProjectFilterOptions(enabled && needsHistoryData);
  const formOptions = useMarketingAutopilotFormOptions(activeTab === 'create');
  const context = useMarketingAutopilotContext(
    enabled && (activeTab === 'create' || activeTab === 'analysis'),
  );
  const readiness = useWorkspaceReadiness();

  const createProject = useCreateMarketingAutopilotProject();
  const confirmDraft = useConfirmMarketingAutopilotProjectDraft();
  const approveMission = useApproveMarketingMission();
  const [form, setForm] = useState<AutopilotBriefFormState>(defaultForm);
  const [formHydrated, setFormHydrated] = useState(false);
  const [briefEdited, setBriefEdited] = useState(false);
  const [localDraftOverrides, setLocalDraftOverrides] = useState<
    Partial<Record<AutopilotDraftType, { draftId: string; editUrl: string; status: string }>>
  >({});

  useEffect(() => {
    if (!scopeKey) return;
    const saved = readScopedDraft<{ form?: AutopilotBriefFormState; edited?: boolean }>(
      scopeKey,
      AUTOPILOT_BRIEF_DRAFT_ID,
    );
    if (saved?.form) {
      setForm(saved.form);
      if (saved.edited) setBriefEdited(true);
    }
    setFormHydrated(true);
  }, [scopeKey]);

  const setFormTracked: typeof setForm = useCallback((updater) => {
    setForm((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (
        next.projectName.trim() ||
        next.productName.trim() ||
        next.customerProfile.trim() ||
        next.targetArea.trim() ||
        next.monthlyBudget > 0 ||
        next.goals.length > 0
      ) {
        setBriefEdited(true);
      } else {
        setBriefEdited(false);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!scopeKey || !formHydrated) return;
    const timer = window.setTimeout(() => {
      if (!briefEdited) {
        clearScopedDraft(scopeKey, AUTOPILOT_BRIEF_DRAFT_ID);
      } else {
        writeScopedDraft(scopeKey, AUTOPILOT_BRIEF_DRAFT_ID, { form, edited: true });
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [scopeKey, formHydrated, briefEdited, form]);

  useWorkspaceDockTracker({
    tabKey: 'marketing-autopilot',
    subLabel: 'Tạo project Autopilot',
    resumeHref: '/marketing-autopilot?tab=create',
    previewTitle: form.projectName.trim() || form.productName.trim() || 'Brief Marketing Autopilot',
    previewSummary: clampPreviewText(
      [form.productName, form.customerProfile, form.targetArea].filter(Boolean).join(' · '),
      220,
    ),
    previewFields: [
      { label: 'Mục tiêu', value: form.primaryGoal || form.goals[0] || 'Chưa chọn' },
      {
        label: 'Ngân sách',
        value:
          form.monthlyBudget > 0
            ? `${new Intl.NumberFormat('vi-VN').format(form.monthlyBudget)}đ`
            : 'Chưa nhập',
      },
    ],
    progressLabel: 'Đang nhập Brief',
    dirty: Boolean(
      briefEdited &&
      (form.projectName.trim() ||
        form.productName.trim() ||
        form.customerProfile.trim() ||
        form.monthlyBudget > 0 ||
        form.goals.length > 0),
    ),
    enabled: scopeKey ? formHydrated : true,
    suppressAutoClear: true,
  });

  const selectedProjectId = pageQuery.projectId ?? null;
  const projectDetail = useMarketingAutopilotProjectDetail(
    selectedProjectId,
    enabled && needsAnalysisData && Boolean(selectedProjectId),
  );

  const patchPageQuery = useCallback(
    (patch: Partial<MarketingAutopilotPageQuery>) => {
      const next = { ...pageQuery, ...patch };
      router.replace(`${pathname}${buildAutopilotPageQueryString(next)}`, { scroll: false });
    },
    [pageQuery, pathname, router],
  );

  const openProjectAnalysis = useCallback(
    (projectId: string) => {
      patchPageQuery({ projectId, tab: 'analysis', view: 'overview' });
    },
    [patchPageQuery],
  );

  const analysisView: AutopilotAnalysisView = pageQuery.view ?? 'overview';

  const hasActiveFilters = useMemo(
    () =>
      Boolean(
        pageQuery.q ||
        pageQuery.datePreset ||
        pageQuery.dateFrom ||
        pageQuery.dateTo ||
        pageQuery.status ||
        pageQuery.goal ||
        pageQuery.product ||
        pageQuery.budgetMin != null ||
        pageQuery.budgetMax != null ||
        pageQuery.quickFilter,
      ),
    [pageQuery],
  );

  const currentProject = useMemo(() => {
    const items = projects.data?.items ?? [];
    if (selectedProjectId) {
      return items.find((p) => p.id === selectedProjectId) ?? projectDetail.data ?? null;
    }
    return items[0] ?? null;
  }, [projects.data?.items, selectedProjectId, projectDetail.data]);

  const currentMission = currentProject?.mission ?? null;
  const currentAnalysis = useMemo(() => {
    return (
      currentProject?.analysisJson ?? currentProject?.analyses?.[0]?.recommendationJson ?? null
    );
  }, [currentProject]);

  useEffect(() => {
    setLocalDraftOverrides({});
  }, [currentProject?.id]);

  const contentDraftFallback = useMemo(() => {
    const draft = currentProject?.drafts?.find((d) => d.type === 'CONTENT_DRAFT');
    if (draft?.contentIdeas?.length) return draft.contentIdeas as AutopilotContentIdeaView[];
    const payload = (draft?.payload && typeof draft.payload === 'object' ? draft.payload : {}) as {
      adapter?: { metadata?: { contentIdeas?: AutopilotContentIdeaView[] } };
    };
    return payload.adapter?.metadata?.contentIdeas ?? [];
  }, [currentProject?.drafts]);

  const createdDraftsByType = useMemo(() => {
    const fromApi: Partial<
      Record<AutopilotDraftType, { draftId: string; editUrl: string; status: string }>
    > = {};
    const resolveEditUrl = (
      type: AutopilotDraftType,
      externalId: string | null,
      existing?: string | null,
    ) => {
      if (existing) return existing;
      const base = DRAFT_EDIT_FALLBACK[type];
      if (externalId && type === 'CONTENT_DRAFT') {
        return `${base}?contentId=${encodeURIComponent(externalId)}`;
      }
      if (externalId && type === 'FUNNEL_DRAFT') {
        return `/funnel?draft=${encodeURIComponent(externalId)}`;
      }
      if (externalId && type === 'AUTOMATION_DRAFT') {
        return `${base}&flowId=${encodeURIComponent(externalId)}`;
      }
      if (externalId && type === 'CAMPAIGN_DRAFT') {
        return `${base}&campaignId=${encodeURIComponent(externalId)}`;
      }
      return base;
    };
    for (const d of currentProject?.drafts ?? []) {
      if (!isAutopilotDraftType(d.type)) continue;
      if (fromApi[d.type]) continue;
      const payload = (d.payload && typeof d.payload === 'object' ? d.payload : {}) as {
        adapter?: { externalEntityId?: string };
      };
      const externalId = d.externalEntityId ?? payload.adapter?.externalEntityId ?? null;
      fromApi[d.type] = {
        draftId: d.draftId ?? d.id,
        editUrl: resolveEditUrl(d.type, externalId, d.editUrl),
        status: d.status || 'DRAFT',
      };
    }
    for (const a of currentMission?.assets ?? []) {
      let type: AutopilotDraftType | null = isAutopilotDraftType(a.assetType) ? a.assetType : null;
      if (!type) {
        if (a.entityType === 'funnel_recommendation') type = 'FUNNEL_DRAFT';
        else if (a.entityType === 'content_teleprompter_source') type = 'CONTENT_DRAFT';
        else if (a.entityType === 'automation_flow') type = 'AUTOMATION_DRAFT';
        else if (a.entityType === 'messaging_campaign') type = 'CAMPAIGN_DRAFT';
      }
      if (!type || fromApi[type]) continue;
      fromApi[type] = {
        draftId: a.entityId,
        editUrl: resolveEditUrl(type, a.entityId, a.editUrl),
        status: a.status || 'DRAFT',
      };
    }
    return { ...fromApi, ...localDraftOverrides };
  }, [currentProject?.drafts, currentMission?.assets, localDraftOverrides]);

  const contentDraftEditUrl = createdDraftsByType.CONTENT_DRAFT?.editUrl ?? null;

  if (status.isLoading) {
    return <LoadingState message={t('autopilot.loadingStatus')} />;
  }

  if (status.isError || !status.data) {
    return <ErrorState message={t('autopilot.errorStatus')} onRetry={() => status.refetch()} />;
  }

  const isCreateTab = activeTab === 'create';

  return (
    <div className="autopilot-workspace mx-auto max-w-7xl flex min-h-0 flex-col gap-1.5 lg:h-[calc(100dvh-6.5rem)] lg:max-h-[calc(100dvh-6.5rem)] lg:overflow-hidden">
      <div className="flex shrink-0 items-center gap-2">
        <div className="rounded-md bg-primary/10 p-1.5">
          <Sparkles className="h-4 w-4 text-primary" />
        </div>
        <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{t('autopilot.title')}</h1>
      </div>

      {!status.data.enabled ? (
        <Alert>
          <Lock className="h-4 w-4" />
          <AlertTitle>{t('autopilot.disabledTitle')}</AlertTitle>
          <AlertDescription>{t('autopilot.disabledDescription')}</AlertDescription>
        </Alert>
      ) : null}

      <Tabs
        value={activeTab}
        onValueChange={(v) => patchPageQuery({ tab: v as AutopilotPageTab })}
        className="flex min-h-0 flex-1 flex-col gap-1.5"
      >
        <TabsList
          className={cn(
            'grid h-auto w-full grid-cols-1 gap-1 p-1 sm:grid-cols-3',
            'bg-muted',
            'shrink-0',
          )}
        >
          <TabsTrigger
            value="create"
            className="inline-flex items-center justify-center gap-2 text-xs sm:text-sm"
          >
            <Sparkles className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            <span>Tạo project Autopilot</span>
          </TabsTrigger>
          <TabsTrigger
            value="analysis"
            className="inline-flex items-center justify-center gap-2 text-xs sm:text-sm"
          >
            <BarChart3 className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            <span>Kết quả phân tích</span>
          </TabsTrigger>
          <TabsTrigger
            value="history"
            className="inline-flex items-center justify-center gap-2 text-xs sm:text-sm"
          >
            <History className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            <span>Lịch sử project</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="create"
          className={cn(
            'mt-0 focus-visible:outline-none',
            isCreateTab && 'min-h-0 flex-1 overflow-hidden',
          )}
        >
          <div className={cn(isCreateTab && 'h-full min-h-0')}>
            <AutopilotCreateTab
              form={form}
              setForm={setFormTracked}
              defaultForm={defaultForm}
              formOptions={formOptions.data}
              snapshot={context.data?.snapshot}
              readiness={readiness.data}
              enabled={status.data.enabled}
              createProject={createProject}
              onCreated={(projectId) => {
                setBriefEdited(false);
                clearScopedDraft(scopeKey, AUTOPILOT_BRIEF_DRAFT_ID);
                dock?.dismissSession('marketing-autopilot');
                openProjectAnalysis(projectId);
              }}
            />
          </div>
        </TabsContent>

        <TabsContent
          value="analysis"
          className="mt-0 min-h-0 flex-1 overflow-y-auto focus-visible:outline-none"
        >
          {activeTab === 'analysis' ? (
            <AutopilotAnalysisTab
              enabled={status.data.enabled}
              analysisView={analysisView}
              onAnalysisViewChange={(view) => patchPageQuery({ tab: 'analysis', view })}
              currentProject={currentProject}
              currentAnalysis={currentAnalysis}
              currentMission={currentMission}
              createdDraftsByType={createdDraftsByType}
              contentDraftFallback={contentDraftFallback}
              contentDraftEditUrl={contentDraftEditUrl}
              productPriceFallback={form.productPrice}
              metrics={context.data?.snapshot?.metrics as Record<string, unknown> | undefined}
              confirmDraft={confirmDraft}
              approveMission={approveMission}
              onLocalDraftUpdate={(rows) => {
                setLocalDraftOverrides((prev) => {
                  const next = { ...prev };
                  for (const row of rows) {
                    if (!isAutopilotDraftType(row.type)) continue;
                    next[row.type] = {
                      draftId: row.draftId,
                      editUrl: row.editUrl || DRAFT_EDIT_FALLBACK[row.type],
                      status: row.status || 'DRAFT',
                    };
                  }
                  return next;
                });
              }}
            />
          ) : null}
        </TabsContent>

        <TabsContent
          value="history"
          className="mt-0 min-h-0 flex-1 overflow-y-auto focus-visible:outline-none"
        >
          {activeTab === 'history' ? (
            <div className="space-y-3 rounded-lg border bg-card p-4">
              <div>
                <h2 className="text-lg font-semibold">Lịch sử project</h2>
                <p className="text-sm text-muted-foreground">
                  Tìm kiếm, lọc và quản lý project đã lưu. Bấm Xem để mở kết quả phân tích.
                </p>
              </div>
              <ProjectHistoryToolbar
                query={pageQuery}
                filterOptions={filterOptions.data}
                onChange={patchPageQuery}
                onReset={() => router.replace(`${pathname}?tab=history`, { scroll: false })}
              />
              <ProjectHistoryPanel
                items={projects.data?.items ?? []}
                isLoading={projects.isLoading}
                isError={projects.isError}
                onRetry={() => projects.refetch()}
                selectedProjectId={selectedProjectId}
                onSelectProject={(id) => patchPageQuery({ projectId: id })}
                onViewProject={openProjectAnalysis}
                page={projects.data?.page ?? 1}
                totalPages={projects.data?.totalPages ?? 1}
                total={projects.data?.total ?? 0}
                onPageChange={(page) => patchPageQuery({ page, tab: 'history' })}
                hasActiveFilters={hasActiveFilters}
              />
            </div>
          ) : null}
        </TabsContent>
      </Tabs>

      {!isCreateTab ? (
        <Alert>
          <Bot className="h-4 w-4" />
          <AlertTitle>Safety boundary</AlertTitle>
          <AlertDescription>
            Marketing Autopilot tạo AI Plan + Draft. Không gọi action thật lên Facebook, Email hay
            Ads.
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
