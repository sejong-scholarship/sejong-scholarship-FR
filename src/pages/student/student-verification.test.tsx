import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  UNVERIFIED_USER,
  unverifiedHandlers,
  USER,
  loggedInHandlers,
} from '../../test/auth-fixtures';
import { apiError, json, mockApi } from '../../test/mock-api';
import { renderRoute } from '../../test/render-route';

const SECRET = 'portal-Pw!-9f3k2-never-keep';
const PORTAL_OK = {
  method: 'portal',
  verifiedAt: '2026-12-17T01:00:00.000Z',
  prefill: {
    departments: ['history'],
    gradeLevel: 3,
    enrollmentStatus: 'on_leave',
  },
};

/** 스토리지 전체 내용을 문자열로 */
const dump = (store: Storage) =>
  Object.keys(store)
    .map((k) => `${k}=${store.getItem(k) ?? ''}`)
    .join('\n');

beforeAll(async () => {
  await import('../ProfilePage');
}, 60000);

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

/** 인증 전 → 인증 후 /me가 바뀌는 BE */
function verifiableApi(
  extra: Record<string, () => Response> = {},
  portal: () => Response = () => json(200, PORTAL_OK),
) {
  let verified = false;
  const api = mockApi({
    ...unverifiedHandlers(),
    'GET /me': () => json(200, verified ? USER : UNVERIFIED_USER),
    'POST /me/student-verification/portal': () => {
      const res = portal();
      if (res.ok) verified = true;
      return res;
    },
    'POST /me/student-verification/email/confirm': () => {
      verified = true;
      return json(204);
    },
    'GET /me/profile': () => apiError(404, 'NOT_FOUND', '없음'),
    'GET /scholarships': () =>
      json(200, { items: [], total: 0, page: 1, limit: 20 }),
    ...extra,
  });
  return api;
}

async function openPortal(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    await screen.findByRole('button', { name: '포털로 인증하기' }),
  );
}

async function submitPortal(
  user: ReturnType<typeof userEvent.setup>,
  id = '21000000',
) {
  await user.type(await screen.findByLabelText('학번'), id);
  await user.type(screen.getByLabelText('포털 비밀번호'), SECRET);
  await user.click(screen.getByRole('button', { name: '포털로 인증하기' }));
}

describe('재학생 인증 화면', () => {
  it('미인증이면 방법 선택 카드 2개를 보여준다', async () => {
    verifiableApi();
    renderRoute('/verify-student');
    expect(
      await screen.findByRole('region', { name: '포털 인증' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: '학교 메일 인증' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /재학생 인증 필요/ }),
    ).toBeInTheDocument();
  });

  it('로그인 전이면 로그인으로 보낸다', async () => {
    mockApi({
      'POST /auth/refresh': () => apiError(401, 'REFRESH_INVALID', 'x'),
    });
    renderRoute('/verify-student');
    expect(
      await screen.findByRole('heading', { name: '로그인' }),
    ).toBeInTheDocument();
  });

  it('인증됐으면 상태를 보여주고 다시 인증할 수 있다', async () => {
    mockApi({ ...loggedInHandlers() });
    const user = userEvent.setup();
    renderRoute('/verify-student');
    expect(await screen.findByText('재학생 인증 완료')).toBeInTheDocument();
    expect(
      screen.getByText(`로그인한 계정: ${USER.email}`),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/학교 메일 인증/, { selector: 'p' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /재학생 인증됨/ }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: '포털 인증' })).toBeNull();
    await user.click(screen.getByRole('button', { name: '다시 인증하기' }));
    expect(
      screen.getByRole('region', { name: '포털 인증' }),
    ).toBeInTheDocument();
  });
});

