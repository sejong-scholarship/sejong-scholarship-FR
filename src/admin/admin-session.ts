// 관리자 로그인 세션. 탭을 닫으면 사라지도록 sessionStorage에 둔다.
// sessionStorage가 막혀 있으면(사생활 보호 모드 등) 메모리 상태만 쓴다.
// 토큰은 화면·로그·URL에 내보내지 않는다.

const STORAGE_KEY = 'sejong-admin-session';

export type AdminSession = {
  accessToken: string;
  username: string;
  /** 만료 시각 (epoch ms) */
  expiresAt: number;
};

/** 화면이 구독하는 상태. 바뀔 때마다 새 객체로 교체한다. */
export type AdminSessionState = {
  session: AdminSession | null;
  /** 서버가 401로 거부했거나 만료되어 풀렸다 → 로그인 화면에서 "다시 로그인하세요" 안내 */
  expired: boolean;
};

function isSession(value: unknown): value is AdminSession {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.accessToken === 'string' &&
    typeof v.username === 'string' &&
    typeof v.expiresAt === 'number'
  );
}

function readStored(): AdminSession | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function removeStored() {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // 지울 것이 없음
  }
}

let state: AdminSessionState | null = null;
const listeners = new Set<() => void>();

function publish(next: AdminSessionState) {
  state = next;
  listeners.forEach((l) => l());
}

export function isSessionValid(session: AdminSession | null): boolean {
  return session !== null && session.expiresAt > Date.now();
}

/** 현재 상태. 처음 부르면 sessionStorage에서 복원한다 (만료된 것은 버린다). */
export function getAdminSessionState(): AdminSessionState {
  if (!state) {
    const stored = readStored();
    if (stored && !isSessionValid(stored)) {
      removeStored();
      state = { session: null, expired: true };
    } else {
      state = { session: stored, expired: false };
    }
  }
  return state;
}

export function subscribeAdminSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 로그인 성공. expiresIn은 초 단위. */
export function startAdminSession(
  accessToken: string,
  username: string,
  expiresIn: number,
): void {
  const session: AdminSession = {
    accessToken,
    username,
    expiresAt: Date.now() + expiresIn * 1000,
  };
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // 메모리 상태에만 둔다
  }
  publish({ session, expired: false });
}

/** 로그아웃. */
export function endAdminSession(): void {
  removeStored();
  publish({ session: null, expired: false });
}

/**
 * 서버가 401로 거부했거나 만료됨. 로그인 화면이 "다시 로그인하세요"를 보여준다.
 * rejectedToken을 주면 지금 세션의 토큰일 때만 끝낸다 — 다시 로그인한 뒤 늦게 도착한
 * 옛 토큰 요청의 401이 새 세션을 지우지 않게 한다.
 */
export function expireAdminSession(rejectedToken?: string): void {
  if (
    rejectedToken !== undefined &&
    getAdminSessionState().session?.accessToken !== rejectedToken
  )
    return;
  removeStored();
  publish({ session: null, expired: true });
}

/**
 * 로그인 뒤 돌아갈 경로. /admin 아래의 같은 출처 상대 경로만 허용하고,
 * 그 밖(외부 URL, `//host`, 다른 경로)이면 /admin.
 */
export function safeAdminNext(next: string | null | undefined): string {
  const fallback = '/admin';
  if (!next || !next.startsWith('/') || next.includes('\\')) return fallback;
  let url: URL;
  try {
    url = new URL(next, 'http://admin.invalid');
  } catch {
    return fallback;
  }
  if (url.origin !== 'http://admin.invalid') return fallback;
  const { pathname } = url;
  const inAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
  if (!inAdmin || pathname === '/admin/login') return fallback;
  return `${pathname}${url.search}${url.hash}`;
}
