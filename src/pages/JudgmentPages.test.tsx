import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { saveClientOnly } from '../profile/client-only';
import { loggedInHandlers } from '../test/auth-fixtures';
import { USER } from '../test/auth-fixtures';
import { apiError, json, mockApi, type MockRequest } from '../test/mock-api';
import { renderRoute } from '../test/render-route';
import type { ClientOnly } from '../profile/types';

const mk = (n: number, name: string, extra = {}) => ({
  id: `00000000-0000-4000-8000-00000000010${n}`,
  name,
  organization: '가상재단',
  category: 'internal',
  applyRoute: 'school',
  deadline: '2027-01-31T14:59:59.000Z',
  amountSummary: null,
  url: 'https://example.com/n',
  postedAt: '2026-12-01T00:00:00.000Z',
  ...extra,
});
const A = mk(1, '지원가능장학');
const B = mk(2, '확인필요장학');
const C = mk(3, '지원불가장학');
const D = mk(4, '소득장학');
const list = (items: object[]) => () =>
  json(200, { items, total: items.length, page: 1, limit: 100 });

const j = (id: string, result: string, over = {}) => ({
  scholarshipId: id,
  result,
  conditions: [],
  selfChecks: [],
  unparsed: [],
  deadlinePassed: false,
  duplicate: { result: 'ok', reasons: [], affectsExisting: [] },
  ...over,
});
// JDG-1 경량 판정: 사유·근거 문장 없이 개수만
const sm = (id: string, result: string, over = {}) => ({
  scholarshipId: id,
  result,
  conditions: [],
  selfChecksCount: 0,
  unparsedCount: 0,
  deadlinePassed: false,
  duplicate: { result: 'ok', affectsExistingCount: 0 },
  ...over,
});
const incomeRow = {
  path: 'conditions[1]',
  type: 'income',
  state: 'client_side',
  reason: '소득은 브라우저가 판정합니다',
  evidence: { quote: '소득분위 5구간 이하' },
  criteria: { basis: 'kosaf_bracket', max: 5 },
};
const { reason: _r, evidence: _e, ...incomeLite } = incomeRow;
const judgmentList = {
  profileUpdatedAt: '2026-12-17T00:00:00.000Z',
  items: [
    sm(A.id, 'eligible'),
    sm(B.id, 'check_needed'),
    sm(C.id, 'ineligible'),
    sm(D.id, 'needs_client', { conditions: [incomeLite] }),
  ],
};

function api(extra: Record<string, (r: MockRequest) => Response> = {}) {
  return mockApi({
    ...loggedInHandlers(),
    'GET /scholarships': list([A, B, C, D]),
    'GET /me/judgments': () => json(200, judgmentList),
    ...extra,
  });
}

