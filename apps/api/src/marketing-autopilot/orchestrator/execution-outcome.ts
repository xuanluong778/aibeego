/** Detailed execution truth; legacy API/DB status values remain unchanged. */
export type ExecutionState =
  | 'DRAFT'
  | 'AWAITING_APPROVAL'
  | 'QUEUED'
  | 'PROCESSING'
  | 'ACCEPTED'
  | 'COMPLETED'
  | 'FAILED'
  | 'BLOCKED'
  | 'DEFERRED'
  | 'UNSUPPORTED'
  | 'UNKNOWN';

export type ActionOutcome = {
  executionState: ExecutionState;
  reasonCode: string;
  message: string;
  after: Record<string, unknown>;
};

/** Bounded error/log text: never persist raw provider URLs, credentials or contact details. */
export function safeExecutionText(value: unknown): string {
  return String(value ?? '')
    .replace(/\b(?:https?|postgres(?:ql)?|rediss?):\/\/[^\s"'<>]+/gi, '[url redacted]')
    .replace(/\b(?:Bearer|Basic)\s+[A-Za-z0-9+/_.=-]+/gi, '[authorization redacted]')
    .replace(
      /((?:["']?)(?:access[_-]?token|refresh[_-]?token|api[_-]?key|client[_-]?secret|password|authorization|cookie|credential|psid|externalUserId)(?:["']?)\s*[:=]\s*)("[^"\r\n]*"|'[^'\r\n]*'|[^\s,;}]+)/gi,
      '$1[redacted]',
    )
    .replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '[jwt redacted]')
    .replace(/\b(?:sk-[A-Za-z0-9_-]{12,}|EAA[A-Za-z0-9]{20,})\b/g, '[credential redacted]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email redacted]')
    .replace(/(?<![\w-])\+?\d[\d .()-]{7,}\d(?![\w-])/g, '[phone redacted]')
    .slice(0, 500);
}

export function safeExecutionData(value: unknown): unknown {
  if (typeof value === 'string') return safeExecutionText(value);
  if (Array.isArray(value)) return value.map(safeExecutionData);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      /token|secret|password|authorization|cookie|credential|psid|externalUserId|email|phone/i.test(
        key,
      )
        ? '[redacted]'
        : safeExecutionData(item),
    ]),
  );
}

export type ExecutionReceipt = {
  version: 1;
  operationId: string;
  organizationId: string;
  missionId: string;
  approvalId: string;
  approvalVersion?: number;
  assetId: string;
  action: string;
  executionState: ExecutionState;
  reasonCode: string;
  startedAt: string;
  observedAt: string;
  source: 'LOCAL_STATE' | 'DOMAIN_QUEUE' | 'SCHEDULE' | 'PROVIDER_RECEIPT' | 'NONE';
  recordId?: string;
  externalReferenceId?: string;
};

/** No provider/job id is invented for local drafts, scheduling or activation. */
export function executionReceipt(
  identity: Omit<
    ExecutionReceipt,
    | 'version'
    | 'executionState'
    | 'reasonCode'
    | 'observedAt'
    | 'source'
    | 'recordId'
    | 'externalReferenceId'
  >,
  outcome: ActionOutcome,
): ExecutionReceipt {
  const source: ExecutionReceipt['source'] =
    outcome.reasonCode === 'PROVIDER_RECEIPT_CONFIRMED'
      ? 'PROVIDER_RECEIPT'
      : outcome.reasonCode === 'LOCAL_STATE_CONFIRMED'
        ? 'LOCAL_STATE'
        : outcome.reasonCode === 'SCHEDULE_CONFIRMED'
          ? 'SCHEDULE'
          : outcome.reasonCode === 'PLANNER_QUEUED'
            ? 'DOMAIN_QUEUE'
            : 'NONE';
  const extRef =
    source === 'PROVIDER_RECEIPT' && typeof outcome.after.facebookPostId === 'string'
      ? outcome.after.facebookPostId
      : undefined;
  return {
    ...identity,
    version: 1,
    executionState: outcome.executionState,
    reasonCode: outcome.reasonCode,
    observedAt: new Date().toISOString(),
    source,
    ...(source !== 'NONE' && typeof outcome.after.id === 'string'
      ? { recordId: outcome.after.id }
      : {}),
    ...(extRef ? { externalReferenceId: extRef } : {}),
  };
}

export type MissionOverallOutcome =
  | 'COMPLETED'
  | 'PARTIAL_FAILURE'
  | 'PARTIAL_BLOCKED'
  | 'PARTIAL_UNKNOWN'
  | 'QUEUED'
  | 'BLOCKED'
  | 'FAILED'
  | 'UNKNOWN'
  | 'STOPPED'
  | 'APPROVED';

export type MissionExecutionOutcomeSummary = {
  outcomeStatus: MissionOverallOutcome;
  completedCount: number;
  queuedCount: number;
  blockedCount: number;
  failedCount: number;
  unknownCount: number;
  stoppedCount: number;
  unsupportedCount: number;
  skippedCount: number;
  partialFailure: boolean;
  irreversibleActions: Array<{
    module: string;
    entityType: string;
    entityId: string;
    action: string | null;
    reason: string;
  }>;
  rollbackPolicy: {
    canUndoDispatchedOutbound: false;
    irreversibleChannels: string[];
    note: string;
  };
};

