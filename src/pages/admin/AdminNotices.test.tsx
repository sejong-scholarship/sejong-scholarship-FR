import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  storeTestAdminSession,
  TEST_ADMIN_TOKEN,
} from '../../test/admin-fixtures';
import { apiError, json, mockApi } from '../../test/mock-api';
import { renderRoute } from '../../test/render-route';

const base = {
  id: '22222222-2222-4222-8222-222222222222',
  source: 'manual',
  sourceId: 'x',
  url: null,
  title: '가상 수동 공고',
  organization: null,
  postedAt: null,
  noticeType: 'application',
  status: 'structured',
  statusReason: null,
  needsReview: true,
  currentRecordId: null,
  updatedAt: '2026-12-17T00:00:00.000Z',
};

const common = {
  'POST /auth/refresh': () => apiError(401, 'REFRESH_INVALID', 'x'),
};

const pdf = (name: string, size = 100) => {
  const f = new File(['%PDF-1.4'], name, { type: 'application/pdf' });
  Object.defineProperty(f, 'size', { value: size });
  return f;
};

describe('관리자 공고 수동 등록', () => {
  it('필수 항목이 비면 검증 오류, 요청 없음', async () => {
    storeTestAdminSession();
    const { requests } = mockApi(common);
    const user = userEvent.setup();
    renderRoute('/admin/scholarships/new');
    await user.click(await screen.findByRole('button', { name: '등록' }));
    expect(
      await screen.findByText('제목을 입력하세요. (500자 이하)'),
    ).toBeInTheDocument();
    expect(screen.getByText('본문을 입력하세요.')).toBeInTheDocument();
    expect(
      requests.some((r) => r.method === 'POST' && r.path === '/admin/notices'),
    ).toBe(false);
  });

  it('PDF가 아니거나 20MB 초과·4개 이상이면 클라이언트에서 거부한다', async () => {
    storeTestAdminSession();
    mockApi(common);
    const user = userEvent.setup({ applyAccept: false });
    renderRoute('/admin/scholarships/new');
    const input = await screen.findByLabelText('첨부 PDF (선택)');
    await user.upload(input, new File(['x'], 'a.hwp'));
    expect(
      await screen.findByText('a.hwp: PDF 파일만 올릴 수 있습니다.'),
    ).toBeInTheDocument();
    await user.upload(input, pdf('big.pdf', 21 * 1024 * 1024));
    expect(
      await screen.findByText('big.pdf: 20MB를 넘는 파일은 올릴 수 없습니다.'),
    ).toBeInTheDocument();
    await user.upload(input, [
      pdf('1.pdf'),
      pdf('2.pdf'),
      pdf('3.pdf'),
      pdf('4.pdf'),
    ]);
    expect(
      await screen.findByText('PDF는 최대 3개까지 올릴 수 있습니다.'),
    ).toBeInTheDocument();
  });

  it('multipart(files 필드)와 관리자 토큰으로 등록한다', async () => {
    storeTestAdminSession();
    const { requests } = mockApi({
      ...common,
      'POST /admin/notices': () => json(201, { ...base, status: 'collected' }),
    });
    const user = userEvent.setup();
    renderRoute('/admin/scholarships/new');
    await user.type(await screen.findByLabelText('제목'), '가상 공고');
    await user.type(screen.getByLabelText('본문'), '본문');
    await user.upload(screen.getByLabelText('첨부 PDF (선택)'), pdf('a.pdf'));
    await user.click(screen.getByRole('button', { name: '등록' }));
    expect(await screen.findByText(/등록했습니다/)).toBeInTheDocument();
    const req = requests.find(
      (r) => r.path === '/admin/notices' && r.method === 'POST',
    )!;
    expect(req.headers.get('Authorization')).toBe(`Bearer ${TEST_ADMIN_TOKEN}`);
    expect(req.formData?.get('title')).toBe('가상 공고');
    expect(req.formData?.getAll('files')).toHaveLength(1);
  });

  it('서버 FILE_REJECTED를 보여준다', async () => {
    storeTestAdminSession();
    mockApi({
      ...common,
      'POST /admin/notices': () =>
        apiError(400, 'FILE_REJECTED', 'a.pdf는 PDF가 아닙니다'),
    });
    const user = userEvent.setup();
    renderRoute('/admin/scholarships/new');
    await user.type(await screen.findByLabelText('제목'), '가상 공고');
    await user.type(screen.getByLabelText('본문'), '본문');
    await user.upload(screen.getByLabelText('첨부 PDF (선택)'), pdf('a.pdf'));
    await user.click(screen.getByRole('button', { name: '등록' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '첨부파일이 거부되었습니다: a.pdf는 PDF가 아닙니다',
    );
  });
});

describe('관리자 검수', () => {
  it('목록을 필터·검색 쿼리로 요청하고 빈 상태를 보여준다', async () => {
    storeTestAdminSession();
    const { requests } = mockApi({
      ...common,
      'GET /admin/notices': (req) =>
        json(200, {
          items: req.query.get('status') === 'failed' ? [] : [base],
          total: req.query.get('status') === 'failed' ? 0 : 1,
          page: 1,
          limit: 20,
        }),
    });
    const user = userEvent.setup();
    renderRoute('/admin/review');
    expect(
      await screen.findByRole('link', { name: '가상 수동 공고' }),
    ).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('상태'), 'failed');
    expect(
      await screen.findByText('검수할 공고가 없습니다'),
    ).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('상태'), '');
    await user.selectOptions(screen.getByLabelText('출처'), 'manual');
    await user.type(screen.getByLabelText('제목 검색'), '가상{Enter}');
    await waitFor(() => {
      const last = requests.filter((r) => r.path === '/admin/notices').at(-1)!;
      expect(last.query.get('source')).toBe('manual');
      expect(last.query.get('q')).toBe('가상');
    });
  });

  it('원문 주소가 http·https가 아니면 링크로 만들지 않는다', async () => {
    storeTestAdminSession();
    mockApi({
      ...common,
      'GET /admin/notices/:id': () =>
        json(200, {
          ...base,
          url: 'javascript:alert(1)',
          bodyText: '가상 원문 내용',
          attachments: [],
          firstSeenAt: base.updatedAt,
          fetchedAt: base.updatedAt,
          records: [],
        }),
    });
    renderRoute(`/admin/review/${base.id}`);
    expect(await screen.findByText('가상 원문 내용')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '원문 링크' })).toBeNull();
    expect(
      screen.getByText('javascript:alert(1)', { exact: false }),
    ).toBeInTheDocument();
  });

  it('http 원문 주소는 링크로 보여준다', async () => {
    storeTestAdminSession();
    mockApi({
      ...common,
      'GET /admin/notices/:id': () =>
        json(200, {
          ...base,
          url: 'http://example.com/a',
          bodyText: '가상 원문 내용',
          attachments: [],
          firstSeenAt: base.updatedAt,
          fetchedAt: base.updatedAt,
          records: [],
        }),
    });
    renderRoute(`/admin/review/${base.id}`);
    expect(
      await screen.findByRole('link', { name: '원문 링크' }),
    ).toHaveAttribute('href', 'http://example.com/a');
  });

  it('게시가 NO_RECORD 409면 안내를 보여주고, 숨김은 성공한다', async () => {
    storeTestAdminSession();
    const { requests } = mockApi({
      ...common,
      'GET /admin/notices/:id': () =>
        json(200, {
          ...base,
          bodyText: '가상 원문 내용',
          attachments: [{ name: 'a.pdf', kind: 'pdf', text: '추출 텍스트' }],
          firstSeenAt: base.updatedAt,
          fetchedAt: base.updatedAt,
          records: [],
        }),
      'PATCH /admin/notices/:id/status': (req) =>
        (req.body as { status: string }).status === 'published'
          ? apiError(409, 'NO_RECORD', '구조화 결과 없음')
          : json(200, { ...base, status: 'hidden' }),
    });
    const user = userEvent.setup();
    renderRoute(`/admin/review/${base.id}`);
    expect(await screen.findByText('가상 원문 내용')).toBeInTheDocument();
    expect(
      screen.getByText('아직 구조화 결과가 없습니다.'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '게시' }));
    expect(
      await screen.findByText(/구조화 결과가 없어 게시할 수 없습니다/),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '숨김' }));
    expect(await screen.findByText('숨겼습니다.')).toBeInTheDocument();
    expect(requests.filter((r) => r.method === 'PATCH')).toHaveLength(2);
  });
});
