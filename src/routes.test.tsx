import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { storeTestAdminKey } from './test/admin-fixtures';
import { json, mockApi } from './test/mock-api';
import { renderRoute } from './test/render-route';

describe('라우팅', () => {
  beforeEach(() => {
    // 관리자 화면은 키 확인 뒤에 보이므로 키가 맞는 BE로 둔다.
    storeTestAdminKey();
    mockApi({
      'GET /admin/session': () => json(204),
      'GET /admin/collection-runs': () => json(200, []),
      'GET /admin/collection-schedules': () => json(200, []),
    });
  });

  it.each([
    ['/', '맞춤 공고 목록'],
    ['/scholarships/42', '공고 상세'],
    ['/profile', '프로필'],
    ['/calendar', '마감 캘린더'],
    ['/admin', '관리자'],
    ['/admin/collection', '수집 실행'],
    ['/admin/scholarships/new', '공고 수동 등록'],
    ['/admin/review', '검수 목록'],
  ])('%s 경로는 "%s" 페이지를 렌더한다', async (path, title) => {
    renderRoute(path);
    expect(
      await screen.findByRole('heading', { level: 1, name: title }),
    ).toBeInTheDocument();
  });

  it('없는 경로는 404 페이지를 렌더한다', async () => {
    renderRoute('/no-such-page');
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: '페이지를 찾을 수 없습니다',
      }),
    ).toBeInTheDocument();
  });

  it('공통 레이아웃의 상단 내비를 보여준다', async () => {
    renderRoute('/');
    const nav = await screen.findByRole('navigation', { name: '주요 메뉴' });
    expect(nav).toBeInTheDocument();
  });

  it('공고 상세는 경로의 공고 ID를 보여준다', async () => {
    renderRoute('/scholarships/42');
    expect(await screen.findByText(/42/)).toBeInTheDocument();
  });

  it('레이아웃 하단에 서버 상태를 보여준다', async () => {
    renderRoute('/');
    expect(await screen.findByText('서버 정상')).toBeInTheDocument();
  });
});
