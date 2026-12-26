import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiError, json, mockApi } from '../../test/mock-api';
import { renderRoute } from '../../test/render-route';

describe('약관 화면', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each(['/terms', '/privacy'])(
    '%s: 맨 위에서 시작하고, scrollTo가 Promise를 돌려주는 브라우저에서도 오류가 없다',
    async (path) => {
      mockApi({
        'GET /health': () => json(200, { status: 'ok', db: 'up' }),
        'POST /auth/refresh': () => apiError(401, 'UNAUTHORIZED', ''),
      });
      const scrollTo = vi
        .spyOn(window, 'scrollTo')
        .mockReturnValue(Promise.resolve() as never);
      const consoleError = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      renderRoute(path);
      await screen.findByRole('heading', { level: 1 });
      expect(scrollTo).toHaveBeenCalledWith(0, 0);
      expect(consoleError).not.toHaveBeenCalled();
    },
  );
});
