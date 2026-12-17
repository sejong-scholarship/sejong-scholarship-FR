import { NavLink, Outlet } from 'react-router';
import { ServerStatus } from './ServerStatus';

const navItems = [
  { to: '/', label: '맞춤 공고', end: true },
  { to: '/calendar', label: '마감 캘린더', end: false },
  { to: '/profile', label: '프로필', end: false },
  { to: '/admin', label: '관리자', end: false },
];

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'font-semibold underline' : 'hover:underline';

export function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-gray-200">
        <nav
          aria-label="주요 메뉴"
          className="mx-auto flex max-w-4xl gap-4 p-4"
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
        </nav>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 p-4">
        <Outlet />
      </main>
      <footer className="border-t border-gray-200 p-4 text-center text-xs text-gray-500">
        <ServerStatus />
      </footer>
    </div>
  );
}