describe('포털 인증', () => {
  it('안내 문구와 비밀번호 입력 속성(type=password, autocomplete=off)', async () => {
    verifiableApi();
    const user = userEvent.setup();
    renderRoute('/verify-student');
    await openPortal(user);
    expect(
      screen.getByText('비밀번호는 인증에만 한 번 쓰고 저장하지 않습니다.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('여러 번 틀리면 포털 계정이 잠길 수 있습니다.'),
    ).toBeInTheDocument();
    const pw = screen.getByLabelText('포털 비밀번호');
    expect(pw).toHaveAttribute('type', 'password');
    expect(pw).toHaveAttribute('autocomplete', 'off');
  });

  it('학번이 숫자 6~12자리가 아니면 요청하지 않는다', async () => {
    const { requests } = verifiableApi();
    const user = userEvent.setup();
    renderRoute('/verify-student');
    await openPortal(user);
    await submitPortal(user, 'abc12');
    expect(
      await screen.findByText('학번은 숫자 6~12자리로 입력하세요.', {
        selector: 'p',
      }),
    ).toBeInTheDocument();
    expect(requests.some((r) => r.path.includes('student-verification'))).toBe(
      false,
    );
  });

  it('성공하면 prefill로 채워진 프로필 폼으로 이동한다 (저장 전)', async () => {
    const { requests } = verifiableApi();
    const user = userEvent.setup();
    renderRoute('/verify-student');
    await openPortal(user);
    await submitPortal(user);
    expect(
      await screen.findByRole('heading', { level: 1, name: '프로필' }),
    ).toBeInTheDocument();
    expect(await screen.findByLabelText('학년')).toHaveValue('3');
    expect(screen.getByLabelText('재학 상태')).toHaveValue('on_leave');
    expect(screen.getByLabelText('주전공')).toHaveValue('history');
    expect(screen.getByText(/미리 채웠습니다/)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /재학생 인증됨/ }),
    ).toBeInTheDocument();
    expect(requests.find((r) => r.path.endsWith('/portal'))?.body).toEqual({
      studentId: '21000000',
      password: SECRET,
    });
    expect(requests.some((r) => r.method === 'PUT')).toBe(false);
  });

  it('학과가 빈 배열이면 직접 선택하라고 안내한다', async () => {
    verifiableApi({}, () =>
      json(200, {
        ...PORTAL_OK,
        prefill: {
          departments: [],
          gradeLevel: 2,
          enrollmentStatus: 'enrolled',
        },
      }),
    );
    const user = userEvent.setup();
    renderRoute('/verify-student');
    await openPortal(user);
    await submitPortal(user);
    expect(
      await screen.findByText(/학과를 찾지 못했습니다/),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('학년')).toHaveValue('2');
    expect(screen.getByLabelText('주전공')).toHaveValue('');
  });

  it.each([
    [400, 'PORTAL_AUTH_FAILED', '포털 로그인에 실패했습니다'],
    [403, 'NOT_ENROLLED', '재학 또는 휴학 상태가 아니어서'],
    [409, 'STUDENT_ID_IN_USE', '이미 인증된 학번입니다'],
    [429, 'RATE_LIMITED', '포털 계정 잠금을 막기 위한 제한으로 잠시 후 다시'],
  ])('%s %s 문구', async (status, code, text) => {
    verifiableApi({}, () => apiError(status, code, `서버 메시지 ${SECRET}`));
    const user = userEvent.setup();
    renderRoute('/verify-student');
    await openPortal(user);
    await submitPortal(user);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(text);
    // 서버 메시지를 그대로 보여주지 않는다
    expect(alert).not.toHaveTextContent('서버 메시지');
  });

  it('429 문구에 학교 메일 인증 대안이 들어 있다', async () => {
    verifiableApi({}, () => apiError(429, 'RATE_LIMITED', 'x'));
    const user = userEvent.setup();
    renderRoute('/verify-student');
    await openPortal(user);
    await submitPortal(user);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '학교 메일 인증을 이용하세요',
    );
  });

  it('403 PORTAL_ACCOUNT_LOCKED면 잠김 안내 + 메일 카드로 이동하고 포털 재시도 버튼은 비활성이다', async () => {
    verifiableApi({}, () => apiError(403, 'PORTAL_ACCOUNT_LOCKED', 'x'));
    const user = userEvent.setup();
    renderRoute('/verify-student');
    await openPortal(user);
    await submitPortal(user);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      '포털 계정이 잠겼습니다. 포털에서 비밀번호를 재설정한 뒤 다시 시도하세요',
    );
    expect(alert).toHaveTextContent('학교 메일 인증');
    expect(
      within(
        screen.getByRole('region', { name: '학교 메일 인증' }),
      ).getByLabelText('학교 메일 주소'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '포털로 인증하기' }));
    expect(
      screen.getByRole('button', { name: '포털로 인증하기' }),
    ).toBeDisabled();
  });

  it('503이면 학교 메일 인증을 이용하라고 안내하고 메일 카드를 연다', async () => {
    verifiableApi({}, () => apiError(503, 'PORTAL_UNAVAILABLE', 'x'));
    const user = userEvent.setup();
    renderRoute('/verify-student');
    await openPortal(user);
    await submitPortal(user);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '학교 메일 인증을 이용하세요',
    );
    const mailCard = screen.getByRole('region', { name: '학교 메일 인증' });
    expect(
      within(mailCard).getByLabelText('학교 메일 주소'),
    ).toBeInTheDocument();
  });

  it.each([
    ['성공', () => json(200, PORTAL_OK)],
    ['실패', () => apiError(400, 'PORTAL_AUTH_FAILED', 'x')],
    ['503', () => apiError(503, 'PORTAL_UNAVAILABLE', 'x')],
  ])(
    '비밀번호는 제출 후(%s) 입력란·캐시·스토리지·URL 어디에도 남지 않는다 (핵심)',
    async (_name, respond) => {
      const { requests } = verifiableApi({}, respond);
      const user = userEvent.setup();
      const { queryClient, router, container } = renderRoute('/verify-student');
      await openPortal(user);
      const pw = await screen.findByLabelText('포털 비밀번호');
      await user.type(await screen.findByLabelText('학번'), '21000000');
      await user.type(pw, SECRET);
      await user.click(screen.getByRole('button', { name: '포털로 인증하기' }));
      await waitFor(() =>
        expect(requests.some((r) => r.path.endsWith('/portal'))).toBe(true),
      );
      // 입력란은 즉시 비워진다 (성공하면 폼이 사라지므로 남아 있을 때만 확인)
      await waitFor(() => {
        const field = screen.queryByLabelText('포털 비밀번호');
        if (field) expect(field).toHaveValue('');
      });
      await waitFor(() => expect(screen.queryByText('인증 중…')).toBeNull());

      const cache = JSON.stringify([
        queryClient
          .getQueryCache()
          .getAll()
          .map((q) => q.state),
        queryClient
          .getMutationCache()
          .getAll()
          .map((m) => m.state),
      ]);
      expect(cache).not.toContain(SECRET);
      expect(dump(window.localStorage)).not.toContain(SECRET);
      expect(dump(window.sessionStorage)).not.toContain(SECRET);
      expect(window.location.href).not.toContain(SECRET);
      expect(JSON.stringify(router.state)).not.toContain(SECRET);
      expect(router.state.location.search).not.toContain(SECRET);
      expect(container.innerHTML).not.toContain(SECRET);
      expect(JSON.stringify(window.history.state)).not.toContain(SECRET);
    },
  );
});

