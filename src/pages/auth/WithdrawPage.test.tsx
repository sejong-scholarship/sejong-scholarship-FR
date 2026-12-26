import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it } from 'vitest';
import { getAccessToken, hasSessionFlag } from '../../auth/session';
import { loadClientOnly, saveClientOnly } from '../../profile/client-only';
import {
  loggedInHandlers,
  unverifiedHandlers,
  USER,
} from '../../test/auth-fixtures';
import { apiError, json, mockApi } from '../../test/mock-api';
import { renderRoute } from '../../test/render-route';

beforeAll(async () => {
  await import('../ProfilePage');
}, 60000);

async function submit(password: string) {
  await userEvent.type(await screen.findByLabelText('비밀번호'), password);
  await userEvent.click(screen.getByRole('button', { name: '탈퇴하기' }));
}

describe('회원 탈퇴', () => {
  it('비밀번호를 보내 탈퇴하고, 로그인과 브라우저에 둔 정보를 지운다', async () => {
    saveClientOnly(USER.id, { income_bracket: 3 });
    const { requests } = mockApi({
      ...loggedInHandlers(),
      'DELETE /me': () => json(204),
    });
    renderRoute('/withdraw');
    await submit('password-1234');
    expect(await screen.findByRole('status')).toHaveTextContent('탈퇴했습니다');
    const sent = requests.filter((r) => r.method === 'DELETE');
    expect(sent).toHaveLength(1);
    expect(sent[0]?.body).toEqual({ password: 'password-1234' });
    expect(sent[0]?.headers.get('Authorization')).toBe('Bearer tok-1');
    expect(getAccessToken()).toBeNull();
    expect(hasSessionFlag()).toBe(false);
    expect(loadClientOnly(USER.id)).toEqual({});
    expect(screen.getByRole('link', { name: '로그인' })).toBeInTheDocument();
  });

  it('비밀번호가 틀리면 한 번만 보내고 로그인은 유지한다', async () => {
    const { requests } = mockApi({
      ...loggedInHandlers(),
      'DELETE /me': () => apiError(401, 'INVALID_CREDENTIALS', '틀림'),
    });
    renderRoute('/withdraw');
    await submit('wrong-password');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '비밀번호가 맞지 않습니다.',
    );
    expect(requests.filter((r) => r.method === 'DELETE')).toHaveLength(1);
    // 앱 시작 때의 1번뿐
    expect(requests.filter((r) => r.path === '/auth/refresh')).toHaveLength(1);
    expect(screen.getByRole('button', { name: '로그아웃' })).toBeVisible();
  });

  it('토큰이 만료됐으면 새로 받아 다시 보낸다', async () => {
    let calls = 0;
    mockApi({
      ...loggedInHandlers(),
      'DELETE /me': () =>
        ++calls === 1 ? apiError(401, 'UNAUTHORIZED', '만료') : json(204),
    });
    renderRoute('/withdraw');
    await submit('password-1234');
    expect(await screen.findByRole('status')).toHaveTextContent('탈퇴했습니다');
    expect(calls).toBe(2);
  });

  it('비밀번호를 비우면 보내지 않는다', async () => {
    const { requests } = mockApi(loggedInHandlers());
    renderRoute('/withdraw');
    await userEvent.click(
      await screen.findByRole('button', { name: '탈퇴하기' }),
    );
    expect(
      await screen.findByText('비밀번호를 입력해 주세요.'),
    ).toBeInTheDocument();
    expect(requests.some((r) => r.method === 'DELETE')).toBe(false);
  });

  it('로그인 전이면 로그인 화면으로 보낸다', async () => {
    mockApi({});
    renderRoute('/withdraw');
    expect(
      await screen.findByRole('heading', { level: 1, name: '로그인' }),
    ).toBeInTheDocument();
  });

  it.each([
    ['/profile', loggedInHandlers],
    ['/verify-student', unverifiedHandlers],
  ])('%s 화면에 탈퇴 링크가 있다', async (path, handlers) => {
    mockApi({
      ...handlers(),
      'GET /me/profile': () => apiError(404, 'PROFILE_NOT_FOUND', '없음'),
    });
    renderRoute(path);
    await waitFor(() =>
      expect(screen.getByRole('link', { name: '회원 탈퇴' })).toHaveAttribute(
        'href',
        '/withdraw',
      ),
    );
  });
});
