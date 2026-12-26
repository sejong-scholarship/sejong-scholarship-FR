import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router';
import {
  endAdminSession,
  expireAdminSession,
  getAdminSessionState,
  isSessionValid,
  subscribeAdminSession,
} from '../../admin/admin-session';
import { AdminSessionContext } from '../../admin/admin-session-context';
import { adminKeys } from '../../api/admin';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'font-semibold underline' : 'hover:underline';

// PRD-003 관리자 영역 공통. 로그인 세션이 있을 때만 하위 화면을 보여주고,
// 없거나 만료되면 /admin/login?next=<지금 경로>로 보낸다.
export function AdminLayout() {
  const queryClient = useQueryClient();
  const location = useLocation();
  const { session } = useSyncExternalStore(
    subscribeAdminSession,
    getAdminSessionState,
  );
  const valid = isSessionValid(session);
  const expiresAt = session?.expiresAt;

  // 만료 시각이 되면 세션을 푼다
  useEffect(() => {
    if (expiresAt === undefined) return;
    const timer = setTimeout(
      () => expireAdminSession(),
      Math.max(0, expiresAt - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [expiresAt]);

  // 세션이 없어지면 관리자 데이터 캐시를 비운다
  useEffect(() => {
    if (!valid) queryClient.removeQueries({ queryKey: adminKeys.all });
  }, [valid, queryClient]);

  const context = useMemo(
    () =>
      session && valid
        ? {
            username: session.username,
            accessToken: session.accessToken,
            logout: endAdminSession,
          }
        : null,
    [session, valid],
  );

  if (!context) {
    const next = `${location.pathname}${location.search}${location.hash}`;
    return (
      <Navigate to={`/admin/login?${new URLSearchParams({ next })}`} replace />
    );
  }

  return (
    <AdminSessionContext value={context}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <nav
          aria-label="관리자 메뉴"
          className="flex flex-wrap gap-x-4 gap-y-1 text-sm whitespace-nowrap"
        >
          <NavLink to="/admin" end className={linkClass}>
            관리자 홈
          </NavLink>
          <NavLink to="/admin/collection" className={linkClass}>
            수집
          </NavLink>
          <NavLink to="/admin/structuring" className={linkClass}>
            구조화
          </NavLink>
          <NavLink to="/admin/scholarships/new" className={linkClass}>
            공고 수동 등록
          </NavLink>
          <NavLink to="/admin/review" className={linkClass}>
            검수 목록
          </NavLink>
          <NavLink to="/admin/labeling" className={linkClass}>
            정답셋 라벨링
          </NavLink>
        </nav>
        <div className="flex items-center gap-2 text-sm">
          <span aria-label="로그인한 관리자" className="text-gray-700">
            {context.username}
          </span>
          <button
            type="button"
            onClick={context.logout}
            className="rounded border border-gray-300 px-2 py-0.5 text-xs hover:bg-gray-100"
          >
            로그아웃
          </button>
        </div>
      </div>
      <Outlet />
    </AdminSessionContext>
  );
}
