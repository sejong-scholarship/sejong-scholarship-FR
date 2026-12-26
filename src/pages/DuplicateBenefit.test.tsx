import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { loggedInHandlers } from '../test/auth-fixtures';
import { json, mockApi } from '../test/mock-api';
import { renderRoute } from '../test/render-route';

const ID = '00000000-0000-4000-8000-000000000201';
const OTHER = '00000000-0000-4000-8000-000000000202';
const sch = {
  id: ID,
  name: '성적향상장학금',
  organization: '세종대',
  category: 'internal',
  applyRoute: 'school',
  deadline: '2027-01-31T14:59:59.000Z',
  amountSummary: '100만원',
  url: 'https://example.com/n',
  postedAt: '2026-12-01T00:00:00.000Z',
};
const BODY =
  '장학금액 100만원. 타장학금 수혜자는 등록금 범위 내에서 차액 지급. 타장학금을 전액 수혜한 자 제외.';
const detail = { ...sch, record: {}, bodyText: BODY, attachments: [] };

const ev = (quote: string) => ({ quote });
const dup = (over: object = {}) => ({
  result: 'ok',
  reasons: [],
  affectsExisting: [],
  ...over,
});
const judgment = (duplicate: object, over: object = {}) => ({
  scholarshipId: ID,
  result: 'eligible',
  conditions: [],
  selfChecks: [],
  unparsed: [],
  deadlinePassed: false,
  duplicate,
  ...over,
});
const profile = (receipts: object[]) => ({
  enrollment_status: 'enrolled',
  grade_level: 3,
  departments: [],
  terms: [],
  receipts,
});
const RECEIPT = {
  name: '국가장학금',
  term: { year: 2026, semester: 2 },
  nature: 'tuition',
  amount_krw: 3000000,
};

function setup(jd: object, receipts: object[] = [RECEIPT]) {
  return mockApi({
    ...loggedInHandlers(),
    'GET /scholarships/:id': () => json(200, detail),
    'GET /me/judgments/:id': () => json(200, jd),
    'GET /me/profile': () => json(200, profile(receipts)),
  });
}
const card = async () =>
  within(await screen.findByRole('region', { name: '중복수혜' }));