describe('목록 맞춤 판정', () => {
  it('JDG-1만 쓰고 공고별 JDG-2는 부르지 않는다', async () => {
    const { requests } = api();
    renderRoute('/');
    await screen.findByText('지원가능장학');
    expect(
      requests
        .filter((r) => r.path.startsWith('/me/judgments'))
        .map((r) => r.path),
    ).toEqual(['/me/judgments']);
  });

  it('배지를 보여주고 기본은 지원 가능 + 확인 필요만 보여준다', async () => {
    api();
    renderRoute('/');
    expect(await screen.findByText('지원가능장학')).toBeInTheDocument();
    expect(screen.getByText('확인필요장학')).toBeInTheDocument();
    expect(screen.queryByText('지원불가장학')).toBeNull();
    // 소득 값이 없는 소득 조건은 확인 필요
    expect(screen.getByText('소득장학')).toBeInTheDocument();
    const item = screen.getByText('지원가능장학').closest('li')!;
    expect(within(item).getByText('지원 가능')).toBeInTheDocument();
    expect(
      within(screen.getByText('소득장학').closest('li')!).getByText(
        '확인 필요',
      ),
    ).toBeInTheDocument();
  });

  it('판정 화면 배너에 받은 공고 전체의 판정 건수를 보여준다', async () => {
    api();
    renderRoute('/');
    await screen.findByText('지원가능장학');
    expect(
      screen.getByRole('heading', { level: 1, name: '공고 목록' }),
    ).toBeInTheDocument();
    const stats = within(screen.getByRole('list', { name: '판정 요약' }));
    expect(stats.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      '1지원 가능',
      '2확인 필요',
      '4전체',
    ]);
  });

  it('판정 필터를 바꾸면 지원 불가도 볼 수 있고, 기존 구분 필터는 서버로 간다', async () => {
    const { requests } = api();
    const user = userEvent.setup();
    renderRoute('/');
    await screen.findByText('지원가능장학');
    await user.selectOptions(screen.getByLabelText('맞춤 판정'), 'ineligible');
    expect(await screen.findByText('지원불가장학')).toBeInTheDocument();
    expect(screen.queryByText('지원가능장학')).toBeNull();
    expect(
      within(screen.getByText('지원불가장학').closest('li')!).getByText(
        '지원 불가',
      ),
    ).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('구분'), 'external_direct');
    await waitFor(() =>
      expect(
        requests
          .filter((r) => r.path === '/scholarships')
          .at(-1)!
          .query.get('category'),
      ).toBe('external_direct'),
    );
  });

  it('브라우저에 저장된 소득분위로 소득 조건을 합성한다', async () => {
    saveClientOnly(USER.id, { income_bracket: 9 } satisfies ClientOnly);
    api();
    const user = userEvent.setup();
    renderRoute('/');
    await screen.findByText('지원가능장학');
    // 소득 9 > 5 → 지원 불가로 바뀌어 기본 목록에서 빠진다
    expect(screen.queryByText('소득장학')).toBeNull();
    await user.selectOptions(screen.getByLabelText('맞춤 판정'), 'ineligible');
    expect(await screen.findByText('소득장학')).toBeInTheDocument();
  });

  it('마감된 공고는 마감 배지를 보여준다', async () => {
    mockApi({
      ...loggedInHandlers(),
      'GET /scholarships': list([A]),
      'GET /me/judgments': () =>
        json(200, {
          ...judgmentList,
          items: [sm(A.id, 'eligible', { deadlinePassed: true })],
        }),
    });
    renderRoute('/');
    const li = (await screen.findByText('지원가능장학')).closest('li')!;
    expect(within(li).getByText('마감')).toBeInTheDocument();
  });

  it('지원 가능이 0건이면 확인 필요 공고 보기를 안내한다', async () => {
    mockApi({
      ...loggedInHandlers(),
      'GET /scholarships': list([C]),
      'GET /me/judgments': () =>
        json(200, { ...judgmentList, items: [sm(C.id, 'ineligible')] }),
    });
    const user = userEvent.setup();
    renderRoute('/');
    expect(
      await screen.findByText('지원 가능한 공고가 없습니다'),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: '확인 필요 공고 보기' }),
    );
    expect(screen.getByLabelText('맞춤 판정')).toHaveValue('check_needed');
  });

  it('프로필이 없으면 배지 없이 전체 목록과 입력 유도 배너를 보여준다', async () => {
    mockApi({
      ...loggedInHandlers(),
      'GET /scholarships': list([A, C]),
      'GET /me/judgments': () => apiError(404, 'PROFILE_NOT_FOUND', 'x'),
    });
    renderRoute('/');
    expect(await screen.findByText('지원불가장학')).toBeInTheDocument();
    expect(screen.getByText('지원가능장학')).toBeInTheDocument();
    expect(screen.queryByText('지원 가능')).toBeNull();
    expect(screen.queryByLabelText('맞춤 판정')).toBeNull();
    expect(screen.getByRole('link', { name: '프로필 입력' })).toHaveAttribute(
      'href',
      '/profile',
    );
  });

  it('로그인하지 않았으면 판정을 부르지 않고 배너만 보여준다', async () => {
    const { requests } = mockApi({
      'POST /auth/refresh': () => apiError(401, 'REFRESH_INVALID', 'x'),
      'GET /scholarships': list([A]),
    });
    renderRoute('/');
    expect(await screen.findByText('지원가능장학')).toBeInTheDocument();
    expect(screen.getByText(/맞춤 판정을 볼 수 있습니다/)).toBeInTheDocument();
    expect(requests.some((r) => r.path.startsWith('/me/judgments'))).toBe(
      false,
    );
  });

  it('판정 요청이 실패하면 재시도할 수 있고 목록은 보인다', async () => {
    let calls = 0;
    mockApi({
      ...loggedInHandlers(),
      'GET /scholarships': list([A]),
      'GET /me/judgments': () => {
        calls += 1;
        return calls === 1
          ? apiError(500, 'INTERNAL', 'x')
          : json(200, judgmentList);
      },
    });
    const user = userEvent.setup();
    renderRoute('/');
    expect(await screen.findByText('지원가능장학')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: '다시 시도' }));
    await waitFor(() =>
      expect(screen.getByLabelText('맞춤 판정')).toBeInTheDocument(),
    );
  });
});

const BODY =
  '지원 자격\n직전학기 평점   3.5점\n이상인 자.\n소득분위 5구간 이하인 학생.\n장애인 또는 국가보훈 대상자.';
