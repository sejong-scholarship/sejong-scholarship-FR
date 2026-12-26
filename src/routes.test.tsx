import { screen, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { markSession } from './auth/session';
import { storeTestAdminSession } from './test/admin-fixtures';
import { CONTACT_EMAIL } from './pages/legal/contact';
import { apiError, json, mockApi } from './test/mock-api';
import { renderRoute } from './test/render-route';

// 지연 로드되는 프로필 화면을 미리 읽어 두어 첫 렌더가 느린 환경에서 시간 초과되지 않게 한다.
beforeAll(async () => {
  await import('./pages/ProfilePage');
}, 60000);

describe('라우팅', () => {
  beforeEach(() => {
    markSession();
    // 관리자 화면은 키 확인 뒤에 보이므로 키가 맞는 BE로 둔다.
    storeTestAdminSession();
    mockApi({
      'GET /scholarships': () =>
        json(200, { items: [], total: 0, page: 1, limit: 20 }),
      'GET /scholarships/:id': () => apiError(404, 'NOT_FOUND', '없음'),
      'POST /auth/refresh': () =>
        json(200, { accessToken: 't', expiresIn: 900 }),
      'GET /me': () =>
        json(200, {
          id: 'u1',
          email: 'a@sju.ac.kr',
          createdAt: '2026-12-17T00:00:00Z',
          studentVerification: {
            method: 'sju_email',
            verifiedAt: '2026-12-17T00:00:00Z',
          },
        }),
      'GET /me/profile': () => apiError(404, 'NOT_FOUND', '없음'),
      'GET /admin/notices': () =>
        json(200, { items: [], total: 0, page: 1, limit: 20 }),
      'GET /admin/collection-runs': () => json(200, []),
      'GET /admin/collection-schedules': () => json(200, []),
      'GET /admin/structuring-runs': () => json(200, { items: [] }),
    });
  });

  it.each([
    ['/', '내가 받을 수 있는 장학금을 근거와 함께 확인하세요'],
    ['/scholarships/42', '공고 상세'],
    ['/signup', '회원가입'],
    ['/verify-email', '메일 인증'],
    ['/verify-student', '재학생 인증'],
    ['/verify-student-email', '학교 메일 인증'],
    ['/profile', '프로필'],
    ['/calendar', '마감 캘린더'],
    ['/withdraw', '회원 탈퇴'],
    ['/terms', '이용약관'],
    ['/privacy', '개인정보 처리방침'],
    ['/admin', '관리자'],
    ['/admin/collection', '수집 실행'],
    ['/admin/structuring', '구조화 실행'],
    ['/admin/scholarships/new', '공고 수동 등록'],
    ['/admin/review', '검수 목록'],
    ['/admin/labeling', '정답셋 라벨링'],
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

  it('메뉴에 관리자 화면을 드러내지 않는다', async () => {
    renderRoute('/');
    await screen.findByRole('navigation', { name: '주요 메뉴' });
    expect(screen.queryByRole('link', { name: '관리자' })).toBeNull();
  });

  it('푸터에서 약관과 처리방침으로 갈 수 있다', async () => {
    renderRoute('/');
    const nav = await screen.findByRole('navigation', { name: '약관' });
    expect(within(nav).getByRole('link', { name: '이용약관' })).toHaveAttribute(
      'href',
      '/terms',
    );
    expect(
      within(nav).getByRole('link', { name: '개인정보 처리방침' }),
    ).toHaveAttribute('href', '/privacy');
  });

  it('푸터에 문의 메일이 있다', async () => {
    renderRoute('/');
    const footer = await screen.findByRole('contentinfo');
    expect(
      within(footer).getByRole('link', { name: CONTACT_EMAIL }),
    ).toHaveAttribute('href', `mailto:${CONTACT_EMAIL}`);
  });

  it('서버에 연결할 수 없을 때만 푸터에 알린다', async () => {
    mockApi({ 'GET /health': () => apiError(500, 'INTERNAL', '오류') });
    renderRoute('/');
    expect(
      await screen.findByRole('button', { name: '다시 확인' }),
    ).toBeInTheDocument();
  });
});