describe('상세 중복수혜 카드', () => {
  it('ok: 문제 없음 문구', async () => {
    setup(judgment(dup()));
    renderRoute(`/scholarships/${ID}`);
    const c = await card();
    expect(await c.findByText(/같이 받아도 됨/)).toBeInTheDocument();
    expect(c.queryByTestId('amount-compare')).toBeNull();
  });

  it('수혜 이력이 없으면 입력 안내와 프로필 링크', async () => {
    setup(judgment(dup()), []);
    renderRoute(`/scholarships/${ID}`);
    const c = await card();
    expect(
      await c.findByText(
        /수혜 중인 장학금을 입력하면 중복 여부를 확인할 수 있습니다/,
      ),
    ).toBeInTheDocument();
    expect(c.getByRole('link', { name: '수혜 이력 입력' })).toHaveAttribute(
      'href',
      '/profile',
    );
    expect(c.queryByText(/같이 받아도 됨/)).toBeNull();
  });

  it('reduced: 원래 금액 → 예상 금액, 규칙 근거는 본문 하이라이트와 연결', async () => {
    setup(
      judgment(
        dup({
          result: 'reduced',
          originalAmountKrw: 1000000,
          expectedAmountKrw: 400000,
          reasons: [
            {
              rule: 'tuition_cap_difference',
              effect: 'reduced',
              text: '등록금 범위 내 차액만 지급',
              evidence: ev('타장학금 수혜자는 등록금 범위 내에서 차액 지급'),
            },
          ],
        }),
      ),
    );
    const user = userEvent.setup();
    renderRoute(`/scholarships/${ID}`);
    const c = await card();
    expect(
      await c.findByText('받을 수 있지만 금액이 줄어듦'),
    ).toBeInTheDocument();
    const amount = c.getByTestId('amount-compare');
    expect(amount).toHaveTextContent('1,000,000원');
    expect(amount).toHaveTextContent('400,000원');
    expect(
      c.getByText('등록금 범위 내 차액만 지급', { exact: false }),
    ).toBeInTheDocument();
    const marks = screen.getByTestId('notice-body').querySelectorAll('mark');
    expect(marks).toHaveLength(1);
    const scrolled: Element[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this);
    };
    await user.click(
      c.getByRole('button', {
        name: '타장학금 수혜자는 등록금 범위 내에서 차액 지급',
      }),
    );
    expect(scrolled[0]).toBe(marks[0]);
  });

  it('reduced인데 예상 금액이 null이면 등록금 입력 안내', async () => {
    setup(
      judgment(
        dup({
          result: 'reduced',
          originalAmountKrw: 1000000,
          expectedAmountKrw: null,
        }),
      ),
    );
    renderRoute(`/scholarships/${ID}`);
    const c = await card();
    const note = await c.findByTestId('amount-unknown');
    expect(note).toHaveTextContent('등록금을 입력하면 예상 금액을 계산합니다');
    expect(within(note).getByRole('link')).toHaveAttribute('href', '/profile');
    expect(c.queryByTestId('amount-compare')).toBeNull();
  });

  it('conflict: 함께 받을 수 없음 + 지원 불가 반영', async () => {
    setup(
      judgment(
        dup({
          result: 'conflict',
          reasons: [
            {
              rule: 'exclude_if_other_coverage',
              effect: 'conflict',
              text: '타장학금 전액 수혜자는 제외',
              evidence: ev('타장학금을 전액 수혜한 자 제외'),
            },
          ],
        }),
      ),
    );
    renderRoute(`/scholarships/${ID}`);
    const c = await card();
    expect(await c.findByText('같이 받을 수 없음')).toBeInTheDocument();
    expect(screen.getByText('종합 결과').parentElement).toHaveTextContent(
      '지원 불가',
    );
  });

  it('unknown: 확인 필요 + 종합도 확인 필요', async () => {
    setup(judgment(dup({ result: 'unknown' })));
    renderRoute(`/scholarships/${ID}`);
    const c = await card();
    expect(await c.findByText('확인 필요')).toBeInTheDocument();
    expect(screen.getByText('종합 결과').parentElement).toHaveTextContent(
      '확인 필요',
    );
  });

  it('affectsExisting: 받고 있는 장학금 취소/감액 + 예상 금액 + 그 공고 근거', async () => {
    setup(
      judgment(
        dup({
          affectsExisting: [
            {
              receiptName: '이공계 일시지원',
              scholarshipId: OTHER,
              effect: 'canceled',
              text: '타장학금 전액 수혜자 제외 규정',
              evidence: ev('현재 타장학금을 80% 이상 수혜한 자는 제외'),
            },
            {
              receiptName: '성적우수',
              scholarshipId: OTHER,
              effect: 'reduced',
              expectedAmountKrw: 500000,
              text: '차액만 지급',
              evidence: ev('차액 지급'),
            },
          ],
        }),
      ),
    );
    renderRoute(`/scholarships/${ID}`);
    const c = await card();
    const box = await c.findByTestId('affects-existing');
    expect(box).toHaveTextContent(
      '받고 있는 이공계 일시지원 장학금이 취소될 수 있음',
    );
    expect(box).toHaveTextContent('받고 있는 성적우수 장학금이 감액될 수 있음');
    expect(box).toHaveTextContent('예상 금액 500,000원');
    expect(box).toHaveTextContent('현재 타장학금을 80% 이상 수혜한 자는 제외');
    expect(within(box).getByRole('link', { name: '성적우수' })).toHaveAttribute(
      'href',
      `/scholarships/${OTHER}`,
    );
  });

  it('유형이 여럿이면 유형별 중복수혜 결과', async () => {
    setup(
      judgment(
        dup({ result: 'reduced', expectedAmountKrw: 1, originalAmountKrw: 2 }),
        {
          result: 'needs_client',
          byTrack: [
            {
              track: 0,
              name: '등록금 지원',
              result: 'eligible',
              duplicate: dup({ result: 'conflict' }),
            },
            {
              track: 1,
              name: '학업장려금',
              result: 'eligible',
              duplicate: dup({
                result: 'reduced',
                originalAmountKrw: 800000,
                expectedAmountKrw: 300000,
              }),
            },
          ],
        },
      ),
    );
    renderRoute(`/scholarships/${ID}`);
    const c = await card();
    const t0 = await c.findByTestId('dup-track-0');
    expect(t0).toHaveTextContent('등록금 지원: 같이 받을 수 없음');
    const t1 = c.getByTestId('dup-track-1');
    expect(t1).toHaveTextContent('학업장려금: 받을 수 있지만 금액이 줄어듦');
    expect(t1).toHaveTextContent('300,000원');
  });
});

