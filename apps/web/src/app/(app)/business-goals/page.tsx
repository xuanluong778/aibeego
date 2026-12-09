'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Calendar,
  History,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Loader2,
  BookOpen,
} from 'lucide-react';
import { BusinessGoalPlanner } from '@/components/business-goals/business-goal-planner-layout';
import '@/components/business-goals/business-goals-readable.css';
import {
  DEFAULT_BUSINESS_PLAN,
  calculateBusinessPlan,
  sampleBusinessPlan,
  type BusinessGoalPlan,
  type PlanErrors,
} from '@marketingspa/shared/dist/business-goal-planner';
import {
  apiInputFromPlan,
  planFromScenario,
  savePlanDraft,
  loadPlanDraft,
  importLegacyPlanDraft,
} from '@/lib/business-goal-plan';
import { useCurrentUser } from '@/hooks/use-auth';
import { LoadingState, ErrorState, EmptyState } from '@/components/shared/page-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/crm/confirm-dialog';
import {
  useBusinessGoalScenarios,
  useCreateBusinessGoalScenario,
  useDeleteBusinessGoalScenario,
} from '@/hooks/use-business-goals';
import { formatDateTime, formatVnd } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useT } from '@/i18n/i18n-provider';

function AdPerformanceTabLoading() {
  const t = useT();
  return (
    <div className="rounded-lg border border-white/10 bg-[#0B2115] p-8 text-center text-white/70">
      {t('businessGoals.loadingAdPerformance')}
    </div>
  );
}

function AdGoalTabLoading() {
  const t = useT();
  return (
    <div className="rounded-lg border border-white/10 bg-[#0B2115] p-8 text-center text-white/70">
      {t('businessGoals.loadingAdGoal')}
    </div>
  );
}

const AdPerformancePanel = dynamic(
  () =>
    import('@/components/business-goals/ad-performance-panel').then((m) => m.AdPerformancePanel),
  {
    ssr: false,
    loading: () => <AdPerformanceTabLoading />,
  },
);

const AdGoalPanel = dynamic(
  () => import('@/components/business-goals/ad-goal-panel').then((m) => m.AdGoalPanel),
  {
    ssr: false,
    loading: () => <AdGoalTabLoading />,
  },
);

import type { BusinessGoalScenario } from '@/types/business-goals';

function currentMonthLabel(): string {
  return new Intl.DateTimeFormat('vi-VN', { month: '2-digit', year: 'numeric' }).format(new Date());
}

