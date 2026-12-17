import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { clearAdminKey } from '../admin/admin-key';
import { setAccessToken } from '../auth/session';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterEach(() => {
  clearAdminKey();
  setAccessToken(null);
  window.sessionStorage.clear();
  window.localStorage.clear();
});
