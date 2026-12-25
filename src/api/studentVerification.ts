import type { components } from './schema';
import { type Accepted, needsMailCheck } from './auth';
import { ApiError, apiRequest } from './client';

// 재학생 인증 STU-1~3 (docs tech/api/auth.md, PRD-008)
// 포털 비밀번호는 요청 본문에만 실리고 이 모듈 어디에도 보관·기록하지 않는다.

export type PortalVerified = components['schemas']['PortalVerifiedDto'];
export type PortalPrefill = components['schemas']['PortalPrefillDto'];

export const STUDENT_ID_PATTERN = /^\d{6,12}$/;
export const SJU_EMAIL_PATTERN = /^[^\s@]+@sju\.ac\.kr$/i;

/** STU-1. 학번·비밀번호는 호출한 쪽이 이 요청 직후 버린다. */
export function verifyByPortal(
  studentId: string,
  password: string,
): Promise<PortalVerified> {
  return apiRequest<PortalVerified>('POST', '/me/student-verification/portal', {
    auth: true,
    body: { studentId, password },
  });
}

/** STU-2 (202, 항상 같은 응답). 반환값이 false면 메일 확인 없이 인증이 끝났다. */
export async function requestSjuEmail(sjuEmail: string): Promise<boolean> {
  return needsMailCheck(
    await apiRequest<Accepted | undefined>(
      'POST',
      '/me/student-verification/email',
      { auth: true, body: { sjuEmail } },
    ),
  );
}

/** STU-3 (204) */
export function confirmSjuEmail(token: string): Promise<void> {
  return apiRequest<void>('POST', '/me/student-verification/email/confirm', {
    auth: true,
    body: { token },
  });
}

/** 재학생 인증 전이라 막힌 요청인지 (403 STUDENT_NOT_VERIFIED) */
export function isNotVerifiedError(err: unknown): boolean {
  return err instanceof ApiError && err.code === 'STUDENT_NOT_VERIFIED';
}

export type PortalFailure = {
  message: string;
  fallbackToEmail: boolean;
  /** 포털 계정 잠김 — 다시 시도 버튼을 막는다 */
  locked?: boolean;
};

/** 포털 인증 실패를 문구로. 서버 메시지는 그대로 보여주지 않는다. */
export function portalErrorMessage(err: unknown): PortalFailure {
  const code = (err as { code?: string } | null)?.code;
  const status = (err as { status?: number } | null)?.status;
  const plain = (message: string) => ({ message, fallbackToEmail: false });
  if (code === 'PORTAL_UNAVAILABLE' || status === 503)
    return {
      message: '포털 인증을 사용할 수 없습니다. 학교 메일 인증을 이용하세요.',
      fallbackToEmail: true,
    };
  if (code === 'PORTAL_ACCOUNT_LOCKED')
    return {
      message:
        '포털 계정이 잠겼습니다. 포털에서 비밀번호를 재설정한 뒤 다시 시도하세요. 지금은 학교 메일 인증을 이용할 수 있습니다.',
      fallbackToEmail: true,
      locked: true,
    };
  if (code === 'PORTAL_AUTH_FAILED')
    return plain(
      '포털 로그인에 실패했습니다. 학번과 비밀번호를 확인하세요. 여러 번 틀리면 포털 계정이 잠길 수 있습니다.',
    );
  if (code === 'NOT_ENROLLED')
    return plain(
      '재학 또는 휴학 상태가 아니어서 인증할 수 없습니다 (졸업·제적 등).',
    );
  if (code === 'STUDENT_ID_IN_USE')
    return plain('이미 인증된 학번입니다. 다른 계정에서 사용 중입니다.');
  if (status === 429 || code === 'RATE_LIMITED')
    return plain(
      '포털 계정 잠금을 막기 위한 제한으로 잠시 후 다시 시도해 주세요. 급하면 학교 메일 인증을 이용하세요.',
    );
  if (code === 'VALIDATION_FAILED')
    return plain('학번은 숫자 6~12자리로 입력하세요.');
  return plain('인증하지 못했습니다. 잠시 후 다시 시도해 주세요.');
}

export function emailRequestErrorMessage(err: unknown): string {
  const code = (err as { code?: string } | null)?.code;
  const status = (err as { status?: number } | null)?.status;
  if (status === 429 || code === 'RATE_LIMITED')
    return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
  if (code === 'VALIDATION_FAILED')
    return '@sju.ac.kr 주소만 사용할 수 있습니다.';
  return '메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.';
}

export function emailConfirmErrorMessage(err: unknown): string {
  const code = (err as { code?: string } | null)?.code;
  if (code === 'TOKEN_INVALID')
    return '인증 링크가 만료되었거나 이미 사용되었습니다. 인증 메일을 다시 받아 주세요.';
  if (code === 'SJU_EMAIL_IN_USE')
    return '이미 다른 계정이 인증한 학교 메일입니다.';
  return '인증하지 못했습니다. 잠시 후 다시 시도해 주세요.';
}
