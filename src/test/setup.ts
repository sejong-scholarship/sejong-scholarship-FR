import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { endAdminSession } from '../admin/admin-session';
import { setAccessToken } from '../auth/session';

// 기본 1초는 CI·병렬 워커가 느릴 때 드물게 모자란다 (간헐 실패의 원인). 화면이 뜨면 바로 통과하므로 넉넉히 둔다.
configure({ asyncUtilTimeout: 5000 });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterEach(() => {
  endAdminSession();
  setAccessToken(null);
  window.sessionStorage.clear();
  window.localStorage.clear();
});