export function isAutoPostLiveExecutionPermitted(
  env: Record<string, string | undefined> = typeof process !== 'undefined' ? process.env : {},
): boolean {
  const nodeEnv = String(env.NODE_ENV ?? '').toLowerCase();
  if (nodeEnv === 'production') {
    return env.AUTOPILOT_LIVE_FACEBOOK_PUBLISH === 'true';
  }
  return true;
}

export function dependencyPhaseForAsset(asset: { module: string; entityType: string }): number {
  const et = asset.entityType.toLowerCase();
  const mod = asset.module.toUpperCase();
  if (et === 'chatbot_bot' || mod === 'CHATBOT') return 0;
  if (et === 'funnel_recommendation' || et === 'funnel_scoring_config' || mod === 'FUNNEL')
    return 1;
  if (et === 'automation_flow' || mod === 'AUTOMATION') return 2;
  if (et === 'auto_post' || et === 'content_teleprompter_source' || mod === 'CONTENT') return 3;
  if (
    et === 'email_campaign' ||
    et === 'messaging_campaign' ||
    mod === 'EMAIL' ||
    mod === 'ZALO' ||
    mod === 'CAMPAIGN'
  )
    return 4;
  if (et === 'ad_draft' || mod === 'ADS') return 5;
  return 6;
}

export function sortAssetsByDependencyOrder<T extends { module: string; entityType: string }>(
  assets: readonly T[],
): T[] {
  return assets
    .map((item, idx) => ({ item, idx, phase: dependencyPhaseForAsset(item) }))
    .sort((a, b) => (a.phase !== b.phase ? a.phase - b.phase : a.idx - b.idx))
    .map((x) => x.item);
}

export function findBlockingDependencyFailure(input: {
  asset: { module: string; entityType: string; entityId: string; metadataJson?: unknown };
  priorOutcomes: Map<
    string,
    {
      phase: number;
      module: string;
      entityType: string;
      entityId: string;
      executionState?: ExecutionState;
      result: string;
      reasonCode?: string;
    }
  >;
}): { depKey: string; message: string } | null {
  const meta =
    input.asset.metadataJson && typeof input.asset.metadataJson === 'object'
      ? (input.asset.metadataJson as Record<string, unknown>)
      : {};
  const explicitDep =
    typeof meta.dependsOnEntityKey === 'string' && meta.dependsOnEntityKey.trim()
      ? meta.dependsOnEntityKey.trim()
      : null;

  if (explicitDep) {
    const dep = input.priorOutcomes.get(explicitDep);
    if (!dep || (dep.executionState !== 'COMPLETED' && dep.executionState !== 'QUEUED')) {
      return {
        depKey: explicitDep,
        message: `Bước phụ thuộc bắt buộc (${explicitDep}) chưa hoàn tất (${dep?.executionState ?? dep?.result ?? 'MISSING'}), dừng bước hiện tại.`,
      };
    }
  }

  const currentPhase = dependencyPhaseForAsset(input.asset);
  if (currentPhase >= 3) {
    for (const [depKey, dep] of input.priorOutcomes.entries()) {
      if (dep.phase >= currentPhase) continue;
      const isCorePrereq = dep.entityType === 'chatbot_bot' || dep.entityType === 'automation_flow';
      if (!isCorePrereq) continue;
      const isHardFailure =
        dep.executionState === 'FAILED' ||
        dep.executionState === 'UNKNOWN' ||
        dep.result === 'BLOCKED_PERMISSION' ||
        dep.result === 'BLOCKED_APPROVAL' ||
        dep.reasonCode === 'ENTITY_UNAVAILABLE' ||
        dep.reasonCode === 'DEPENDENCY_FAILED';
      if (isHardFailure) {
        return {
          depKey,
          message: `Bước nền (${depKey}) gặp lỗi/chặn (${dep.reasonCode ?? dep.executionState ?? dep.result}), không thực hiện bước phụ thuộc.`,
        };
      }
    }
  }

  return null;
}

