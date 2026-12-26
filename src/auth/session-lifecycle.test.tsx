import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import * as authApi from '../api/auth';
import { apiRequest, refreshAccessToken } from '../api/client';
import { loadClientOnly, saveClientOnly } from '../profile/client-only';
import { USER, loggedInHandlers } from '../test/auth-fixtures';
import { apiError, json, mockApi } from '../test/mock-api';
import { renderRoute } from '../test/render-route';
import {
  SESSION_FLAG_KEY,
  getAccessToken,
  markSession,
  setAccessToken,
} from './session';

const USER_B = {
  ...USER,
  id: '00000000-0000-4000-8000-000000000002',
  email: 'b@sju.ac.kr',
};

const flag = () => window.localStorage.getItem(SESSION_FLAG_KEY);

describe('로그인 흔적 플래그 (refresh 시도 조건)', () => {
  it('플래그가 없으면 앱 시작 때 refresh를 부르지 않는다', async () => {
    const { requests } = mockApi({
      'POST /auth/refresh': () => json(200, { accessToken: 't', expiresIn: 9 }),
    });
    renderRoute('/');
    expect(
      await screen.findByRole('link', { name: '로그인' }),
    ).toBeInTheDocument();
    expect(requests.some((r) => r.path === '/auth/refresh')).toBe(false);
  });

  it('플래그가 있으면 refresh로 복원한다', async () => {
    const { requests } = mockApi(loggedInHandlers());
    renderRoute('/');
    expect(
      await screen.findByTitle(new RegExp(`^${USER.email}`)),
    ).toBeInTheDocument();
    expect(requests.filter((r) => r.path === '/auth/refresh')).toHaveLength(1);
  });

  it('로그인하면 플래그 "1"만 저장하고(토큰 금지), 로그아웃하면 지운다', async () => {
    mockApi({
      'POST /auth/login': () =>
        json(200, { accessToken: 'tok-secret', expiresIn: 900 }),
      'GET /me': () => json(200, USER),
      'POST /auth/logout': () => json(204),
    });
    const user = userEvent.setup();
    renderRoute('/login');
    await user.type(await screen.findByLabelText('이메일'), 'a@sju.ac.kr');
    await user.type(screen.getByLabelText('비밀번호'), 'whatever-pw-1');
    await user.click(screen.getByRole('button', { name: '로그인' }));
    await screen.findByTitle(new RegExp(`^${USER.email}`));
    expect(flag()).toBe('1');
    expect(JSON.stringify(Object.entries(window.localStorage))).not.toContain(
      'tok-secret',
    );
    await user.click(screen.getByRole('button', { name: '로그아웃' }));
    await screen.findByRole('link', { name: '로그인' });
    expect(flag()).toBeNull();
  });

  it('refresh가 끝내 실패(인증 상실)하면 플래그를 지운다', async () => {
    markSession();
    mockApi({
      'POST /auth/refresh': () => apiError(401, 'REFRESH_INVALID', 'x'),
    });
    renderRoute('/');
    await screen.findByRole('link', { name: '로그인' }, { timeout: 3000 });
    expect(flag()).toBeNull();
  });

  it('로그아웃 중 늦게 끝난 refresh가 토큰을 되살리지 않는다 (generation)', async () => {
    markSession();
    let release!: () => void;
    const gate = new Promise<void>((r) => {
      release = r;
    });
    mockApi({
      'POST /auth/refresh': async () => {
        await gate;
        return json(200, { accessToken: 'tok-late', expiresIn: 900 });
      },
      'POST /auth/logout': () => json(204),
    });
    setAccessToken('tok-old');
    const pending = refreshAccessToken();
    await authApi.logout();
    release();
    expect(await pending).toBeNull();
    expect(getAccessToken()).toBeNull();
    expect(flag()).toBeNull();
  });
});

describe('로그아웃·인증 상실 뒤 브라우저 전용 값', () => {
  it('A가 로그아웃하고 B가 로그인해도 A의 값이 보이지 않는다', async () => {
    let current = USER;
    mockApi({
      'POST /auth/refresh': () =>
        json(200, { accessToken: 'tok-a', expiresIn: 900 }),
      'GET /me': () => json(200, current),
      'POST /auth/logout': () => json(204),
      'POST /auth/login': () => {
        current = USER_B;
        return json(200, { accessToken: 'tok-b', expiresIn: 900 });
      },
      'GET /me/profile': () => apiError(404, 'NOT_FOUND', '없음'),
    });
    markSession();
    saveClientOnly(USER.id, { income_bracket: 4 });
    const user = userEvent.setup();
    renderRoute('/profile');
    expect(await screen.findByLabelText(/소득분위/)).toHaveValue('4');

    await user.click(screen.getByRole('button', { name: '로그아웃' }));
    await screen.findByRole('link', { name: '로그인' });
    expect(
      window.localStorage.getItem(`sejong-client-only:${USER.id}`),
    ).toBeNull();
    expect(loadClientOnly(USER.id)).toEqual({});

    await user.click(screen.getByRole('link', { name: '로그인' }));
    await user.type(await screen.findByLabelText('이메일'), 'b@sju.ac.kr');
    await user.type(screen.getByLabelText('비밀번호'), 'whatever-pw-1');
    await user.click(screen.getByRole('button', { name: '로그인' }));
    await screen.findByTitle(new RegExp(`^${USER_B.email}`));
    await user.click(
      within(screen.getByRole('navigation', { name: '주요 메뉴' })).getByRole(
        'link',
        { name: '프로필' },
      ),
    );
    expect(await screen.findByLabelText(/소득분위/)).toHaveValue('');
  });

  it('인증 상실 때도 해당 사용자 키를 지운다', async () => {
    let broken = false;
    mockApi({
      'POST /auth/refresh': () =>
        broken
          ? apiError(401, 'REFRESH_INVALID', 'x')
          : json(200, { accessToken: 'tok-a', expiresIn: 900 }),
      'GET /me': () =>
        broken ? apiError(401, 'UNAUTHORIZED', 'x') : json(200, USER),
    });
    markSession();
    saveClientOnly(USER.id, { income_bracket: 4 });
    renderRoute('/');
    await screen.findByTitle(new RegExp(`^${USER.email}`));
    broken = true;
    await expect(
      apiRequest('GET', '/me', { auth: true }),
    ).rejects.toMatchObject({ status: 401 });
    await screen.findByRole('link', { name: '로그인' });
    expect(
      window.localStorage.getItem(`sejong-client-only:${USER.id}`),
    ).toBeNull();
    expect(flag()).toBeNull();
  });
});
