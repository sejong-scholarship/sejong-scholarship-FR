import { useQueryClient } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import * as authApi from '../api/auth';
import { AuthContext, type AuthState } from './AuthContext';
import { onAuthLost } from './session';

/** 앱 시작 때 조용히 refresh를 시도하고, 이후 로그인 상태를 들고 있는다. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<Pick<AuthState, 'status' | 'user'>>({
    status: 'loading',
    user: null,
  });

  useEffect(() => {
    let cancelled = false;
    void authApi.restoreSession().then((user) => {
      if (cancelled) return;
      setState(
        user
          ? { status: 'authenticated', user }
          : { status: 'anonymous', user: null },
      );
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // 요청 중 refresh까지 실패하면 로그인 풀림
  useEffect(
    () =>
      onAuthLost(() => {
        queryClient.removeQueries({ queryKey: ['me'] });
        setState({ status: 'anonymous', user: null });
      }),
    [queryClient],
  );

  const login = useCallback(async (email: string, password: string) => {
    await authApi.login(email, password);
    const user = await authApi.fetchMe();
    setState({ status: 'authenticated', user });
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      queryClient.removeQueries({ queryKey: ['me'] });
      setState({ status: 'anonymous', user: null });
    }
  }, [queryClient]);

  const value = useMemo(
    () => ({ ...state, login, logout }),
    [state, login, logout],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}
