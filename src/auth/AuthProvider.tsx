import { useQueryClient } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import * as authApi from '../api/auth';
import { AuthContext, type AuthState } from './AuthContext';
import { clearClientOnly } from '../profile/client-only';
import { onAuthLost } from './session';

/** 앱 시작 때 조용히 refresh를 시도하고, 이후 로그인 상태를 들고 있는다. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<Pick<AuthState, 'status' | 'user'>>({
    status: 'loading',
    user: null,
  });

  // 로그아웃·인증 상실 때 지울 사용자 키를 알기 위해 최신 사용자 id를 들고 있는다
  const userIdRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    userIdRef.current = state.user?.id;
  }, [state.user]);
  const forgetUser = useCallback(() => {
    if (userIdRef.current) clearClientOnly(userIdRef.current);
  }, []);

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
        forgetUser();
        queryClient.removeQueries({ queryKey: ['me'] });
        setState({ status: 'anonymous', user: null });
      }),
    [queryClient, forgetUser],
  );

  const login = useCallback(async (email: string, password: string) => {
    await authApi.login(email, password);
    const user = await authApi.fetchMe();
    setState({ status: 'authenticated', user });
  }, []);

  const refreshUser = useCallback(async () => {
    const user = await authApi.fetchMe();
    setState({ status: 'authenticated', user });
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      forgetUser();
      queryClient.removeQueries({ queryKey: ['me'] });
      setState({ status: 'anonymous', user: null });
    }
  }, [queryClient, forgetUser]);

  const withdraw = useCallback(
    async (password: string, onDone: () => void) => {
      await authApi.withdraw(password);
      onDone();
      forgetUser();
      queryClient.removeQueries({ queryKey: ['me'] });
      setState({ status: 'anonymous', user: null });
    },
    [queryClient, forgetUser],
  );

  const value = useMemo(
    () => ({ ...state, login, logout, withdraw, refreshUser }),
    [state, login, logout, withdraw, refreshUser],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}
