import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './AuthContext';

/** 재학생 인증이 필요한 라우트 묶음 (RequireAuth 안쪽). 미인증이면 /verify-student로 안내한다. */
export function RequireVerified() {
  const { user } = useAuth();
  const location = useLocation();
  if (!user?.studentVerification)
    return (
      <Navigate
        to="/verify-student"
        replace
        state={{ from: location.pathname, needed: true }}
      />
    );
  return <Outlet />;
}