export function summarizeMissionExecutionOutcome(input: {
  executed: number;
  blocked: number;
  failed: number;
  skipped: number;
  queued?: number;
  unsupported?: number;
  unknown?: number;
  stopped?: number;
  actions?: Array<{
    module: string;
    entityType: string;
    entityId: string;
    action: string | null;
    result: string;
    executionState?: ExecutionState;
    reasonCode?: string;
  }>;
}): MissionExecutionOutcomeSummary {
  const actions = input.actions ?? [];
  const completedCount = actions.length
    ? actions.filter((a) => a.executionState === 'COMPLETED').length
    : input.executed;
  const queuedCount = actions.length
    ? actions.filter(
        (a) =>
          a.executionState === 'QUEUED' ||
          a.executionState === 'PROCESSING' ||
          a.executionState === 'ACCEPTED',
      ).length
    : (input.queued ?? 0);
  const stoppedCount = actions.length
    ? actions.filter((a) => a.reasonCode === 'STOPPED_BEFORE_EXECUTION').length
    : (input.stopped ?? 0);
  const unknownCount = actions.length
    ? actions.filter((a) => a.executionState === 'UNKNOWN').length
    : (input.unknown ?? 0);
  const failedCount = actions.length
    ? actions.filter((a) => a.executionState === 'FAILED').length
    : Math.max(0, input.failed - (input.unknown ?? 0));
  const blockedCount = actions.length
    ? actions.filter(
        (a) =>
          (a.executionState === 'BLOCKED' || a.result?.startsWith('BLOCKED_')) &&
          a.reasonCode !== 'STOPPED_BEFORE_EXECUTION',
      ).length
    : input.blocked;
  const unsupportedCount = actions.length
    ? actions.filter((a) => a.executionState === 'UNSUPPORTED').length
    : (input.unsupported ?? 0);
  const hasWork = completedCount > 0 || queuedCount > 0;

  let outcomeStatus: MissionOverallOutcome = 'APPROVED';
  if (stoppedCount > 0 && !failedCount && !unknownCount) {
    outcomeStatus = 'STOPPED';
  } else if (hasWork && unknownCount > 0) {
    outcomeStatus = 'PARTIAL_UNKNOWN';
  } else if (hasWork && failedCount > 0) {
    outcomeStatus = 'PARTIAL_FAILURE';
  } else if (hasWork && blockedCount > 0) {
    outcomeStatus = 'PARTIAL_BLOCKED';
  } else if (!hasWork && unknownCount > 0) {
    outcomeStatus = 'UNKNOWN';
  } else if (!hasWork && failedCount > 0) {
    outcomeStatus = 'FAILED';
  } else if (!hasWork && blockedCount > 0) {
    outcomeStatus = 'BLOCKED';
  } else if (queuedCount > 0) {
    outcomeStatus = 'QUEUED';
  } else if (completedCount > 0) {
    outcomeStatus = 'COMPLETED';
  }

  const irreversibleActions = (input.actions ?? [])
    .filter((a) => {
      if (a.executionState !== 'COMPLETED' && a.executionState !== 'QUEUED') return false;
      return (
        a.reasonCode === 'PROVIDER_RECEIPT_CONFIRMED' ||
        a.action === 'SEND_EMAIL' ||
        a.action === 'SEND_ZALO'
      );
    })
    .map((a) => ({
      module: a.module,
      entityType: a.entityType,
      entityId: a.entityId,
      action: a.action,
      reason: 'Đã gửi/xuất bản sang nền tảng ngoài; không thể hoàn tác tự động.',
    }));

  return {
    outcomeStatus,
    completedCount,
    queuedCount,
    blockedCount,
    failedCount,
    unknownCount,
    stoppedCount,
    unsupportedCount,
    skippedCount: input.skipped,
    partialFailure:
      hasWork && (failedCount > 0 || blockedCount > 0 || unknownCount > 0 || stoppedCount > 0),
    irreversibleActions,
    rollbackPolicy: {
      canUndoDispatchedOutbound: false,
      irreversibleChannels: ['EMAIL', 'ZALO', 'MESSENGER', 'PUBLISHED_FACEBOOK_POST'],
      note: 'Không tuyên bố hoàn tác email/tin đã gửi hoặc bài Facebook đã xuất bản; chỉ dừng được các bước chưa chạy hoặc lịch chưa phát.',
    },
  };
}

export function actionOutcome(
  executionState: ExecutionState,
  reasonCode: string,
  message: string,
  after: Record<string, unknown> = {},
): ActionOutcome {
  return { executionState, reasonCode, message, after };
}

export function legacyExecutionResult(state: ExecutionState): string {
  switch (state) {
    case 'COMPLETED':
      return 'EXECUTED';
    case 'QUEUED':
    case 'PROCESSING':
    case 'ACCEPTED':
      return 'PASSED';
    case 'AWAITING_APPROVAL':
      return 'BLOCKED_APPROVAL';
    case 'BLOCKED':
      return 'BLOCKED_INTEGRATION';
    case 'FAILED':
    case 'UNKNOWN':
      return 'FAILED';
    default:
      return 'SKIPPED';
  }
}

export function legacyAssetStatus(state: ExecutionState): string {
  switch (state) {
    case 'DRAFT':
      return 'DRAFT';
    case 'DEFERRED':
      return 'APPROVED';
    case 'QUEUED':
      return 'QUEUED';
    case 'PROCESSING':
    case 'ACCEPTED':
      return 'RUNNING';
    default:
      return legacyExecutionResult(state);
  }
}

export function executionApprovalRunStatus(
  result: {
    executed: number;
    blocked: number;
    failed: number;
    skipped: number;
    queued?: number;
    unsupported?: number;
    unknown?: number;
  } | null,
): 'FAILED' | 'QUEUED' | 'APPROVED' | 'COMPLETED' {
  if (!result || result.failed || result.blocked || result.unsupported || result.unknown)
    return 'FAILED';
  if (result.queued) return 'QUEUED';
  if (!result.executed || result.skipped) return 'APPROVED';
  return 'COMPLETED';
}
