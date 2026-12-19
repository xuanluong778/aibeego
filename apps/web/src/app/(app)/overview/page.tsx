'use client';

import {
  UserPlus,
  CalendarDays,
  UserCheck,
  Wallet,
  TrendingUp,
  AlertTriangle,
  Coins,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useDashboardData } from '@/hooks/use-dashboard';
import { useCreditBalance } from '@/hooks/use-credit';
import { useCurrentSubscription } from '@/hooks/use-billing';
import { LoadingState, ErrorState } from '@/components/shared/page-state';
import { formatCurrency, formatCredit, formatDateTime } from '@/lib/format';
import { OverviewQuickAccessSection } from '@/components/overview/quick-access-section';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useWorkspaceReadiness } from '@/hooks/use-queries';
import styles from '@/components/overview/overview.module.css';

function StatCard({
  id,
  title,
  value,
  icon: Icon,
  subtitle,
}: {
  id: string;
  title: string;
  value: string | number;
  icon: React.ElementType;
  subtitle?: string;
}) {
  return (
    <div className={styles.metric} data-overview-stat={id}>
      <div className={styles.metricHeader}>
        <h3 className={styles.metricTitle}>{title}</h3>
        <Icon aria-hidden />
      </div>
      <span className={styles.metricValue} data-overview-stat-value>
        {value}
      </span>
      {subtitle && <p className={styles.metricSubtitle}>{subtitle}</p>}
    </div>
  );
}