export default function BusinessGoalsPage() {
  const t = useT();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState('goals');

  useEffect(() => {
    if (searchParams.get('tab') === 'ad-performance') {
      setActiveTab('ad-performance');
    } else if (searchParams.get('tab') === 'ad-goal') {
      setActiveTab('ad-goal');
    }
  }, [searchParams]);

  const [formState, setFormState] = useState<BusinessGoalPlan>(DEFAULT_BUSINESS_PLAN);
  const [errors, setErrors] = useState<PlanErrors>({});
  const [saveOpen, setSaveOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [scenarioName, setScenarioName] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [draftSaved, setDraftSaved] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [legacyDraftAvailable, setLegacyDraftAvailable] = useState(false);
  const { data: currentUser } = useCurrentUser();

  const metrics = useMemo(() => calculateBusinessPlan(formState), [formState]);

  const createScenario = useCreateBusinessGoalScenario();
  const deleteScenario = useDeleteBusinessGoalScenario();
  const {
    data: scenariosData,
    isLoading: scenariosLoading,
    isError: scenariosError,
    refetch: refetchScenarios,
  } = useBusinessGoalScenarios();

  const scenarios = scenariosData?.items ?? [];

  useEffect(() => {
    if (!currentUser?.id || !currentUser.organizationId) return;
    const draft = loadPlanDraft({
      userId: currentUser.id,
      organizationId: currentUser.organizationId,
    });
    setFormState(draft.status === 'valid' && draft.plan ? draft.plan : DEFAULT_BUSINESS_PLAN);
    setNotice(
      draft.status === 'invalid' || draft.status === 'blocked'
        ? 'Không đọc được bản nháp. Dữ liệu đã lưu được giữ nguyên; bạn có thể nhập lại số liệu.'
        : '',
    );
    try {
      setLegacyDraftAvailable(
        draft.status === 'missing' && !!localStorage.getItem('ms_business_goal_draft'),
      );
    } catch {
      setLegacyDraftAvailable(false);
    }
  }, [currentUser?.id, currentUser?.organizationId]);

  const handleCalculate = useCallback(() => {
    if (!metrics.ok) {
      setErrors(metrics.errors);
      const field = Object.keys(metrics.errors)[0];
      const input = document.getElementById(`plan-${field}`);
      if (input) {
        let parent = input.parentElement;
        while (parent) {
          if (parent instanceof HTMLDetailsElement) parent.open = true;
          parent = parent.parentElement;
        }
        input.focus();
      }
      return;
    }
    setErrors({});
    if (window.matchMedia('(max-width: 900px)').matches) {
      document.getElementById('goal-result-heading')?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
        block: 'start',
      });
    }
  }, [metrics]);

  const handleReset = useCallback(() => {
    setFormState(DEFAULT_BUSINESS_PLAN);
    setErrors({});
  }, []);

  const handleSample = useCallback(() => {
    setFormState(sampleBusinessPlan(formState.model, formState.industry));
    setErrors({});
  }, [formState.model, formState.industry]);

  const handleSaveDraft = useCallback(() => {
    if (
      !currentUser ||
      !savePlanDraft(formState, {
        userId: currentUser.id,
        organizationId: currentUser.organizationId,
      })
    ) {
      setNotice('Không lưu được bản nháp. Hãy kiểm tra dữ liệu và quyền lưu trữ của trình duyệt.');
      return;
    }
    setNotice('Đã lưu bản nháp cho tài khoản và doanh nghiệp hiện tại.');
    setDraftSaved(true);
    setTimeout(() => setDraftSaved(false), 2000);
  }, [formState, currentUser]);

  const handleSave = useCallback(() => {
    if (!scenarioName.trim() || !metrics.ok || metrics.marketing?.status === 'invalid') return;
    createScenario.mutate(
      { ...apiInputFromPlan(formState, metrics), planner: formState, name: scenarioName.trim() },
      {
        onSuccess: () => {
          setSaveOpen(false);
          setScenarioName('');
        },
      },
    );
  }, [createScenario, metrics, scenarioName, formState]);

  const loadScenario = useCallback((scenario: BusinessGoalScenario) => {
    try {
      setFormState(planFromScenario(scenario));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Không đọc được kịch bản.');
      setHistoryOpen(false);
      return;
    }
    setNotice(
      scenario.planner
        ? 'Đã mở kịch bản và khôi phục các giả định.'
        : 'Đã mở kịch bản cũ. Hãy bổ sung số ngày hoạt động và công suất nếu cần.',
    );
    setErrors({});
    setHistoryOpen(false);
  }, []);

  return (
    <div
      id="business-goals-service-page"
      data-goals-active={activeTab === 'goals'}
      className="space-y-5 max-w-[1400px] mx-auto"
    >
      {/* Header */}
      <div className="goal-page-heading flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="goal-page-icon rounded-lg bg-primary/10 p-2">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{t('businessGoals.title')}</h1>
              <p className="goal-page-description text-sm text-muted-foreground mt-0.5">
                {activeTab === 'goals'
                  ? 'Biết cần bán bao nhiêu mỗi ngày để đạt mục tiêu của bạn.'
                  : t('businessGoals.description')}
              </p>
            </div>
          </div>
        </div>
        <div className="goal-header-actions flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={activeTab === 'goals' ? () => setGuideOpen(true) : undefined}
          >
            <BookOpen className="h-4 w-4 mr-1.5" />
            {t('businessGoals.guide')}
          </Button>
          <div className="goal-month flex items-center gap-2 rounded-lg border border-white/10 bg-[#0B2115] px-3 py-1.5 text-sm text-white">
            <Calendar className="h-4 w-4 text-white/70" />
            <span>
              {activeTab === 'goals'
                ? currentMonthLabel().replace(/^t/, 'T')
                : t('businessGoals.month', { label: currentMonthLabel() })}
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={() => setHistoryOpen(true)}>
            <History className="h-4 w-4 mr-1.5" />
            {t('businessGoals.history')}
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-5">
        <TabsList
          className={cn(
            'grid w-full max-w-3xl grid-cols-3',
            activeTab === 'goals' &&
              '[&>button]:min-w-0 [&>button]:whitespace-normal [&>button]:px-1 [&>button]:text-xs sm:[&>button]:px-3 sm:[&>button]:text-sm',
          )}
        >
          <TabsTrigger value="goals">{t('businessGoals.tabs.goals')}</TabsTrigger>
          <TabsTrigger value="ad-goal">{t('businessGoals.tabs.adGoal')}</TabsTrigger>
          <TabsTrigger value="ad-performance">{t('businessGoals.tabs.adPerformance')}</TabsTrigger>
        </TabsList>

        <TabsContent value="goals" className="mt-0 space-y-5">
          {legacyDraftAvailable && (
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-white/10 p-3 text-sm">
              <span>Có bản nháp phiên bản cũ trên trình duyệt này.</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  const legacy = importLegacyPlanDraft();
                  if (legacy) {
                    setFormState(legacy);
                    setLegacyDraftAvailable(false);
                    setNotice(
                      'Đã nạp bản nháp cũ. Bổ sung ngày hoạt động nếu muốn tính theo ngày.',
                    );
                  } else setNotice('Bản nháp cũ không hợp lệ. Dữ liệu gốc được giữ nguyên.');
                }}
              >
                Nạp bản nháp cũ
              </Button>
            </div>
          )}
          {notice && (
            <p role="status" className="goal-notice text-sm text-muted-foreground">
              {notice}
            </p>
          )}
          <BusinessGoalPlanner
            plan={formState}
            onChange={(s) => {
              setFormState(s);
              setErrors({});
            }}
            result={metrics}
            onSample={handleSample}
            onCalculate={handleCalculate}
          />
        </TabsContent>

        <TabsContent value="ad-goal" className="mt-0">
          <AdGoalPanel />
        </TabsContent>

        <TabsContent value="ad-performance" className="mt-0">
          <AdPerformancePanel />
        </TabsContent>
      </Tabs>

      {/* Actions belong only to the goals tab and wrap on small screens. */}
      {activeTab === 'goals' && (
        <div className="goal-actions border-t border-white/10 pt-4">
          <div className="mx-auto flex w-full max-w-full flex-row flex-wrap items-center justify-start gap-2">
            <Button
              variant="outline"
              onClick={handleReset}
              className="shrink-0 border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Đặt lại
            </Button>
            <Button
              variant="outline"
              onClick={handleSaveDraft}
              className="shrink-0 border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white"
            >
              <Save className="h-4 w-4 mr-2" />
              {draftSaved ? t('businessGoals.draftSaved') : t('businessGoals.saveDraft')}
            </Button>
            <Button
              variant="outline"
              onClick={() => setSaveOpen(true)}
              disabled={
                !metrics.ok ||
                (metrics.ok && metrics.marketing?.status === 'invalid') ||
                createScenario.isPending
              }
              className="shrink-0 border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white"
            >
              {t('businessGoals.saveScenario')}
            </Button>
          </div>
          {Object.keys(errors).length > 0 && (
            <p role="alert" className="goal-actions-error mt-2 text-sm text-red-300">
              {Object.values(errors).join(' · ')}
            </p>
          )}
        </div>
      )}

      <Dialog open={guideOpen} onOpenChange={setGuideOpen}>
        <DialogContent className={activeTab === 'goals' ? 'goal-dialog' : undefined}>
          <DialogHeader>
            <DialogTitle>Tính mục tiêu trong 3 bước</DialogTitle>
            <DialogDescription>Ước tính theo giá và chi phí trung bình bạn nhập.</DialogDescription>
          </DialogHeader>
          <ol className="list-decimal space-y-3 pl-5 text-sm">
            <li>Chọn mô hình kinh doanh và mục tiêu doanh thu hoặc lợi nhuận.</li>
            <li>
              Nhập giá trị trung bình, chi phí và số ngày hoạt động. Chỉ dùng dữ liệu mẫu khi muốn
              thử ví dụ.
            </li>
            <li>
              Xem số đơn/lượt cần đạt. Bổ sung công suất để biết kế hoạch có vượt khả năng phục vụ
              không.
            </li>
          </ol>
        </DialogContent>
      </Dialog>

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent className={activeTab === 'goals' ? 'goal-dialog' : undefined}>
          <DialogHeader>
            <DialogTitle>{t('businessGoals.saveScenario')}</DialogTitle>
            <DialogDescription>{t('businessGoals.saveScenarioDesc')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="scenario-name">{t('businessGoals.scenarioName')}</Label>
            <Input
              id="scenario-name"
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
              placeholder={t('businessGoals.scenarioNamePlaceholder')}
            />
          </div>
          {createScenario.isError && (
            <p role="alert" className="text-sm text-destructive">
              {createScenario.error.message || 'Không lưu được kịch bản. Hãy thử lại.'}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleSave}
              disabled={
                !scenarioName.trim() ||
                !metrics.ok ||
                (metrics.ok && metrics.marketing?.status === 'invalid') ||
                createScenario.isPending
              }
            >
              {createScenario.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {t('common.saving')}
                </>
              ) : (
                t('common.save')
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent
          className={cn(
            'max-w-2xl max-h-[85vh] overflow-y-auto',
            activeTab === 'goals' && 'goal-dialog',
          )}
        >
          <DialogHeader>
            <DialogTitle>{t('businessGoals.scenarioHistory')}</DialogTitle>
            <DialogDescription>{t('businessGoals.historyDesc')}</DialogDescription>
          </DialogHeader>

          {scenariosLoading && <LoadingState />}
          {scenariosError && (
            <ErrorState
              message={t('businessGoals.loadHistoryFailed')}
              onRetry={() => refetchScenarios()}
            />
          )}
          {!scenariosLoading && !scenariosError && scenarios.length === 0 && (
            <EmptyState
              title={t('businessGoals.noScenarios')}
              description={t('businessGoals.saveScenarioHint')}
            />
          )}

          {!scenariosLoading && scenarios.length > 0 && (
            <div className="space-y-3">
              {scenarios.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium truncate">{s.name}</p>
                      {s.planner && (
                        <span className="text-xs text-muted-foreground">
                          {s.planner.model === 'food'
                            ? 'Quán ăn & cà phê'
                            : s.planner.model === 'appointment'
                              ? 'Dịch vụ lịch hẹn'
                              : s.planner.model === 'project'
                                ? 'Dự án & hợp đồng'
                                : 'Bán hàng'}
                        </span>
                      )}
                      <Badge
                        variant={Number(s.calculatedNetProfit) >= 0 ? 'default' : 'outline'}
                        className={
                          Number(s.calculatedNetProfit) < 0
                            ? 'border-red-300 bg-red-50 text-red-700'
                            : undefined
                        }
                      >
                        {Number(s.calculatedNetProfit) >= 0
                          ? t('businessGoals.profitLoss')
                          : t('businessGoals.loss')}{' '}
                        {formatVnd(Math.abs(Number(s.calculatedNetProfit)))}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(s.createdAt)}
                      {s.createdBy?.name ? ` · ${s.createdBy.name}` : ''}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button size="sm" variant="outline" onClick={() => loadScenario(s)}>
                      {t('businessGoals.loadIntoForm')}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Xóa kịch bản ${s.name}`}
                      onClick={() => setDeleteId(s.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title={t('businessGoals.deleteScenarioTitle')}
        description={t('businessGoals.deleteScenarioDesc')}
        confirmLabel={t('common.delete')}
        destructive
        isPending={deleteScenario.isPending}
        onConfirm={() => {
          if (!deleteId) return;
          deleteScenario.mutate(deleteId, { onSuccess: () => setDeleteId(null) });
        }}
      />
    </div>
  );
}