describe('학교 메일 인증', () => {
  it('@sju.ac.kr이 아니면 클라이언트에서 막는다', async () => {
    const { requests } = verifiableApi();
    const user = userEvent.setup();
    renderRoute('/verify-student');
    await user.click(
      await screen.findByRole('button', { name: '학교 메일로 인증하기' }),
    );
    await user.type(screen.getByLabelText('학교 메일 주소'), 'a@gmail.com');
    await user.click(
      screen.getByRole('button', { name: '학교 메일로 인증하기' }),
    );
    expect(
      await screen.findByText('@sju.ac.kr 주소를 입력하세요.', {
        selector: 'p',
      }),
    ).toBeInTheDocument();
    expect(requests.some((r) => r.path.endsWith('/email'))).toBe(false);
  });

  it('202 후 "메일을 확인하세요"를 개발용 문구 없이 보여준다', async () => {
    const { requests } = verifiableApi({
      'POST /me/student-verification/email': () => json(202),
    });
    const user = userEvent.setup();
    renderRoute('/verify-student');
    await user.click(
      await screen.findByRole('button', { name: '학교 메일로 인증하기' }),
    );
    await user.type(screen.getByLabelText('학교 메일 주소'), 'me@sju.ac.kr');
    await user.click(
      screen.getByRole('button', { name: '학교 메일로 인증하기' }),
    );
    expect(
      await screen.findByRole('heading', { name: '메일을 확인하세요' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/BE|로컬|개발 환경/)).not.toBeInTheDocument();
    expect(requests.find((r) => r.path.endsWith('/email'))?.body).toEqual({
      sjuEmail: 'me@sju.ac.kr',
    });
  });

  it('BE가 메일 인증을 껐으면 버튼을 누르는 즉시 인증되고 프로필로 간다', async () => {
    let verified = false;
    verifiableApi({
      'GET /me': () => json(200, verified ? USER : UNVERIFIED_USER),
      'POST /me/student-verification/email': () => {
        verified = true;
        return json(202, { message: 'ok', verificationRequired: false });
      },
    });
    const user = userEvent.setup();
    const { router } = renderRoute('/verify-student');
    await user.click(
      await screen.findByRole('button', { name: '학교 메일로 인증하기' }),
    );
    await user.type(screen.getByLabelText('학교 메일 주소'), 'me@sju.ac.kr');
    await user.click(
      screen.getByRole('button', { name: '학교 메일로 인증하기' }),
    );
    expect(
      await screen.findByRole('link', { name: /재학생 인증됨/ }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/profile'),
    );
  });

  it('링크를 열면 인증이 완료되고 프로필에 들어갈 수 있다', async () => {
    const { requests } = verifiableApi();
    const user = userEvent.setup();
    renderRoute('/verify-student-email?token=abc');
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: '재학생 인증이 끝났어요',
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      '이제 프로필을 입력하면 맞춤 판정을 볼 수 있습니다.',
    );
    expect(
      requests.find((r) => r.path.endsWith('/email/confirm'))?.body,
    ).toEqual({ token: 'abc' });
    expect(
      await screen.findByRole('link', { name: /재학생 인증됨/ }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: '프로필 입력하기' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: '프로필' }),
    ).toBeInTheDocument();
  });

  it.each([
    [400, 'TOKEN_INVALID', '만료되었거나 이미 사용'],
    [409, 'SJU_EMAIL_IN_USE', '이미 다른 계정이 인증한 학교 메일'],
  ])('%s %s 처리', async (status, code, text) => {
    verifiableApi({
      'POST /me/student-verification/email/confirm': () =>
        apiError(status, code, 'x'),
    });
    renderRoute(`/verify-student-email?token=bad-${code}`);
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
  });

  it('토큰이 없으면 요청 없이 오류를 보여준다', async () => {
    const { requests } = verifiableApi();
    renderRoute('/verify-student-email');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '인증 링크가 올바르지 않습니다',
    );
    expect(requests.some((r) => r.path.includes('confirm'))).toBe(false);
  });

  it('로그인 전에 링크를 열면 로그인 후 토큰이 있는 경로로 돌아온다', async () => {
    mockApi({
      'POST /auth/refresh': () => apiError(401, 'REFRESH_INVALID', 'x'),
    });
    const { router } = renderRoute('/verify-student-email?token=t1');
    await screen.findByRole('heading', { name: '로그인' });
    expect(router.state.location.state).toMatchObject({
      from: '/verify-student-email?token=t1',
    });
  });
});

