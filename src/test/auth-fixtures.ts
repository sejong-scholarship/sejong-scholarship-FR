import { markSession } from '../auth/session';
import { json } from './mock-api';

export const USER = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'student@sju.ac.kr',
  createdAt: '2026-12-17T00:00:00.000Z',
  studentVerification: {
    method: 'sju_email' as const,
    verifiedAt: '2026-12-17T00:00:00.000Z',
  },
};

/** 재학생 인증 전 계정 */
export const UNVERIFIED_USER = { ...USER, studentVerification: null };

/** 로그인했지만 재학생 인증 전인 상태의 BE 핸들러 */
export function unverifiedHandlers() {
  return {
    ...loggedInHandlers(),
    'GET /me': () => json(200, UNVERIFIED_USER),
  };
}

/** 로그인된 상태로 시작하는 BE 핸들러 (refresh 성공 + /me) */
export function loggedInHandlers() {
  markSession(); // 로그인 흔적이 있어야 앱 시작 때 refresh를 시도한다
  return {
    'POST /auth/refresh': () =>
      json(200, { accessToken: 'tok-1', expiresIn: 900 }),
    'GET /me': () => json(200, USER),
  };
}
