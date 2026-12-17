import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { apiError, json, mockApi } from '../test/mock-api';
import { renderRoute } from '../test/render-route';

const item = {
  id: '11111111-1111-4111-8111-111111111111',
  name: '가상 장학금',
  organization: '가상재단',
  category: 'external_direct',
  applyRoute: 'institution',
  deadline: '2027-01-31T14:59:59.000Z',
  amountSummary: '300만원',
  url: 'https://example.com/n/1',
  postedAt: '2026-12-01T00:00:00.000Z',
};

const refreshFail = {
  'POST /auth/refresh': () => apiError(401, 'REFRESH_INVALID', 'x'),
};

describe('공고 목록', () => {
  it('게시 공고가 없으면 빈 상태를 보여준다', async () => {
    mockApi({
      ...refreshFail,
      'GET /scholarships': () =>
        json(200, { items: [], total: 0, page: 1, limit: 20 }),
    });
    renderRoute('/');
    expect(
      await screen.findByText('아직 게시된 공고가 없습니다'),
    ).toBeInTheDocument();
  });

  it('공고를 보여주고 필터·정렬을 쿼리로 보낸다', async () => {
    const { requests } = mockApi({
      ...refreshFail,
      'GET /scholarships': () =>
        json(200, { items: [item], total: 1, page: 1, limit: 20 }),
    });
    const user = userEvent.setup();
    renderRoute('/');
    expect(
      await screen.findByRole('link', { name: '가상 장학금' }),
    ).toHaveAttribute('href', `/scholarships/${item.id}`);
    const first = requests.find((r) => r.path === '/scholarships')!;
    expect(first.query.get('deadline')).toBe('open');
    expect(first.query.get('sort')).toBe('deadline');

    await user.selectOptions(screen.getByLabelText('구분'), 'internal');
    await user.selectOptions(screen.getByLabelText('신청 경로'), 'school');
    await user.selectOptions(screen.getByLabelText('정렬'), 'recent');
    await user.click(screen.getByLabelText('마감된 공고 포함'));
    await waitFor(() => {
      const last = requests.filter((r) => r.path === '/scholarships').at(-1)!;
      expect(last.query.get('category')).toBe('internal');
      expect(last.query.get('applyRoute')).toBe('school');
      expect(last.query.get('sort')).toBe('recent');
      expect(last.query.get('deadline')).toBe('all');
    });
  });

  it('불러오기에 실패하면 재시도 버튼을 보여준다', async () => {
    mockApi({
      ...refreshFail,
      'GET /scholarships': () => apiError(500, 'INTERNAL', 'x'),
    });
    renderRoute('/');
    expect(
      await screen.findByRole('button', { name: '다시 시도' }),
    ).toBeInTheDocument();
  });
});

describe('공고 상세', () => {
  it('기본 정보·본문·원문 링크를 보여준다', async () => {
    mockApi({
      ...refreshFail,
      'GET /scholarships/:id': () =>
        json(200, {
          ...item,
          record: {},
          bodyText: '본문 내용입니다',
          attachments: [{ name: 'a.pdf', kind: 'pdf' }],
        }),
    });
    renderRoute(`/scholarships/${item.id}`);
    expect(await screen.findByText('본문 내용입니다')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '원문 보기' })).toHaveAttribute(
      'href',
      item.url,
    );
    expect(screen.getByText('a.pdf (pdf)')).toBeInTheDocument();
  });

  it.each(['javascript:alert(1)', 'data:text/html,x', 'ftp://example.com/a'])(
    'http·https가 아닌 원문 주소(%s)는 링크로 만들지 않고 텍스트로 보여준다',
    async (url) => {
      mockApi({
        ...refreshFail,
        'GET /scholarships/:id': () =>
          json(200, {
            ...item,
            url,
            record: {},
            bodyText: '본문',
            attachments: [],
          }),
      });
      renderRoute(`/scholarships/${item.id}`);
      expect(await screen.findByText('본문')).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: '원문 보기' })).toBeNull();
      expect(screen.getByText(url, { exact: false })).toBeInTheDocument();
    },
  );

  it('없는 공고는 안내를 보여준다', async () => {
    mockApi({
      ...refreshFail,
      'GET /scholarships/:id': () => apiError(404, 'NOT_FOUND', 'x'),
    });
    renderRoute('/scholarships/nope');
    expect(
      await screen.findByText('공고를 찾을 수 없습니다'),
    ).toBeInTheDocument();
  });
});
