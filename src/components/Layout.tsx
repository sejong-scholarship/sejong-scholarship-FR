import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import avatarUnverified from '../assets/avatar-unverified.png';
import avatarVerified from '../assets/avatar-verified.png';
import chevronDown from '../assets/icons/account-chevron-down.svg';
import calendarActive from '../assets/icons/tab-calendar-active.svg';
import calendarIcon from '../assets/icons/tab-calendar.svg';
import documentActive from '../assets/icons/tab-document-active.svg';
import documentIcon from '../assets/icons/tab-document.svg';
import userActive from '../assets/icons/tab-user-active.svg';
import userIcon from '../assets/icons/tab-user.svg';
import { useAuth } from '../auth/AuthContext';
import { AuthProvider } from '../auth/AuthProvider';
import { ContactEmail } from '../pages/legal/LegalParts';
import { ServerStatus } from './ServerStatus';

// 관리자 화면은 메뉴에 넣지 않는다. 주소(/admin)로 들어간다.
const navItems = [
  {
    to: '/',
    label: '공고',
    tab: '공고',
    icon: documentIcon,
    activeIcon: documentActive,
    // 공고 상세도 "공고" 메뉴에 속한다
    also: '/scholarships/',
  },
  {
    to: '/calendar',
    label: '마감 캘린더',
    tab: '캘린더',
    icon: calendarIcon,
    activeIcon: calendarActive,
  },
  {
    to: '/profile',
    label: '프로필',
    tab: '프로필',
    icon: userIcon,
    activeIcon: userActive,
    // 재학생 인증은 프로필을 쓰기 위한 앞 단계다
    also: '/verify-student',
  },
];

const accountButtonClass =
  'flex h-9 w-[84px] items-center justify-center rounded bg-brand text-[14px] font-bold text-white hover:bg-brand-dark';

/** 로그인·로그아웃 버튼과 인증 상태를 보여주는 고양이 */
function Account() {
  const { status, user, logout } = useAuth();
  const navigate = useNavigate();
  if (status === 'loading') return null;
  const verified = Boolean(user?.studentVerification);
  const my =
    status === 'anonymous'
      ? { to: '/login', label: '내 계정 (로그인 필요)' }
      : verified
        ? { to: '/profile', label: '내 프로필 (재학생 인증됨)' }
        : { to: '/verify-student', label: '재학생 인증 필요' };
  return (
    <div className="flex items-center gap-2 md:gap-3">
      {status === 'anonymous' ? (
        <Link to="/login" className={accountButtonClass}>
          로그인
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => void logout().then(() => navigate('/'))}
          className={accountButtonClass}
        >
          로그아웃
        </button>
      )}
      <Link
        to={my.to}
        aria-label={my.label}
        title={user ? `${user.email} · ${my.label}` : my.label}
        className="flex h-11 w-[60px] items-center justify-center gap-1"
      >
        <img
          src={verified ? avatarVerified : avatarUnverified}
          alt=""
          className="size-9 object-contain"
        />
        <img src={chevronDown} alt="" />
      </Link>
    </div>
  );
}

function useActive() {
  const { pathname } = useLocation();
  return (item: (typeof navItems)[number]) =>
    pathname === item.to ||
    (item.to !== '/' && pathname.startsWith(`${item.to}/`)) ||
    Boolean(item.also && pathname.startsWith(item.also));
}

export function Layout() {
  const isActive = useActive();
  return (
    <AuthProvider>
      <div className="flex min-h-dvh flex-col">
        <header className="border-b border-line bg-white px-4 md:px-6">
          <div className="mx-auto flex h-[60px] max-w-[1040px] items-center justify-between md:h-[76px]">
            <div className="flex items-center gap-8">
              <Link to="/" className="text-[17px] font-bold whitespace-nowrap">
                세종 장학 매칭
              </Link>
              <nav
                aria-label="주요 메뉴"
                className="hidden items-center gap-2 md:flex"
              >
                {navItems.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={isActive(item) ? 'page' : undefined}
                    className={`border-b-2 px-4 py-[9px] text-[15px] whitespace-nowrap ${
                      isActive(item)
                        ? 'border-brand font-bold text-brand'
                        : 'border-transparent font-medium hover:text-brand'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
            <Account />
          </div>
        </header>
        <main className="w-full flex-1">
          <Outlet />
        </main>
        <footer className="bg-ink px-4 py-5 md:px-6 md:py-7">
          <div className="mx-auto flex max-w-[1040px] flex-col gap-1.5 text-[12px] text-footer-sub">
            <p className="text-[14px] font-bold text-white">세종 장학 매칭</p>
            <p>
              판정은 참고용입니다. 최종 자격 여부는 담당 부서 또는 공고 원문에서
              확인하세요.
            </p>
            <p>
              세종대학교 학생이 만든 과제이며 학교의 공식 서비스가 아닙니다.
            </p>
            <p>
              문의: <ContactEmail />
            </p>
            <nav aria-label="약관" className="flex gap-4 text-white">
              <Link to="/terms" className="py-1.5 underline">
                이용약관
              </Link>
              <Link to="/privacy" className="py-1.5 font-bold underline">
                개인정보 처리방침
              </Link>
            </nav>
            <ServerStatus />
          </div>
        </footer>
        <nav
          aria-label="하단 메뉴"
          className="sticky bottom-0 z-10 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              aria-current={isActive(item) ? 'page' : undefined}
              className={`flex h-[63px] flex-1 flex-col items-center justify-center gap-1 text-[13px] ${
                isActive(item)
                  ? 'font-bold text-brand'
                  : 'font-medium text-muted'
              }`}
            >
              <img src={isActive(item) ? item.activeIcon : item.icon} alt="" />
              {item.tab}
            </Link>
          ))}
        </nav>
      </div>
    </AuthProvider>
  );
}
