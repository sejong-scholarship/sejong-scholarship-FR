import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { AdminKeyContext } from '../../admin/admin-key-context';
import {
  clearAdminKey,
  loadAdminKey,
  saveAdminKey,
} from '../../admin/admin-key';
import { adminKeys, checkAdminSession } from '../../api/admin';
import { ErrorState, LoadingState } from '../../components/status';
import { AdminKeyForm } from './AdminKeyForm';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'font-semibold underline' : 'hover:underline';

// PRD-003 관리자 영역 공통. 관리자 키(ADR-007 임시)를 확인한 뒤에만 하위 화면을 보여준다.
// 키가 틀리면 BE는 404를 준다 (일반 사용자에게는 관리자 API가 없는 것처럼).
export function AdminLayout() {
  const queryClient = useQueryClient();
  const [adminKey, setAdminKey] = useState<string | null>(() => loadAdminKey());

  const session = useQuery({
    queryKey: adminKeys.session,
    queryFn: async ({ signal }) => {
      const ok = await checkAdminSession(adminKey ?? '', signal);
      if (!ok) clearAdminKey();
      return ok;
    },
    enabled: adminKey !== null,
    staleTime: Infinity,
    retry: false,
  });

  const context = useMemo(
    () =>
      adminKey === null
        ? null
        : {
            adminKey,
            clearKey: () => {
              clearAdminKey();
              queryClient.removeQueries({ queryKey: adminKeys.all });
              setAdminKey(null);
            },
          },
    [adminKey, queryClient],
  );

  const onVerified = (key: string) => {
    saveAdminKey(key);
    queryClient.setQueryData(adminKeys.session, true);
    setAdminKey(key);
  };

  if (context === null) return <AdminKeyForm onVerified={onVerified} />;
  if (session.isPending) return <LoadingState label="관리자 키 확인 중…" />;
  if (session.isError) {
    return (
      <ErrorState
        message="관리자 키를 확인하지 못했습니다. 서버가 켜져 있는지 확인하세요."
        onRetry={() => void session.refetch()}
      />
    );
  }
  if (!session.data) {
    return (
      <AdminKeyForm
        onVerified={onVerified}
        initialError="저장된 관리자 키가 맞지 않습니다. 다시 입력해 주세요."
      />
    );
  }

  return (
    <AdminKeyContext value={context}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <nav aria-label="관리자 메뉴" className="flex gap-4 text-sm">
          <NavLink to="/admin" end className={linkClass}>
            관리자 홈
          </NavLink>
          <NavLink to="/admin/collection" className={linkClass}>
            수집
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
        <button
          type="button"
          onClick={context.clearKey}
          className="rounded border border-gray-300 px-2 py-0.5 text-xs hover:bg-gray-100"
        >
          키 지우기
        </button>
      </div>
      <Outlet />
    </AdminKeyContext>
  );
}