const detail = {
  ...A,
  record: {},
  bodyText: BODY,
  attachments: [],
};
const detailJudgment = j(A.id, 'needs_client', {
  conditions: [
    {
      path: 'conditions[0]',
      type: 'gpa',
      state: 'unmet',
      reason: '직전학기 평점 3.2 < 기준 3.5',
      evidence: { quote: '직전학기 평점 3.5점 이상인 자' },
    },
    incomeRow,
    {
      path: 'conditions[2]',
      type: 'any_of',
      state: 'client_side',
      reason: '묶음',
      evidence: null,
    },
    {
      path: 'conditions[2].any_of[0][0]',
      type: 'special_status',
      state: 'client_side',
      reason: '브라우저 판정',
      evidence: { quote: '장애인 또는 국가보훈 대상자' },
      criteria: { any_of: ['disabled', 'veteran_family'] },
    },
    {
      path: 'conditions[2].any_of[1][0]',
      type: 'enrollment',
      state: 'met',
      reason: '재학',
      evidence: { quote: '본문에 없는 근거 문장' },
    },
  ],
  selfChecks: [{ text: '징계 사실이 없어야 함', evidence: null }],
  unparsed: [{ text: '어학 성적 제출', evidence: null }],
});
const detailApi = (jd: object = detailJudgment) =>
  mockApi({
    ...loggedInHandlers(),
    'GET /scholarships/:id': () => json(200, detail),
    'GET /me/judgments/:id': () => json(200, jd),
  });

describe('상세 조건별 판정', () => {
  it('조건 목록에 요약·판정·이유·근거를 보여주고 any_of는 묶음으로 보여준다', async () => {
    saveClientOnly(USER.id, { income_bracket: 5 });
    detailApi();
    renderRoute(`/scholarships/${A.id}`);
    const table = await screen.findByRole('list', { name: '조건별 판정' });
    expect(
      within(table).getByText('직전학기 평점 3.2 < 기준 3.5'),
    ).toBeInTheDocument();
    // 요약 문구(기준값)와 근거 문장이 각각 한 번씩
    expect(
      within(table).getByText('학자금 지원구간 5구간 이하'),
    ).toBeInTheDocument();
    expect(within(table).getByText('소득분위 5구간 이하')).toBeInTheDocument();
    expect(
      within(table).getByText('소득분위 5구간 ≤ 기준 5구간'),
    ).toBeInTheDocument();
    expect(within(table).getByText('다음 중 하나 충족')).toBeInTheDocument();
    expect(
      within(table).getByText(/특수자격: 장애인 · 국가보훈/),
    ).toBeInTheDocument();
    expect(within(table).getAllByText(/선택지/)).toHaveLength(2);
    // 근거 문장
    expect(
      within(table).getByText('직전학기 평점 3.5점 이상인 자'),
    ).toBeInTheDocument();
    // 서버가 불충족 판정 → 종합은 지원 불가가 아니라 서버 result(needs_client)를 합성한 결과
    expect(screen.getByText('종합 결과').parentElement).toHaveTextContent(
      '지원 불가',
    );
  });

  it('근거 문장을 본문에서 공백 정규화로 찾아 하이라이트하고 클릭하면 이동한다', async () => {
    detailApi();
    const user = userEvent.setup();
    renderRoute(`/scholarships/${A.id}`);
    const body = await screen.findByTestId('notice-body');
    await screen.findByRole('list', { name: '조건별 판정' });
    const marks = body.querySelectorAll('mark');
    expect(marks.length).toBeGreaterThanOrEqual(2);
    expect(marks[0]).toHaveTextContent('직전학기 평점 3.5점 이상인 자');
    // 못 찾은 근거는 문장만 표시
    expect(screen.getByText('본문에 없는 근거 문장')).toBeInTheDocument();
    expect(
      screen.getByText('본문에서 위치를 찾지 못했습니다'),
    ).toBeInTheDocument();

    const scrolled: Element[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this);
    };
    await user.click(
      screen.getByRole('button', { name: '직전학기 평점 3.5점 이상인 자' }),
    );
    expect(scrolled[0]).toBe(marks[0]);
    expect(marks[0]).toHaveFocus();
  });

  it('특수자격 해당 없음 / 선택에 따라 결과가 바뀐다', async () => {
    saveClientOnly(USER.id, { special_status_none: true });
    detailApi(
      j(A.id, 'needs_client', {
        conditions: [
          {
            path: 'conditions[0]',
            type: 'special_status',
            state: 'client_side',
            reason: 'x',
            evidence: null,
            criteria: { any_of: ['disabled'] },
          },
        ],
      }),
    );
    renderRoute(`/scholarships/${A.id}`);
    const table = await screen.findByRole('list', { name: '조건별 판정' });
    expect(within(table).getByText('불충족')).toBeInTheDocument();
    expect(screen.getByText('종합 결과').parentElement).toHaveTextContent(
      '지원 불가',
    );
  });

  it('자가확인은 체크리스트, unparsed는 직접 확인 필요 목록과 원문 링크로 보여준다', async () => {
    detailApi();
    const user = userEvent.setup();
    renderRoute(`/scholarships/${A.id}`);
    const box = await screen.findByRole('checkbox', {
      name: /징계 사실이 없어야 함/,
    });
    expect(box).not.toBeChecked();
    await user.click(box);
    expect(box).toBeChecked();
    expect(screen.getByText('직접 확인 필요')).toBeInTheDocument();
    expect(screen.getByText('어학 성적 제출')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '원문 보기' })).toHaveAttribute(
      'href',
      A.url,
    );
    expect(
      screen.getByText(/최종 자격 여부는 반드시 담당 부서/),
    ).toBeInTheDocument();
  });

  it('로그인하지 않았거나 프로필이 없으면 안내만 보여준다', async () => {
    mockApi({
      'POST /auth/refresh': () => apiError(401, 'REFRESH_INVALID', 'x'),
      'GET /scholarships/:id': () => json(200, detail),
    });
    renderRoute(`/scholarships/${A.id}`);
    expect(
      await screen.findByText(/이 공고의 맞춤 판정을 볼 수 있습니다/),
    ).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: '조건별 판정' })).toBeNull();
    expect(
      screen.getByRole('link', { name: '내 조건으로 보기' }),
    ).toHaveAttribute('href', '/login');
  });

  it('프로필이 없으면(PROFILE_NOT_FOUND) 프로필 입력을 안내한다', async () => {
    mockApi({
      ...loggedInHandlers(),
      'GET /scholarships/:id': () => json(200, detail),
      'GET /me/judgments/:id': () => apiError(404, 'PROFILE_NOT_FOUND', 'x'),
    });
    renderRoute(`/scholarships/${A.id}`);
    expect(
      await screen.findByRole('link', { name: '내 조건으로 보기' }),
    ).toHaveAttribute('href', '/profile');
  });
});

