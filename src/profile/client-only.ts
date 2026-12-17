import type { ClientOnly } from './types';

// 소득분위·중위소득·특수자격은 이 브라우저에만 저장한다 (PRD-004, 서버 전송 금지).
// 저장소가 막히면 메모리에만 두고 호출한 쪽이 안내 문구를 보여준다.

const STORAGE_KEY = 'sejong-client-only';
let memory: ClientOnly = {};

export function loadClientOnly(): ClientOnly {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as ClientOnly;
  } catch {
    // 막혔거나 깨진 값 → 메모리 값
  }
  return memory;
}

/** 저장에 성공하면 true, 저장소가 막혀 세션 동안만 유지되면 false. */
export function saveClientOnly(value: ClientOnly): boolean {
  memory = value;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function clearClientOnly(): void {
  memory = {};
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 지울 것이 없음
  }
}
