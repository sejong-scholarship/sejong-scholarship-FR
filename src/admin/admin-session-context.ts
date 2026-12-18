import { createContext, useContext } from 'react';

type AdminSessionContextValue = {
  /** 로그인한 관리자 */
  username: string;
  /** 관리자 API에 붙일 access token */
  accessToken: string;
  /** 세션을 지우고 로그인 화면으로 돌아간다 */
  logout: () => void;
};

export const AdminSessionContext =
  createContext<AdminSessionContextValue | null>(null);

/** AdminLayout 아래에서만 쓴다. 로그인이 확인된 뒤에만 자식이 렌더된다. */
export function useAdminSession(): AdminSessionContextValue {
  const value = useContext(AdminSessionContext);
  if (!value)
    throw new Error('useAdminSession은 AdminLayout 안에서만 쓸 수 있습니다');
  return value;
}
