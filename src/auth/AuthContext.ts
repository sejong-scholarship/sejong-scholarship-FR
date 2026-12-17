import { createContext, useContext } from 'react';
import type { Me } from '../api/auth';

export type AuthState = {
  /** loading: 앱 시작 시 refresh 시도 중 */
  status: 'loading' | 'anonymous' | 'authenticated';
  user: Me | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth는 AuthProvider 안에서만 쓸 수 있습니다');
  return value;
}