describe('미인증 가드', () => {
  it('프로필 진입 시 /verify-student로 안내한다', async () => {
    mockApi({ ...unverifiedHandlers() });
    const { router } = renderRoute('/profile');
    expect(
      await screen.findByRole('heading', { level: 1, name: '재학생 인증' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/verify-student');
    expect(
      screen.getByText(/재학생 인증 후 쓸 수 있습니다/),
    ).toBeInTheDocument();
  });

  it('공고 목록은 보이고 배너는 재학생 인증을 안내하며 판정을 부르지 않는다', async () => {
    const { requests } = mockApi({
      ...unverifiedHandlers(),
      'GET /scholarships': () =>
        json(200, { items: [], total: 0, page: 1, limit: 20 }),
    });
    renderRoute('/');
    const banner = await screen.findByRole('note');
    expect(banner).toHaveTextContent(
      '재학생 인증을 하면 맞춤 판정을 쓸 수 있습니다.',
    );
    expect(
      within(banner).getByRole('link', { name: '재학생 인증' }),
    ).toHaveAttribute('href', '/verify-student');
    expect(
      await screen.findByRole('heading', { level: 2, name: '공고 목록' }),
    ).toBeInTheDocument();
    expect(requests.some((r) => r.path === '/me/judgments')).toBe(false);
  });

  it('서버가 403 STUDENT_NOT_VERIFIED로 답해도 같은 안내를 보여준다 (판정)', async () => {
    mockApi({
      ...loggedInHandlers(),
      'GET /me/judgments': () =>
        apiError(403, 'STUDENT_NOT_VERIFIED', '재학생 인증이 필요합니다'),
      'GET /scholarships': () =>
        json(200, { items: [], total: 0, page: 1, limit: 20 }),
    });
    renderRoute('/');
    expect(await screen.findByRole('note')).toHaveTextContent(
      '재학생 인증을 하면 맞춤 판정을 쓸 수 있습니다.',
    );
  });

  it('프로필 저장이 403 STUDENT_NOT_VERIFIED면 인증 화면으로 보낸다', async () => {
    mockApi({
      ...loggedInHandlers(),
      'GET /me/profile': () => apiError(404, 'NOT_FOUND', '없음'),
      'PUT /me/profile': () =>
        apiError(403, 'STUDENT_NOT_VERIFIED', '재학생 인증이 필요합니다'),
    });
    const user = userEvent.setup();
    renderRoute('/profile');
    await user.selectOptions(
      await screen.findByLabelText('재학 상태'),
      'enrolled',
    );
    await user.type(screen.getByLabelText('학년'), '3');
    await user.selectOptions(screen.getByLabelText('주전공'), 'history');
    await user.click(
      within(screen.getByRole('navigation', { name: '프로필 단계' })).getByRole(
        'button',
        { name: '소득' },
      ),
    );
    await user.click(screen.getByRole('button', { name: '저장' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: '재학생 인증' }),
    ).toBeInTheDocument();
  });
});
