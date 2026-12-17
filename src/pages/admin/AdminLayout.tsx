import { NavLink, Outlet } from 'react-router';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'font-semibold underline' : 'hover:underline';

// PRD-003 관리자 영역 공통. 권한 확인은 BE 인증이 생기면 붙인다 (비관리자는 404).
export function AdminLayout() {
  return (
    <div>
      <nav aria-label="관리자 메뉴" className="mb-4 flex gap-4 text-sm">
        <NavLink to="/admin" end className={linkClass}>
          관리자 홈
        </NavLink>
        <NavLink to="/admin/scholarships/new" className={linkClass}>
          공고 수동 등록
        </NavLink>
        <NavLink to="/admin/review" className={linkClass}>
          검수 목록
        </NavLink>
      </nav>
      <Outlet />
    </div>
  );
}