describe('접힌 본문', () => {
  it('길면 펼치기 버튼을 보여주고, 근거를 누르면 펼친 뒤 이동한다', async () => {
    const height = vi
      .spyOn(Element.prototype, 'scrollHeight', 'get')
      .mockReturnValue(1000);
    detailApi();
    const user = userEvent.setup();
    renderRoute(`/scholarships/${A.id}`);
    const toggle = await screen.findByRole('button', {
      name: '본문 전체 펼치기',
    });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    const body = screen.getByTestId('notice-body');
    expect(body).toHaveClass('overflow-hidden');

    let clippedAtScroll: boolean | undefined;
    Element.prototype.scrollIntoView = () => {
      clippedAtScroll = body.classList.contains('overflow-hidden');
    };
    await user.click(
      await screen.findByRole('button', {
        name: '직전학기 평점 3.5점 이상인 자',
      }),
    );
    expect(clippedAtScroll).toBe(false);
    expect(screen.getByRole('button', { name: '본문 접기' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    height.mockRestore();
  });
});

describe('브라우저 전용 값은 서버로 가지 않는다', () => {
  it('목록·상세를 보는 동안 어떤 요청에도 소득·특수자격 값이 실리지 않는다', async () => {
    saveClientOnly(USER.id, {
      income_bracket: 7,
      median_income_pct: 123.45,
      special_status: ['disabled'],
      special_status_none: false,
    });
    const { requests } = api({
      'GET /scholarships/:id': () => json(200, detail),
      'GET /me/judgments/:id': () => json(200, detailJudgment),
    });
    const user = userEvent.setup();
    renderRoute('/');
    await screen.findByText('지원가능장학');
    await user.click(screen.getByRole('link', { name: '지원가능장학' }));
    await screen.findByRole('list', { name: '조건별 판정' });
    expect(requests.length).toBeGreaterThan(3);
    for (const r of requests) {
      const text =
        JSON.stringify(r.body ?? '') +
        r.path +
        r.query.toString() +
        [...r.headers.entries()].join(',');
      for (const needle of [
        'income',
        'median',
        'special',
        'disabled',
        '123.45',
      ])
        expect(text).not.toContain(needle);
      if (r.method !== 'GET') expect(r.path).toBe('/auth/refresh');
    }
  });
});
