import { startAdminSession } from '../admin/admin-session';
import type { CollectionRun, CollectionSchedule } from '../api/admin';
import type {
  StructuringEstimate,
  StructuringRun,
  StructuringSummary,
} from '../api/structuring';

export const TEST_ADMIN_TOKEN = 'test-admin-token';
export const TEST_ADMIN_USERNAME = 'admin';

let seq = 0;

/** 가짜 수집 실행. 필요한 필드만 덮어쓴다. */
export function makeRun(overrides: Partial<CollectionRun> = {}): CollectionRun {
  seq += 1;
  return {
    id: `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`,
    source: 'sejong_board',
    trigger: 'manual',
    requestedBy: null,
    status: 'queued',
    options: {},
    cancelRequested: false,
    requestedAt: '2026-12-17T00:00:00.000Z',
    startedAt: null,
    finishedAt: null,
    heartbeatAt: null,
    workerId: null,
    progress: null,
    result: null,
    error: null,
    stale: false,
    ...overrides,
  };
}

export function makeSchedule(
  overrides: Partial<CollectionSchedule> = {},
): CollectionSchedule {
  return {
    source: 'sejong_board',
    enabled: true,
    times: ['07:00', '19:00'],
    options: {},
    lastEnqueuedAt: null,
    updatedAt: '2026-12-17T00:00:00.000Z',
    ...overrides,
  };
}

/** 관리자로 이미 로그인한 상태로 만든다. */
export function storeTestAdminSession() {
  startAdminSession(TEST_ADMIN_TOKEN, TEST_ADMIN_USERNAME, 28800);
}

let structuringSeq = 0;

/** 가짜 구조화 실행 (계약 ADR-012). 필요한 필드만 덮어쓴다. */
export function makeStructuringRun(
  overrides: Partial<StructuringRun> = {},
): StructuringRun {
  structuringSeq += 1;
  return {
    id: `11111111-0000-4000-8000-${String(structuringSeq).padStart(12, '0')}`,
    trigger: 'manual',
    requestedBy: 'admin',
    status: 'estimating',
    options: { limit: 50, batch: false, retryFailed: false },
    estimate: null,
    estimatedAt: null,
    approvedBy: null,
    approvedAt: null,
    cancelRequested: false,
    requestedAt: new Date().toISOString(),
    startedAt: null,
    finishedAt: null,
    heartbeatAt: null,
    workerId: null,
    progress: null,
    result: null,
    error: null,
    approveExpiresAt: null,
    ...overrides,
  };
}

export function makeEstimate(
  overrides: Partial<StructuringEstimate> = {},
): StructuringEstimate {
  return {
    targets: 238,
    excluded: 0,
    mode: 'sync',
    model: 'claude-haiku-5-5',
    inputTokens: 3160945,
    outputTokens: 833000,
    estCostUsd: 0.2683,
    worstCostUsd: 0.634,
    limitUsd: 2,
    allowed: true,
    mock: false,
    ...overrides,
  };
}

export function makeSummary(): StructuringSummary {
  return {
    notices: {
      collected: 12,
      failed: 3,
      published: 200,
      hidden: 15,
      structured: 0,
    },
    bySource: {
      sejong_board: { collected: 12, failed: 3, published: 150, hidden: 10 },
      kosaf_api: { collected: 0, failed: 0, published: 50, hidden: 5 },
    },
    totalCostUsd: 1.2345,
  };
}
