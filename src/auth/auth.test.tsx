import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { apiRequest, REFRESH_RETRY_DELAY_MS } from '../api/client';
import { apiError, json, mockApi } from '../test/mock-api';
import { renderRoute } from '../test/render-route';
import { USER } from '../test/auth-fixtures';
import { getAccessToken, markSession } from './session';

const noRefresh = {
  'POST /auth/refresh': () => apiError(401, 'REFRESH_INVALID', 'x'),
};

describe('가입', () => {
  it('세종대 메일만 가입 가능하다는 안내가 없고, 비밀번호 10자 규칙을 검증한다', async () => {
    mockApi(noRefresh);
    const user = userEvent.setup();
    renderRoute('/signup');
    await screen.findByLabelText('이메일');
    expect(
      screen.queryByText(/로만 가입할 수 있습니다/),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/세종대학교 메일/)).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('이메일'), 'a@sju.ac.kr');
    await user.type(screen.getByLabelText('비밀번호'), 'short');
    await user.click(screen.getByRole('button', { name: '가입하기' }));
    expect(
      await screen.findByText('비밀번호는 10자 이상이어야 합니다.'),
    ).toBeInTheDocument();
  });

  it('가입하면 "메일을 확인하세요"와 로컬 개발 안내를 보여주고 재발송할 수 있다', async () => {
    const { requests } = mockApi({
      ...noRefresh,
      'POST /auth/signup': () => json(202),
      'POST /auth/resend-verification': () => json(202),
    });
    const user = userEvent.setup();
    renderRoute('/signup');
    await user.type(await screen.findByLabelText('이메일'), 'a@sju.ac.kr');
    await user.type(screen.getByLabelText('비밀번호'), 'long-enough-pw');
    await user.click(screen.getByRole('button', { name: '가입하기' }));
    expect(
      await screen.findByRole('heading', { name: '메일을 확인하세요' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/BE 서버 로그/)).toBeInTheDocument();
    expect(requests.find((r) => r.path === '/auth/signup')?.body).toEqual({
      email: 'a@sju.ac.kr',
      password: 'long-enough-pw',
    });
    await user.click(
      screen.getByRole('button', { name: '인증 메일 다시 보내기' }),
    );
    expect(
      await screen.findByText('인증 메일을 다시 보냈습니다.'),
    ).toBeInTheDocument();
  });

  it('gmail 같은 일반 메일도 가입 요청을 보내고, 429를 안내한다', async () => {
    let limited = false;
    const { requests } = mockApi({
      ...noRefresh,
      'POST /auth/signup': () =>
        limited ? apiError(429, 'RATE_LIMITED', 'x') : json(202),
    });
    const user = userEvent.setup();
    renderRoute('/signup');
    await user.type(await screen.findByLabelText('이메일'), 'a@gmail.com');
    await user.type(screen.getByLabelText('비밀번호'), 'long-enough-pw');
    await user.click(screen.getByRole('button', { name: '가입하기' }));
    expect(
      await screen.findByRole('heading', { name: '메일을 확인하세요' }),
    ).toBeInTheDocument();
    expect(requests.find((r) => r.path === '/auth/signup')?.body).toMatchObject(
      { email: 'a@gmail.com' },
    );
  });

  it('BE가 메일 인증을 껐으면 가입 즉시 로그인되고 재학생 인증으로 간다', async () => {
    mockApi({
      ...noRefresh,
      'POST /auth/signup': () =>
        json(202, { message: 'ok', verificationRequired: false }),
      'POST /auth/login': () =>
        json(200, { accessToken: 'tok-1', expiresIn: 900 }),
      'GET /me': () => json(200, { ...USER, studentVerification: null }),
    });
    const user = userEvent.setup();
    const { router } = renderRoute('/signup');
    await user.type(await screen.findByLabelText('이메일'), 'a@gmail.com');
    await user.type(screen.getByLabelText('비밀번호'), 'long-enough-pw');
    await user.click(screen.getByRole('button', { name: '가입하기' }));
    expect(
      await screen.findByRole('heading', { name: '재학생 인증' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/verify-student');
  });

  it('메일 인증이 꺼졌는데 이미 있는 계정이면 로그인하라고 안내한다', async () => {
    mockApi({
      ...noRefresh,
      'POST /auth/signup': () =>
        json(202, { message: 'ok', verificationRequired: false }),
      'POST /auth/login': () => apiError(401, 'INVALID_CREDENTIALS', 'x'),
    });
    const user = userEvent.setup();
    renderRoute('/signup');
    await user.type(await screen.findByLabelText('이메일'), 'a@gmail.com');
    await user.type(screen.getByLabelText('비밀번호'), 'long-enough-pw');
    await user.click(screen.getByRole('button', { name: '가입하기' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '기존 비밀번호로 로그인해 주세요',
    );
  });

  it('가입 429를 안내한다', async () => {
    mockApi({
      ...noRefresh,
      'POST /auth/signup': () => apiError(429, 'RATE_LIMITED', 'x'),
    });
    const user = userEvent.setup();
    renderRoute('/signup');
    await user.type(await screen.findByLabelText('이메일'), 'a@gmail.com');
    await user.type(screen.getByLabelText('비밀번호'), 'long-enough-pw');
    await user.click(screen.getByRole('button', { name: '가입하기' }));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        '요청이 너무 많습니다',
      ),
    );
  });
});

describe('메일 인증', () => {
  it('토큰으로 인증하고 로그인으로 안내한다 (요청은 한 번)', async () => {
    const { requests } = mockApi({
      ...noRefresh,
      'POST /auth/verify-email': () => json(204),
    });
    renderRoute('/verify-email?token=abc-once');
    expect(await screen.findByText(/인증이 완료/)).toBeInTheDocument();
    expect(
      requests.filter((r) => r.path === '/auth/verify-email'),
    ).toHaveLength(1);
    expect(requests.find((r) => r.path === '/auth/verify-email')?.body).toEqual(
      { token: 'abc-once' },
    );
  });

  it('만료된 토큰은 오류를 보여준다', async () => {
    mockApi({
      ...noRefresh,
      'POST /auth/verify-email': () => apiError(400, 'TOKEN_INVALID', 'x'),
    });
    renderRoute('/verify-email?token=bad');
    expect(await screen.findByRole('alert')).toHaveTextContent('만료');
  });
});

describe('메일 인증 결과 캐시', () => {
  it('네트워크 실패는 캐시하지 않아 다시 열면 재시도한다', async () => {
    let calls = 0;
    mockApi({
      ...noRefresh,
      'POST /auth/verify-email': () => {
        calls += 1;
        if (calls === 1) throw new TypeError('network down');
        return json(204);
      },
    });
    const first = renderRoute('/verify-email?token=net-fail');
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    first.unmount();
    renderRoute('/verify-email?token=net-fail');
    expect(await screen.findByText(/인증이 완료/)).toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it('확정 실패(400)는 캐시해 같은 토큰을 다시 보내지 않는다', async () => {
    let calls = 0;
    mockApi({
      ...noRefresh,
      'POST /auth/verify-email': () => {
        calls += 1;
        return apiError(400, 'TOKEN_INVALID', 'x');
      },
    });
    const first = renderRoute('/verify-email?token=bad-400');
    expect(await screen.findByRole('alert')).toHaveTextContent('만료');
    first.unmount();
    renderRoute('/verify-email?token=bad-400');
    expect(await screen.findByRole('alert')).toHaveTextContent('만료');
    expect(calls).toBe(1);
  });
});

describe('로그인', () => {
  it('미인증(403)이면 재발송 버튼을 보여준다', async () => {
    const { requests } = mockApi({
      ...noRefresh,
      'POST /auth/login': () => apiError(403, 'EMAIL_NOT_VERIFIED', 'x'),
      'POST /auth/resend-verification': () => json(202),
    });
    const user = userEvent.setup();
    renderRoute('/login');
    await user.type(await screen.findByLabelText('이메일'), 'a@sju.ac.kr');
    await user.type(screen.getByLabelText('비밀번호'), 'whatever-pw-1');
    await user.click(screen.getByRole('button', { name: '로그인' }));
    await user.click(
      await screen.findByRole('button', { name: '인증 메일 다시 보내기' }),
    );
    await waitFor(() =>
      expect(
        requests.find((r) => r.path === '/auth/resend-verification')?.body,
      ).toEqual({
        email: 'a@sju.ac.kr',
      }),
    );
  });

  it('로그인하면 내비에 계정이 보이고 access token은 메모리에만 있다', async () => {
    mockApi({
      ...noRefresh,
      'POST /auth/login': () =>
        json(200, { accessToken: 'tok-login', expiresIn: 900 }),
      'GET /me': (req) =>
        req.headers.get('authorization') === 'Bearer tok-login'
          ? json(200, USER)
          : apiError(401, 'UNAUTHORIZED', 'x'),
    });
    const user = userEvent.setup();
    renderRoute('/login');
    await user.type(
      await screen.findByLabelText('이메일'),
      'student@sju.ac.kr',
    );
    await user.type(screen.getByLabelText('비밀번호'), 'whatever-pw-1');
    await user.click(screen.getByRole('button', { name: '로그인' }));
    expect(await screen.findByText(USER.email)).toBeInTheDocument();
    expect(getAccessToken()).toBe('tok-login');
    expect(JSON.stringify(Object.entries(window.localStorage))).not.toContain(
      'tok-login',
    );
    expect(JSON.stringify(Object.entries(window.sessionStorage))).not.toContain(
      'tok-login',
    );
  });

  it('잘못된 비밀번호·429 메시지', async () => {
    let status = 401;
    mockApi({
      ...noRefresh,
      'POST /auth/login': () =>
        status === 401
          ? apiError(401, 'INVALID_CREDENTIALS', 'x')
          : apiError(429, 'RATE_LIMITED', 'x'),
    });
    const user = userEvent.setup();
    renderRoute('/login');
    await user.type(await screen.findByLabelText('이메일'), 'a@sju.ac.kr');
    await user.type(screen.getByLabelText('비밀번호'), 'pw');
    await user.click(screen.getByRole('button', { name: '로그인' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('맞지 않습니다');
    status = 429;
    await user.click(screen.getByRole('button', { name: '로그인' }));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('너무 많습니다'),
    );
  });

  it('앱 시작 시 refresh로 로그인을 복원하고 로그아웃하면 풀린다', async () => {
    markSession();
    const { requests } = mockApi({
      'POST /auth/refresh': () =>
        json(200, { accessToken: 'tok-r', expiresIn: 900 }),
      'GET /me': () => json(200, USER),
      'POST /auth/logout': () => json(204),
    });
    const user = userEvent.setup();
    renderRoute('/');
    expect(await screen.findByText(USER.email)).toBeInTheDocument();
    const refresh = requests.find((r) => r.path === '/auth/refresh');
    expect(refresh).toBeDefined();
    await user.click(screen.getByRole('button', { name: '로그아웃' }));
    expect(
      await screen.findByRole('link', { name: '로그인' }),
    ).toBeInTheDocument();
    expect(getAccessToken()).toBeNull();
  });

  it('로그인 전에 /profile에 가면 /login으로 보낸다', async () => {
    mockApi(noRefresh);
    renderRoute('/profile');
    expect(
      await screen.findByRole('heading', { name: '로그인' }),
    ).toBeInTheDocument();
  });
});

describe('401 → refresh → 재요청', () => {
  it('401이면 refresh 한 번 뒤 새 토큰으로 다시 요청한다', async () => {
    let refreshed = 0;
    const { requests } = mockApi({
      'POST /auth/refresh': () => {
        refreshed += 1;
        return json(200, { accessToken: 'tok-new', expiresIn: 900 });
      },
      'GET /me': (req) =>
        req.headers.get('authorization') === 'Bearer tok-new'
          ? json(200, USER)
          : apiError(401, 'UNAUTHORIZED', 'x'),
    });
    const me = await apiRequest('GET', '/me', { auth: true });
    expect(me).toEqual(USER);
    expect(refreshed).toBe(1);
    expect(requests.filter((r) => r.path === '/me')).toHaveLength(2);
  });

  it('동시에 여러 요청이 401을 받아도 refresh는 한 번만 부른다 (single-flight)', async () => {
    let refreshed = 0;
    mockApi({
      'POST /auth/refresh': async () => {
        refreshed += 1;
        await new Promise((r) => setTimeout(r, 20));
        return json(200, { accessToken: 'tok-new', expiresIn: 900 });
      },
      'GET /me': (req) =>
        req.headers.get('authorization') === 'Bearer tok-new'
          ? json(200, USER)
          : apiError(401, 'UNAUTHORIZED', 'x'),
    });
    await Promise.all([
      apiRequest('GET', '/me', { auth: true }),
      apiRequest('GET', '/me', { auth: true }),
      apiRequest('GET', '/me', { auth: true }),
    ]);
    expect(refreshed).toBe(1);
  });

  it('refresh가 REFRESH_INVALID면 잠시 뒤 한 번만 다시 시도한다 (다른 탭이 먼저 교체한 경우)', async () => {
    let refreshed = 0;
    mockApi({
      'POST /auth/refresh': () => {
        refreshed += 1;
        return refreshed === 1
          ? apiError(401, 'REFRESH_INVALID', 'x')
          : json(200, { accessToken: 'tok-new', expiresIn: 900 });
      },
      'GET /me': (req) =>
        req.headers.get('authorization') === 'Bearer tok-new'
          ? json(200, USER)
          : apiError(401, 'UNAUTHORIZED', 'x'),
    });
    const started = Date.now();
    await apiRequest('GET', '/me', { auth: true });
    expect(refreshed).toBe(2);
    expect(Date.now() - started).toBeGreaterThanOrEqual(
      REFRESH_RETRY_DELAY_MS - 50,
    );
  });

  it('재시도해도 실패하면 로그인 풀림 처리한다 (refresh는 정확히 두 번)', async () => {
    let refreshed = 0;
    let broken = false;
    markSession();
    mockApi({
      'POST /auth/refresh': () => {
        if (!broken) return json(200, { accessToken: 'tok-1', expiresIn: 900 });
        refreshed += 1;
        return apiError(401, 'REFRESH_INVALID', 'x');
      },
      'GET /me': () =>
        broken ? apiError(401, 'UNAUTHORIZED', 'x') : json(200, USER),
    });
    renderRoute('/');
    await screen.findByText(USER.email);
    broken = true;
    await expect(
      apiRequest('GET', '/me', { auth: true }),
    ).rejects.toMatchObject({ status: 401 });
    expect(refreshed).toBe(2);
    expect(
      await screen.findByRole('link', { name: '로그인' }),
    ).toBeInTheDocument();
    expect(getAccessToken()).toBeNull();
  });
});
