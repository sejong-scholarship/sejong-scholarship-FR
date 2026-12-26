import type { components } from './schema';
import { apiRequest, refreshAccessToken } from './client';
import { endSession, hasSessionFlag, startSession } from '../auth/session';

// 학생 인증 API (docs tech/api/auth.md, AUTH-1~6 · ME-1)

export type Me = components['schemas']['MeDto'];

export const MIN_PASSWORD_LENGTH = 10;
export const MAX_PASSWORD_BYTES = 72;
/** 메일 인증(AUTH-2)에서 받는 비밀번호의 최대 길이 */
export const MAX_VERIFY_PASSWORD_LENGTH = 200;

export type Accepted = components['schemas']['AcceptedDto'];

/** 메일 링크 확인이 필요한지. BE가 메일 인증을 껐을 때만 false (값이 없으면 필요한 것으로 본다). */
export function needsMailCheck(res: Accepted | undefined): boolean {
  return res?.verificationRequired !== false;
}

/** 가입. 반환값이 false면 메일 확인 없이 바로 로그인할 수 있다. */
export async function signup(
  email: string,
  password: string,
): Promise<boolean> {
  return needsMailCheck(
    await apiRequest<Accepted | undefined>('POST', '/auth/signup', {
      body: { email, password },
    }),
  );
}

/** 메일 링크 인증. password는 가입할 때 정한 비밀번호. */
export function verifyEmail(token: string, password: string): Promise<void> {
  return apiRequest<void>('POST', '/auth/verify-email', {
    body: { token, password },
  });
}

export function resendVerification(email: string): Promise<void> {
  return apiRequest<void>('POST', '/auth/resend-verification', {
    body: { email },
  });
}

/** 로그인. access token은 메모리에만 둔다 (refresh 쿠키는 BE가 심는다). */
export async function login(email: string, password: string): Promise<void> {
  const res = await apiRequest<components['schemas']['AccessTokenDto']>(
    'POST',
    '/auth/login',
    { body: { email, password } },
  );
  startSession(res.accessToken);
}

export async function logout(): Promise<void> {
  try {
    await apiRequest<void>('POST', '/auth/logout');
  } finally {
    endSession();
  }
}

/** 탈퇴 (ME-4). 비밀번호가 틀리면 401 INVALID_CREDENTIALS. */
export async function withdraw(password: string): Promise<void> {
  await apiRequest<void>('DELETE', '/me', { auth: true, body: { password } });
  endSession();
}

export function fetchMe(): Promise<Me> {
  return apiRequest<Me>('GET', '/me', { auth: true });
}

/** 앱 시작 때 조용히 로그인 복원. 실패하면 null. */
export async function restoreSession(): Promise<Me | null> {
  // 로그인한 적이 없는 브라우저는 refresh를 부르지 않는다
  if (!hasSessionFlag()) return null;
  const token = await refreshAccessToken();
  if (!token) return null;
  try {
    return await fetchMe();
  } catch {
    return null;
  }
}

/** 에러를 사용자 문구로 바꾼다. */
export function authErrorMessage(err: unknown, fallback: string): string {
  const code = (err as { code?: string } | null)?.code;
  const status = (err as { status?: number } | null)?.status;
  if (status === 429 || code === 'RATE_LIMITED')
    return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
  if (code === 'INVALID_CREDENTIALS')
    return '이메일 또는 비밀번호가 맞지 않습니다.';
  if (code === 'TOKEN_INVALID')
    return '인증 링크가 만료되었거나 이미 사용되었습니다.';
  if (code === 'PASSWORD_MISMATCH') return '가입할 때 정한 비밀번호와 다릅니다';
  if (
    code === 'VALIDATION_FAILED' &&
    typeof (err as Error).message === 'string'
  )
    return (err as Error).message;
  return fallback;
}
