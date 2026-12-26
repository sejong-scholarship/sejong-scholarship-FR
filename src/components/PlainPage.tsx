import { Outlet } from 'react-router';

/** 배너가 없는 화면(관리자, 404)의 본문 여백 */
export function PlainPage() {
  return (
    <div className="mx-auto w-full max-w-[1040px] p-4 md:p-6">
      <Outlet />
    </div>
  );
}
