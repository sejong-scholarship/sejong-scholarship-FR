import { startAdminSession } from '../admin/admin-session';
import type { CollectionRun, CollectionSchedule } from '../api/admin';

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
