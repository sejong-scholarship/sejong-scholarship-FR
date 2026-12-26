import { createContext, useContext } from 'react';
import type { Me } from '../api/auth';

export type AuthState = {
  /** loading: 앱 시작 시 refresh 시도 중 */
  status: 'loading' | 'anonymous' | 'authenticated';
  user: Me | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  /** 탈퇴. 성공하면 로그인이 풀리기 직전에 onDone을 부른다. */
  withdraw: (password: string, onDone: () => void) => Promise<void>;
  /** /me를 다시 읽어 재학생 인증 상태 등을 갱신한다 */
  refreshUser: () => Promise<void>;
};

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth는 AuthProvider 안에서만 쓸 수 있습니다');
  return value;
}
