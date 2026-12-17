import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { loadAdminKey } from '../../admin/admin-key';
import { storeTestAdminKey, TEST_ADMIN_KEY } from '../../test/admin-fixtures';
import { apiError, json, mockApi } from '../../test/mock-api';
import { renderRoute } from '../../test/render-route';

const sessionOkOnlyFor = (key: string) => ({
  'GET /admin/session': ({ headers }: { headers: Headers }) =>
    headers.get('x-admin-token') === key
      ? json(204)
      : apiError(404, 'NOT_FOUND', 'Cannot GET /admin/session'),
});

describe('관리자 키', () => {
  it('키가 없으면 키 입력 폼을 보여주고 관리자 화면은 숨긴다', async () => {
    const { requests } = mockApi(sessionOkOnlyFor(TEST_ADMIN_KEY));
    renderRoute('/admin/collection');
    expect(await screen.findByLabelText('관리자 키')).toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: '관리자 메뉴' }),
    ).toBeNull();
    expect(requests.some((r) => r.path.startsWith('/admin'))).toBe(false);
  });

  it('틀린 키(404)면 오류를 보여주고 저장하지 않는다', async () => {
    mockApi(sessionOkOnlyFor(TEST_ADMIN_KEY));
    renderRoute('/admin');
    await userEvent.type(await screen.findByLabelText('관리자 키'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: '확인' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '관리자 키가 맞지 않습니다',
    );
    expect(loadAdminKey()).toBeNull();
  });

  it('맞는 키면 저장하고 관리자 화면을 보여준다', async () => {
    const { requests } = mockApi(sessionOkOnlyFor(TEST_ADMIN_KEY));
    renderRoute('/admin');
    await userEvent.type(
      await screen.findByLabelText('관리자 키'),
      TEST_ADMIN_KEY,
    );
    await userEvent.click(screen.getByRole('button', { name: '확인' }));
    expect(
      await screen.findByRole('navigation', { name: '관리자 메뉴' }),
    ).toBeInTheDocument();
    expect(loadAdminKey()).toBe(TEST_ADMIN_KEY);
    const session = requests.find((r) => r.path === '/admin/session');
    expect(session?.headers.get('x-admin-token')).toBe(TEST_ADMIN_KEY);
  });

  it('저장된 키가 서버에서 거부되면(404) 다시 입력받는다', async () => {
    storeTestAdminKey();
    mockApi(sessionOkOnlyFor('other-key'));
    renderRoute('/admin');
    expect(await screen.findByLabelText('관리자 키')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      '저장된 관리자 키가 맞지 않습니다',
    );
    expect(loadAdminKey()).toBeNull();
  });

  it('"키 지우기"를 누르면 키를 지우고 입력 폼으로 돌아간다', async () => {
    storeTestAdminKey();
    mockApi(sessionOkOnlyFor(TEST_ADMIN_KEY));
    renderRoute('/admin');
    await userEvent.click(
      await screen.findByRole('button', { name: '키 지우기' }),
    );
    expect(await screen.findByLabelText('관리자 키')).toBeInTheDocument();
    await waitFor(() => expect(loadAdminKey()).toBeNull());
  });
});
