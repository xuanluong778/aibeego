import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { PaginatedResult, Lead, Customer, Appointment, FinanceDashboard } from '@/types/api';

export interface Employee {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  user?: { role?: { name: string } } | null;
}

export interface AdCampaign {
  id: string;
  name: string;
  status?: string;
  platform?: string;
}

export interface MessageTemplate {
  id: string;
  name: string;
  channel?: string;
  body?: string;
}

export interface MarketingReport {
  contractVersion?: string;
  timeZone?: string;
  from: string;
  to: string;
  causalClaimBlocked?: boolean;
  causalityNoticeVi?: string;
  warnings?: string[];
  completeness?: { status: string; warnings: string[] };
  campaigns: Array<{
    campaignId: string;
    campaignName: string;
    platform?: string;
    totalSpend: number;
    totalLeads: number;
    bookedLeads: number;
    purchasedLeads: number;
    revenue: number;
    profit: number;
    cpl: number | null;
    costPerBooking: number | null;
    costPerPurchase: number | null;
  }>;
}

export function useLeads(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return useQuery({
    queryKey: ['leads', params],
    queryFn: () => apiClient<PaginatedResult<Lead>>(`/leads?${qs}`),
  });
}

export function useCustomers(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return useQuery({
    queryKey: ['customers', params],
    queryFn: () => apiClient<PaginatedResult<Customer>>(`/customers?${qs}`),
  });
}

export function useAppointmentsCalendar(view: 'day' | 'week' | 'month', date?: string) {
  const qs = new URLSearchParams({ view, ...(date && { date }) }).toString();
  return useQuery({
    queryKey: ['appointments', 'calendar', view, date],
    queryFn: () => apiClient<Appointment[]>(`/appointments/calendar?${qs}`),
  });
}

export function useFinanceDashboard(period: 'day' | 'week' | 'month') {
  return useQuery({
    queryKey: ['finance', 'dashboard', period],
    queryFn: () => apiClient<FinanceDashboard>(`/finance/dashboard?period=${period}`),
  });
}

export function useAutomationTemplates() {
  return useQuery({
    queryKey: ['automation', 'templates'],
    queryFn: () => apiClient<PaginatedResult<MessageTemplate>>('/automation/templates'),
  });
}

export function useEmployees() {
  return useQuery({
    queryKey: ['employees'],
    queryFn: () => apiClient<PaginatedResult<Employee>>('/employees'),
  });
}

export function useOrganization(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['organization'],
    enabled: options?.enabled ?? true,
    queryFn: () =>
      apiClient<{
        id: string;
        name: string;
        slug: string;
        phone?: string | null;
        email?: string | null;
        address?: string | null;
        _count?: {
          customers?: number;
          leads?: number;
          employees?: number;
          appointments?: number;
        };
      }>('/organizations/current'),
  });
}

export interface WorkspaceReadinessStep {
  key:
    | 'ACCOUNT_CREATED'
    | 'BUSINESS_PROFILE'
    | 'CHANNEL_CONNECTIONS'
    | 'KNOWLEDGE_BASE'
    | 'CUSTOMER_SYNC'
    | 'WORKFLOW_PREPARED_AND_APPROVED';
  order: number;
  titleVi: string;
  status: 'DONE' | 'PARTIAL' | 'MISSING';
  isBlockingForRun: boolean;
  summaryVi: string;
  missingItems: string[];
  actionLabelVi: string;
  actionHref: string;
  secondaryActions?: Array<{ labelVi: string; href: string }>;
}

export interface WorkspaceReadinessReport {
  version: string;
  organizationId: string;
  stages: {
    accountCreated: boolean;
    readyToRun: boolean;
    hasExecuted: boolean;
  };
  lifecycleLabelVi: string;
  policyGuarantees: {
    autoAcceptedTerms: false;
    autoGrantedPermissions: false;
    autoActivatedCampaigns: false;
    noWizardOrPopupRequired: true;
    menuChanged: false;
  };
  summary: {
    totalSteps: number;
    completedSteps: number;
    missingBlockingCount: number;
  };
  steps: WorkspaceReadinessStep[];
  missingSteps: WorkspaceReadinessStep[];
  blockingSteps: WorkspaceReadinessStep[];
  prefillFromEnterpriseData: {
    organizationName: string | null;
    organizationPhone: string | null;
    organizationAddress: string | null;
    targetArea: string | null;
    productName: string | null;
    productPrice: number | null;
  };
  warnings: string[];
}

export function useWorkspaceReadiness(enabled = true) {
  return useQuery({
    queryKey: ['organizations', 'readiness'],
    queryFn: () => apiClient<WorkspaceReadinessReport>('/organizations/readiness'),
    enabled,
  });
}

export interface VerticalTemplatePackPreview {
  catalogVersion: string;
  pack: {
    id: string;
    version: string;
    verticalCode: string;
    nameVi: string;
    targetSegmentVi: string;
    stages: Array<{ key: string; order: number; titleVi: string; summaryVi: string }>;
  };
  organizationId: string;
  policyGuarantees: {
    outboundDraftOnly: true;
    autoActivatedFlows: false;
    autoApprovedTemplates: false;
    crossTenantDataCopied: false;
  };
  capacityAssessmentVi: string;
  quotationPreview: {
    sourceOrganizationId: string;
    requiresPriceConfirmation: boolean;
    sourceNoteVi: string;
    items: Array<{
      serviceId: string;
      serviceName: string;
      priceVnd: number;
      durationMinutes: number;
      renderedLine: string;
    }>;
  };
  alreadyAppliedCurrentVersion: boolean;
  appliedVersions: string[];
}

export function useVerticalTemplates(enabled = true) {
  return useQuery({
    queryKey: ['organizations', 'vertical-templates'],
    queryFn: () =>
      apiClient<{
        organizationId: string;
        catalogVersion: string;
        packs: VerticalTemplatePackPreview[];
      }>('/organizations/vertical-templates'),
    enabled,
  });
}

export function useApplyVerticalTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (packId?: string) =>
      apiClient<{
        alreadyApplied: boolean;
        draftOnly: true;
        packId: string;
        version: string;
        created: {
          botId: string | null;
          knowledgeSourceId: string | null;
          templateIds: string[];
          flowIds: string[];
        };
      }>('/organizations/vertical-templates/apply', {
        method: 'POST',
        body: JSON.stringify({ packId }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['organizations', 'vertical-templates'] });
      void qc.invalidateQueries({ queryKey: ['organizations', 'readiness'] });
    },
  });
}

export function useAdCampaigns() {
  return useQuery({
    queryKey: ['marketing', 'ad-campaigns'],
    queryFn: () => apiClient<PaginatedResult<AdCampaign>>('/marketing/ad-campaigns'),
  });
}

export function useMarketingReports() {
  return useQuery({
    queryKey: ['marketing', 'reports'],
    queryFn: () => apiClient<MarketingReport>('/marketing/reports'),
  });
}
