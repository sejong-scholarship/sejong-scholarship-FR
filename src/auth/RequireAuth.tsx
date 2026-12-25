import { Navigate, Outlet, useLocation } from 'react-router';
import { LoadingState } from '../components/status';
import { useAuth } from './AuthContext';

/** 로그인이 필요한 라우트 묶음. 로그인 전이면 /login으로 보낸다. */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <LoadingState label="로그인 확인 중…" />;
  if (status === 'anonymous')
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  return <Outlet />;
}
