// access token은 메모리에만 둔다 (localStorage·sessionStorage 금지, ADR-007).
// 새로고침하면 사라지고, 앱 시작 때 refresh 쿠키로 다시 받는다.

/**
 * 로그인 흔적 플래그. 값은 "1"뿐이고 토큰은 절대 넣지 않는다.
 * 앱 시작 때 이 플래그가 있을 때만 refresh를 시도해, 비로그인 사용자의 불필요한 요청·지연을 없앤다.
 */
export const SESSION_FLAG_KEY = 'sejong-has-session';

export function hasSessionFlag(): boolean {
  try {
    return window.localStorage.getItem(SESSION_FLAG_KEY) === '1';
  } catch {
    return false;
  }
}

export function markSession(): void {
  try {
    window.localStorage.setItem(SESSION_FLAG_KEY, '1');
  } catch {
    // 저장소가 막히면 새로고침 뒤 복원은 되지 않는다
  }
}

export function clearSessionFlag(): void {
  try {
    window.localStorage.removeItem(SESSION_FLAG_KEY);
  } catch {
    // 지울 것이 없음
  }
}

let accessToken: string | null = null;
/** 로그인·로그아웃·인증 상실 때마다 올라간다. 이전 세대에서 시작한 refresh 결과는 버린다. */
let generation = 0;
const authLostListeners = new Set<() => void>();

export function getAccessToken(): string | null {
  return accessToken;
}

export function getSessionGeneration(): number {
  return generation;
}

/** 로그인 성공: 새 세대를 열고 토큰과 플래그를 둔다. */
export function startSession(token: string): void {
  generation += 1;
  accessToken = token;
  markSession();
}

/** 로그아웃·인증 상실: 토큰·플래그를 지우고 진행 중이던 refresh 결과를 무효로 한다. */
export function endSession(): void {
  generation += 1;
  accessToken = null;
  clearSessionFlag();
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

/** refresh까지 실패해 로그인이 풀렸을 때 불리는 콜백을 등록한다. */
export function onAuthLost(listener: () => void): () => void {
  authLostListeners.add(listener);
  return () => {
    authLostListeners.delete(listener);
  };
}

export function notifyAuthLost(): void {
  endSession();
  authLostListeners.forEach((listener) => listener());
}
