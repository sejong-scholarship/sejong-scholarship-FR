import type { ClientOnly } from './types';

// 소득분위·중위소득·특수자격은 이 브라우저에만 저장한다 (PRD-004, 서버 전송 금지).
// 사용자별 키(sejong-client-only:<userId>)로 저장하고 로그아웃·인증 상실 때 지운다.
// 저장소가 막히면 메모리에만 두고 호출한 쪽이 안내 문구를 보여준다.

const KEY_PREFIX = 'sejong-client-only:';
/** 사용자 구분이 없던 이전 형식 키. 누구 값인지 알 수 없으므로 읽지 않고 지운다. */
const LEGACY_KEY = 'sejong-client-only';
const memory = new Map<string, ClientOnly>();

const keyOf = (userId: string) => `${KEY_PREFIX}${userId}`;

function removeLegacy(): void {
  try {
    window.localStorage.removeItem(LEGACY_KEY);
  } catch {
    // 막힘
  }
}

export function loadClientOnly(userId: string): ClientOnly {
  removeLegacy();
  try {
    const raw = window.localStorage.getItem(keyOf(userId));
    if (raw) return JSON.parse(raw) as ClientOnly;
  } catch {
    // 막혔거나 깨진 값 → 메모리 값
  }
  return memory.get(userId) ?? {};
}

/** 저장에 성공하면 true, 저장소가 막혀 세션 동안만 유지되면 false. */
export function saveClientOnly(userId: string, value: ClientOnly): boolean {
  memory.set(userId, value);
  try {
    window.localStorage.setItem(keyOf(userId), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function clearClientOnly(userId: string): void {
  memory.delete(userId);
  removeLegacy();
  try {
    window.localStorage.removeItem(keyOf(userId));
  } catch {
    // 지울 것이 없음
  }
}
