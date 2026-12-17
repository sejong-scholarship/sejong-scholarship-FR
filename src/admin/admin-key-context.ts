import { createContext, useContext } from 'react';

type AdminKeyContextValue = {
  /** 확인된 관리자 키 */
  adminKey: string;
  /** 키를 지우고 입력 화면으로 돌아간다 */
  clearKey: () => void;
};

export const AdminKeyContext = createContext<AdminKeyContextValue | null>(null);

/** AdminLayout 아래에서만 쓴다. 키 확인이 끝난 뒤에만 자식이 렌더된다. */
export function useAdminKey(): AdminKeyContextValue {
  const value = useContext(AdminKeyContext);
  if (!value)
    throw new Error('useAdminKey는 AdminLayout 안에서만 쓸 수 있습니다');
  return value;
}
