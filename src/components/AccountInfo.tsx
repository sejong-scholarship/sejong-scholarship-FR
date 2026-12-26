import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';

/** 로그인한 계정과 탈퇴 링크 */
export function AccountInfo() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-3 text-[13px] text-muted">
      <span>로그인한 계정: {user.email}</span>
      <Link to="/withdraw" className="py-1.5 underline">
        회원 탈퇴
      </Link>
    </p>
  );
}
