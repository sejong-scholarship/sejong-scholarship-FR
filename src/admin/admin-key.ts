// 관리자 키(ADR-007 임시) 보관. 탭을 닫으면 사라지도록 sessionStorage에 둔다.
// sessionStorage가 막혀 있으면(사생활 보호 모드 등) 메모리에만 둔다.
// 키는 화면·로그·URL에 내보내지 않는다.

const STORAGE_KEY = 'sejong-admin-key';

let memoryKey: string | null = null;

export function loadAdminKey(): string | null {
  try {
    const stored = window.sessionStorage.getItem(STORAGE_KEY);
    if (stored) return stored;
  } catch {
    // 저장소 접근이 막힘 → 메모리 값 사용
  }
  return memoryKey;
}

export function saveAdminKey(key: string): void {
  memoryKey = key;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, key);
  } catch {
    // 메모리에만 둔다
  }
}

export function clearAdminKey(): void {
  memoryKey = null;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // 지울 것이 없음
  }
}
