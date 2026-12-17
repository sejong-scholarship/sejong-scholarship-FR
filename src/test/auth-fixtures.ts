import { json } from './mock-api';

export const USER = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'student@sju.ac.kr',
  createdAt: '2026-12-17T00:00:00.000Z',
};

/** 로그인된 상태로 시작하는 BE 핸들러 (refresh 성공 + /me) */
export function loggedInHandlers() {
  return {
    'POST /auth/refresh': () =>
      json(200, { accessToken: 'tok-1', expiresIn: 900 }),
    'GET /me': () => json(200, USER),
  };
}
