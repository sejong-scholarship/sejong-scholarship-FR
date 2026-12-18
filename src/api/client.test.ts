import { describe, expect, it } from 'vitest';
import { apiError, json, mockApi } from '../test/mock-api';
import {
  getAdminSessionState,
  startAdminSession,
} from '../admin/admin-session';
import { ApiError, apiRequest } from './client';

describe('apiRequest', () => {
  it('/api 아래로 보내고 관리자 토큰을 Authorization Bearer로 붙인다', async () => {
    const { requests } = mockApi({ 'GET /admin/auth/me': () => json(204) });
    await apiRequest('GET', '/admin/auth/me', { adminToken: 'secret-token' });
    const req = requests[0];
    expect(req?.path).toBe('/admin/auth/me');
    expect(req?.headers.get('Authorization')).toBe('Bearer secret-token');
    expect(req?.headers.has('x-admin-token')).toBe(false);
  });

  it('관리자 토큰을 URL에 넣지 않는다', async () => {
    const { fetchMock } = mockApi({ 'GET /admin/auth/me': () => json(204) });
    await apiRequest('GET', '/admin/auth/me', { adminToken: 'secret-token' });
    const url = fetchMock.mock.calls[0]?.[0] as string;
    expect(url).toBe('/api/admin/auth/me');
    expect(url).not.toContain('secret-token');
  });

  it('JSON 본문을 보낸다', async () => {
    const { requests } = mockApi({
      'POST /admin/collection-runs': () => json(201, { id: 'x' }),
    });
    const res = await apiRequest<{ id: string }>(
      'POST',
      '/admin/collection-runs',
      {
        body: { source: 'sejong_board' },
      },
    );
    expect(res).toEqual({ id: 'x' });
    expect(requests[0]?.body).toEqual({ source: 'sejong_board' });
    expect(requests[0]?.headers.get('Content-Type')).toBe('application/json');
  });

  it('에러 본문을 code·message로 파싱한다', async () => {
    mockApi({
      'POST /admin/collection-runs': () =>
        apiError(409, 'RUN_IN_PROGRESS', '이미 실행 중인 수집이 있습니다', {
          run: { id: 'r1' },
        }),
    });
    const err = await apiRequest('POST', '/admin/collection-runs', {
      body: {},
    }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    const apiErr = err as ApiError;
    expect(apiErr.status).toBe(409);
    expect(apiErr.code).toBe('RUN_IN_PROGRESS');
    expect(apiErr.message).toBe('이미 실행 중인 수집이 있습니다');
    expect(apiErr.body).toMatchObject({ run: { id: 'r1' } });
  });

  it('JSON이 아닌 에러 응답도 상태 코드로 ApiError를 만든다', async () => {
    mockApi({ 'GET /x': () => new Response('Bad Gateway', { status: 502 }) });
    const err = (await apiRequest('GET', '/x').catch(
      (e: unknown) => e,
    )) as ApiError;
    expect(err.status).toBe(502);
    expect(err.code).toBe('HTTP_502');
  });

  it('관리자 토큰이 401이면 관리자 세션을 끝낸다', async () => {
    startAdminSession('current-token', 'admin', 28800);
    mockApi({ 'GET /admin/notices': () => json(401, {}) });
    await apiRequest('GET', '/admin/notices', {
      adminToken: 'current-token',
    }).catch(() => undefined);
    expect(getAdminSessionState()).toEqual({ session: null, expired: true });
  });

  it('다시 로그인한 뒤 늦게 온 옛 토큰의 401은 새 세션을 지우지 않는다', async () => {
    startAdminSession('new-token', 'admin', 28800);
    mockApi({ 'GET /admin/notices': () => json(401, {}) });
    const err = await apiRequest('GET', '/admin/notices', {
      adminToken: 'old-token',
    }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(getAdminSessionState().session?.accessToken).toBe('new-token');
  });
});