export default function OverviewPage() {
  const t = useT();
  const { isLoading, isError, refetch, stats, appointments, staleLeads, funnel, canFinanceRead } =
    useDashboardData();
  const credit = useCreditBalance();
  const sub = useCurrentSubscription();
  const readiness = useWorkspaceReadiness();
  const trial = sub.data?.trial;
  const isTrialing = (sub.data?.subscriptionStatus ?? sub.data?.status) === 'TRIALING';

  const maxFunnel = Math.max(...(funnel?.map((f) => f.count) ?? [0]), 1);
  const creditSubtitle =
    isTrialing && trial?.remainingDays != null
      ? t('overview.trialRemaining', { days: trial.remainingDays })
      : Number(credit.data?.available ?? 0) <= 0
        ? t('overview.creditsOut')
        : t('overview.creditsForAi');

  return (
    <div className={styles.overview} data-overview-3d>
      <OverviewQuickAccessSection />

      <div className={styles.today}>
        <div className={styles.todayHeading}>
          <h2 className={styles.todayTitle}>{t('overview.todayTitle')}</h2>
          <p className={styles.todaySubtitle}>{t('overview.realtimeSubtitle')}</p>
        </div>

        {Array.isArray(readiness.data?.missingSteps) && readiness.data.missingSteps.length > 0 ? (
          <Card className={cn(styles.panel, styles.warning)}>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-sm font-semibold">
                  Trạng thái sẵn sàng: {readiness.data.lifecycleLabelVi ?? ''} (
                  {readiness.data.summary?.completedSteps ?? 0}/
                  {readiness.data.summary?.totalSteps ?? 0} bước)
                </CardTitle>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <Badge variant={readiness.data.stages?.accountCreated ? 'default' : 'outline'}>
                    Đã tạo tài khoản
                  </Badge>
                  <Badge variant={readiness.data.stages?.readyToRun ? 'default' : 'secondary'}>
                    Sẵn sàng chạy
                  </Badge>
                  <Badge variant={readiness.data.stages?.hasExecuted ? 'default' : 'outline'}>
                    Đã thực thi
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {(readiness.data.warnings ?? []).map((w) => (
                <p key={w} className="text-amber-700 dark:text-amber-300">
                  {w}
                </p>
              ))}
              <ul className="space-y-1.5">
                {readiness.data.missingSteps.map((step) => (
                  <li
                    key={step.key}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-border/60 bg-background/70 px-2.5 py-1.5"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-medium">{step.titleVi}: </span>
                      <span className="text-muted-foreground">{step.summaryVi}</span>
                    </div>
                    <Link
                      href={step.actionHref}
                      className="shrink-0 font-medium text-primary underline underline-offset-2"
                    >
                      {step.actionLabelVi}
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}

        {isLoading ? (
          <LoadingState />
        ) : isError ? (
          <ErrorState onRetry={refetch} />
        ) : (
          <>
            <div className={styles.metricGrid}>
              <StatCard
                id="leads"
                title={t('overview.leadsToday')}
                value={stats.leadsToday}
                icon={UserPlus}
              />
              <StatCard
                id="appointments"
                title={t('overview.appointmentsToday')}
                value={stats.appointmentsToday}
                icon={CalendarDays}
                subtitle={
                  canFinanceRead
                    ? `${t('overview.arrivedToday')}: ${stats.arrivedToday}`
                    : undefined
                }
              />
              {canFinanceRead ? (
                <>
                  <StatCard
                    id="revenue"
                    title={t('overview.revenue')}
                    value={formatCurrency(stats.revenue)}
                    icon={Wallet}
                  />
                  <StatCard
                    id="profit"
                    title={t('overview.estimatedProfit')}
                    value={formatCurrency(stats.profit)}
                    icon={TrendingUp}
                    subtitle={`${t('overview.adSpend')}: ${formatCurrency(stats.adSpend)}`}
                  />
                </>
              ) : (
                <>
                  <StatCard
                    id="arrived"
                    title={t('overview.arrivedToday')}
                    value={stats.arrivedToday}
                    icon={UserCheck}
                  />
                  <StatCard
                    id="credits"
                    title={t('overview.aiCreditsRemaining')}
                    value={formatCredit(
                      Number(credit.data?.available ?? credit.data?.balance ?? 0),
                    )}
                    icon={Coins}
                    subtitle={creditSubtitle}
                  />
                </>
              )}
            </div>
            {canFinanceRead && (
              <p className={styles.balance}>
                <Coins aria-hidden />
                {t('overview.aiCreditsRemaining')}:{' '}
                {formatCredit(Number(credit.data?.available ?? credit.data?.balance ?? 0))}
                <span aria-hidden>·</span>
                {creditSubtitle}
              </p>
            )}

            <div className={styles.panels}>
              <Card className={styles.panel}>
                <CardHeader>
                  <CardTitle className={styles.panelTitle}>
                    {t('overview.conversionFunnel')}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {funnel.map((step) => (
                    <div key={step.status} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>{step.label}</span>
                        <span className="font-medium">{step.count}</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${(step.count / maxFunnel) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className={styles.panel}>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className={styles.panelTitle}>
                    {t('overview.todaysAppointments')}
                  </CardTitle>
                  <Badge variant="secondary">{appointments.length}</Badge>
                </CardHeader>
                <CardContent>
                  {appointments.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4 text-center">
                      {t('overview.noAppointments')}
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {appointments.slice(0, 5).map((a) => (
                        <li key={a.id} className="flex items-center justify-between text-sm">
                          <div>
                            <p className="font-medium">{a.customer?.name ?? t('overview.guest')}</p>
                            <p className="text-muted-foreground text-xs">
                              {a.service?.name ?? t('overview.service')} · {a.employee?.name ?? '—'}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs">{formatDateTime(a.scheduledAt)}</p>
                            <Badge variant="outline" className="text-xs mt-1">
                              {a.status}
                            </Badge>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>

            {staleLeads.length > 0 && (
              <Card className={cn(styles.panel, styles.warning)} data-overview-stale-leads>
                <CardHeader className="flex flex-row items-center gap-2 pb-2">
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                  <CardTitle className={styles.panelTitle}>
                    {t('overview.staleLeadsWarning', { count: staleLeads.length })}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {staleLeads.slice(0, 5).map((l) => (
                      <li key={l.id} className="flex justify-between text-sm">
                        <span className="font-medium">{l.name}</span>
                        <span className="text-muted-foreground">{formatDateTime(l.createdAt)}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
