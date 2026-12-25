import { NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { AuthProvider } from '../auth/AuthProvider';
import { ServerStatus } from './ServerStatus';

const navItems = [
  { to: '/', label: '공고', end: true },
  { to: '/calendar', label: '마감 캘린더', end: false },
  { to: '/profile', label: '프로필', end: false },
  { to: '/admin', label: '관리자', end: false },
];

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'font-semibold underline' : 'hover:underline';

function AuthNav() {
  const { status, user, logout } = useAuth();
  const navigate = useNavigate();
  if (status === 'loading') return null;
  if (status === 'anonymous') {
    return (
      <div className="ml-auto flex gap-3 text-sm">
        <NavLink to="/login" className={linkClass}>
          로그인
        </NavLink>
        <NavLink to="/signup" className={linkClass}>
          회원가입
        </NavLink>
      </div>
    );
  }
  return (
    <div className="ml-auto flex items-center gap-3 text-sm">
      <span aria-label="로그인한 계정">{user?.email}</span>
      <NavLink
        to="/verify-student"
        className={
          user?.studentVerification
            ? 'rounded bg-green-100 px-2 py-0.5 text-green-900'
            : 'rounded bg-amber-100 px-2 py-0.5 text-amber-900'
        }
      >
        {user?.studentVerification ? '재학생 인증됨' : '재학생 인증 필요'}
      </NavLink>
      <button
        type="button"
        onClick={() => void logout().then(() => navigate('/'))}
        className="rounded border border-gray-300 px-2 py-0.5 hover:bg-gray-100"
      >
        로그아웃
      </button>
    </div>
  );
}

export function Layout() {
  return (
    <AuthProvider>
      <div className="flex min-h-screen flex-col">
        <header className="border-b border-gray-200">
          <nav
            aria-label="주요 메뉴"
            className="mx-auto flex max-w-4xl flex-wrap items-center gap-4 p-4"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={linkClass}
              >
                {item.label}
              </NavLink>
            ))}
            <AuthNav />
          </nav>
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 p-4">
          <Outlet />
        </main>
        <footer className="border-t border-gray-200 p-4 text-center text-xs text-gray-500">
          <ServerStatus />
        </footer>
      </div>
    </AuthProvider>
  );
}
