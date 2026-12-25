import { ApiError, apiRequest } from './client';

// 관리자 로그인 (POST /admin/auth/login). 계정은 BE 환경변수로 정한다.
export type AdminLoginResult = {
  accessToken: string;
  /** 초 단위 */
  expiresIn: number;
  username: string;
};

export function loginAdmin(
  username: string,
  password: string,
): Promise<AdminLoginResult> {
  return apiRequest<AdminLoginResult>('POST', '/admin/auth/login', {
    body: { username, password },
  });
}

/** 로그인 실패를 화면에 보여줄 문장으로 바꾼다. */
export function loginErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 401)
      return err.message || '아이디 또는 비밀번호가 맞지 않습니다.';
    if (err.status === 429)
      return '로그인 시도가 너무 많습니다. 잠시 후 다시 시도하세요';
    if (err.status === 404)
      return '이 서버에는 관리자 로그인이 설정되어 있지 않습니다. 서버 설정을 확인하세요.';
  }
  return '서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.';
}