describe('목록 중복수혜 표시', () => {
  const sm = (id: string, duplicate: object) => ({
    scholarshipId: id,
    result: 'eligible',
    conditions: [],
    selfChecksCount: 0,
    unparsedCount: 0,
    deadlinePassed: false,
    duplicate,
  });
  const mk = (id: string, name: string) => ({ ...sch, id, name });

  it('감액·기존 장학금 영향 개수·확인 필요를 배지 옆에 보여주고 ok는 아무것도 없다', async () => {
    const ids = [1, 2, 3, 4].map(
      (n) => `00000000-0000-4000-8000-00000000030${n}`,
    );
    const items = [
      mk(ids[0]!, '감액장학'),
      mk(ids[1]!, '영향장학'),
      mk(ids[2]!, '평범장학'),
      mk(ids[3]!, '불명장학'),
    ];
    mockApi({
      ...loggedInHandlers(),
      'GET /scholarships': () =>
        json(200, { items, total: items.length, page: 1, limit: 100 }),
      'GET /me/judgments': () =>
        json(200, {
          profileUpdatedAt: '2026-12-17T00:00:00.000Z',
          items: [
            sm(ids[0]!, { result: 'reduced', affectsExistingCount: 0 }),
            sm(ids[1]!, { result: 'ok', affectsExistingCount: 2 }),
            sm(ids[2]!, { result: 'ok', affectsExistingCount: 0 }),
            sm(ids[3]!, { result: 'unknown', affectsExistingCount: 0 }),
          ],
        }),
    });
    renderRoute('/');
    const li = (name: string) =>
      screen.findByText(name).then((e) => within(e.closest('li')!));
    expect((await li('감액장학')).getByText(/감액 예상/)).toBeInTheDocument();
    expect(
      (await li('영향장학')).getByText(/기존 장학금 영향 2건/),
    ).toBeInTheDocument();
    const plain = await li('평범장학');
    expect(plain.queryByText(/감액|기존 장학금|중복수혜/)).toBeNull();
    expect(
      (await li('불명장학')).getByText(/중복수혜 확인/),
    ).toBeInTheDocument();
  });

  it('conflict는 지원 불가로 필터되고 지원 불가 목록에서 중복수혜 불가가 보인다', async () => {
    const id = '00000000-0000-4000-8000-000000000399';
    const items = [mk(id, '충돌장학')];
    mockApi({
      ...loggedInHandlers(),
      'GET /scholarships': () =>
        json(200, { items, total: 1, page: 1, limit: 100 }),
      'GET /me/judgments': () =>
        json(200, {
          profileUpdatedAt: '2026-12-17T00:00:00.000Z',
          items: [sm(id, { result: 'conflict', affectsExistingCount: 0 })],
        }),
    });
    renderRoute('/?judgment=all');
    const row = (await screen.findByText('충돌장학')).closest('li')!;
    expect(within(row).getByText('지원 불가')).toBeInTheDocument();
    expect(within(row).getByText(/중복수혜 불가/)).toBeInTheDocument();
  });
});
