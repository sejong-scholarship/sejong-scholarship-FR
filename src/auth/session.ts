// access token은 메모리에만 둔다 (localStorage·sessionStorage 금지, ADR-007).
// 새로고침하면 사라지고, 앱 시작 때 refresh 쿠키로 다시 받는다.

let accessToken: string | null = null;
const authLostListeners = new Set<() => void>();

export function getAccessToken(): string | null {
  return accessToken;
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
  accessToken = null;
  authLostListeners.forEach((listener) => listener());
}
