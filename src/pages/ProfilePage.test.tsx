import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { USER } from '../test/auth-fixtures';
import { loggedInHandlers } from '../test/auth-fixtures';
import { apiError, json, mockApi } from '../test/mock-api';
import { renderRoute } from '../test/render-route';
import {
  makeFakeTranscriptXlsx,
  SAMPLE_ROWS,
  type FakeRow,
} from '../test/transcript-fixtures';
import { profileKey } from '../api/profile';
import { loadClientOnly } from '../profile/client-only';

const FORBIDDEN = [
  'client_only',
  'income_bracket',
  'median_income_pct',
  'special_status',
];

function setup() {
  let saved: unknown;
  const api = mockApi({
    ...loggedInHandlers(),
    'GET /me/profile': () => apiError(404, 'NOT_FOUND', '없음'),
    'PUT /me/profile': (req) => {
      saved = req.body;
      return json(200, req.body);
    },
  });
  return { ...api, saved: () => saved };
}

async function fillBasics(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(
    await screen.findByLabelText('재학 상태'),
    'enrolled',
  );
  await user.type(screen.getByLabelText('학년'), '3');
  await user.selectOptions(screen.getByLabelText('주전공'), 'history');
}

type User = ReturnType<typeof userEvent.setup>;

/** 단계 표시줄로 이동 (jsdom은 CSS가 없어 데스크톱·모바일 표시줄이 함께 있다) */
async function goTo(user: User, step: string) {
  const nav = await screen.findByRole('navigation', { name: '프로필 단계' });
  await user.click(within(nav).getByRole('button', { name: step }));
}

async function save(user: User) {
  await goTo(user, '소득');
  await user.click(screen.getByRole('button', { name: '저장' }));
}

const savedTitle = () =>
  screen.findByRole('heading', { level: 1, name: '프로필을 저장했어요' });

// 프로필 화면은 지연 로드(xlsx 포함)라 첫 테스트가 모듈 로딩 시간을 떠안아 느린 환경에서 간헐 실패했다.
beforeAll(async () => {
  await import('./ProfilePage');
  await import('xlsx');
}, 60000);

describe('프로필', () => {
  it('필수 항목이 비면 검증 오류를 보여주고 저장하지 않는다', async () => {
    const { requests } = setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await save(user);
    expect(
      await screen.findByText('재학 상태를 고르세요.'),
    ).toBeInTheDocument();
    expect(screen.getByText('학년을 입력하세요.')).toBeInTheDocument();
    expect(requests.some((r) => r.method === 'PUT')).toBe(false);
  });

  it('범위를 벗어난 평점은 오류', async () => {
    setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await fillBasics(user);
    await goTo(user, '성적');
    await user.click(screen.getByRole('button', { name: '학기 직접 추가' }));
    await user.type(screen.getByLabelText('1번째 학기 평점'), '5');
    await save(user);
    expect(
      await screen.findByText('평점은(는) 0~4.5 사이여야 합니다.'),
    ).toBeInTheDocument();
  });

  it('저장 요청 본문에 client_only·소득 키가 없고, 값은 브라우저에만 저장된다 (핵심)', async () => {
    const { requests, saved } = setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await fillBasics(user);
    expect(
      screen.getByText(
        '이 정보는 서버로 보내지 않고 이 브라우저에만 저장됩니다.',
        { exact: false },
      ),
    ).toBeInTheDocument();
    await goTo(user, '소득');
    await user.type(screen.getByLabelText(/소득분위/), '4');
    await user.type(screen.getByLabelText(/중위소득/), '120');
    await user.click(screen.getByLabelText('기초생활수급자'));
    await save(user);
    expect(await savedTitle()).toBeInTheDocument();

    const put = requests.find(
      (r) => r.method === 'PUT' && r.path === '/me/profile',
    )!;
    const raw = JSON.stringify(put.body);
    FORBIDDEN.forEach((k) => expect(raw).not.toContain(k));
    expect(put.headers.get('authorization')).toBe('Bearer tok-1');
    expect(saved()).toMatchObject({
      enrollment_status: 'enrolled',
      grade_level: 3,
      departments: ['history'],
      terms: [],
      receipts: [],
    });
    // 어떤 요청에도 소득 값이 실리지 않는다
    requests.forEach((r) => {
      const text = JSON.stringify(r.body ?? '') + r.path + r.query.toString();
      FORBIDDEN.forEach((k) => expect(text).not.toContain(k));
    });
    expect(loadClientOnly(USER.id)).toEqual({
      income_bracket: 4,
      median_income_pct: 120,
      special_status: ['basic_livelihood'],
    });
  });

  it('같은 학기의 정규학기가 둘이면 저장 전에 막는다', async () => {
    const { requests } = setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await fillBasics(user);
    await goTo(user, '성적');
    for (const n of [1, 2]) {
      await user.click(screen.getByRole('button', { name: '학기 직접 추가' }));
      await user.type(screen.getByLabelText(`${n}번째 학기 년도`), '2026');
    }
    await save(user);
    expect(
      await screen.findByText(/2026학년도 1학기 정규학기가 중복/),
    ).toBeInTheDocument();
    expect(requests.some((r) => r.method === 'PUT')).toBe(false);
  });

  const receipt = (i: number) => ({
    name: `가상장학 ${i}`,
    term: { year: 2026, semester: 1 },
    nature: 'unknown',
  });
  const term = (i: number) => ({
    year: 2000 + Math.floor(i / 2),
    semester: (i % 2) + 1,
    status: 'enrolled',
    regular: true,
  });

  it.each([
    [
      '수혜 이력',
      { receipts: Array.from({ length: 31 }, (_, i) => receipt(i)) },
      '수혜 이력은 최대 30개까지 저장할 수 있습니다.',
    ],
    [
      '학과',
      { departments: Array.from({ length: 6 }, () => 'history') },
      '학과는 최대 5개까지 저장할 수 있습니다.',
    ],
    [
      '학기',
      { terms: Array.from({ length: 31 }, (_, i) => term(i)) },
      '학기는 최대 30개까지 저장할 수 있습니다.',
    ],
  ])(
    '%s 상한을 넘으면 저장 요청 전에 알려준다',
    async (_name, over, message) => {
      const { requests } = mockApi({
        ...loggedInHandlers(),
        'GET /me/profile': () =>
          json(200, {
            enrollment_status: 'enrolled',
            grade_level: 3,
            departments: ['history'],
            terms: [],
            receipts: [],
            ...over,
          }),
      });
      const user = userEvent.setup();
      renderRoute('/profile');
      await save(user);
      expect(await screen.findByText(message)).toBeInTheDocument();
      expect(requests.some((r) => r.method === 'PUT')).toBe(false);
    },
  );

  it('서버가 400으로 거절하면 메시지를 보여준다', async () => {
    mockApi({
      ...loggedInHandlers(),
      'GET /me/profile': () => apiError(404, 'NOT_FOUND', '없음'),
      'PUT /me/profile': () =>
        apiError(400, 'VALIDATION_ERROR', '등록되지 않은 학과 코드입니다'),
    });
    const user = userEvent.setup();
    renderRoute('/profile');
    await fillBasics(user);
    await save(user);
    expect(
      await screen.findByText(/등록되지 않은 학과 코드입니다/),
    ).toBeInTheDocument();
  });

  it('특수자격 "해당 없음"은 자격 선택과 배타적이고 브라우저에만 저장된다', async () => {
    const { requests } = setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await fillBasics(user);
    await goTo(user, '소득');
    const none = screen.getByLabelText('해당 없음');
    await user.click(screen.getByLabelText('장애인'));
    await user.click(none);
    expect(screen.getByLabelText('장애인')).not.toBeChecked();
    await user.click(screen.getByLabelText('다문화가정'));
    expect(none).not.toBeChecked();
    await user.click(none);
    await save(user);
    expect(await savedTitle()).toBeInTheDocument();
    expect(loadClientOnly(USER.id)).toMatchObject({
      special_status_none: true,
    });
    expect(loadClientOnly(USER.id).special_status).toBeUndefined();
    const put = requests.find((r) => r.method === 'PUT')!;
    expect(JSON.stringify(put.body)).not.toContain('special');
  });

  it('성적 엑셀을 올려 계산·휴학·재수강을 거쳐 반영하고 저장한다', async () => {
    const { requests } = setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await fillBasics(user);
    await goTo(user, '성적');
    const bytes = makeFakeTranscriptXlsx(SAMPLE_ROWS);
    const file = new File([bytes as BlobPart], '기이수성적조회_20261217.xlsx');
    await user.upload(
      await screen.findByLabelText('기이수성적 엑셀 가져오기'),
      file,
    );

    const review = await screen.findByRole('table', {
      name: '학기별 계산 결과',
    });
    expect(
      within(review).getByText('2024년 1학기').closest('tr'),
    ).toHaveTextContent('2.50');
    expect(
      within(review).getByText(/계절학기 — 정규학기 계산 제외/),
    ).toBeInTheDocument();
    expect(screen.getByText(/2024년 2학기는 휴학이었나요/)).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: '휴학' }));
    await user.click(screen.getByRole('radio', { name: '예' }));
    await user.type(screen.getByLabelText('원래 들은 년도'), '2025');
    await user.type(screen.getByLabelText('과목명'), '재수강과목');
    await user.type(screen.getByLabelText('학점'), '3');
    await user.selectOptions(screen.getByLabelText('그때 받은 등급'), 'F');
    await user.click(screen.getByRole('button', { name: '과목 추가' }));
    expect(screen.getAllByText(/직접 수정/).length).toBeGreaterThan(0);

    await user.click(
      screen.getByRole('button', { name: '확인하고 프로필에 반영' }),
    );
    expect(screen.getByLabelText('1번째 학기 평점')).toHaveValue('2.5');
    await save(user);
    await waitFor(() =>
      expect(requests.some((r) => r.method === 'PUT')).toBe(true),
    );
    const body = requests.find((r) => r.method === 'PUT')!.body as {
      terms: {
        year: number;
        semester: number;
        status: string;
        regular: boolean;
        gpa?: number;
      }[];
    };
    expect(body.terms).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          year: 2024,
          semester: 1,
          regular: true,
          gpa: 2.5,
          credits: 7,
        }),
        expect.objectContaining({
          year: 2024,
          semester: 2,
          status: 'on_leave',
          regular: true,
        }),
        expect.objectContaining({ year: 2024, regular: false, gpa: 4 }),
        // 재수강(F 3학점) 추가: (22.5... 3.75*6 + 0)/9
        expect.objectContaining({
          year: 2025,
          semester: 1,
          regular: true,
          gpa: 2.5,
        }),
      ]),
    );
    // 엑셀 원본은 어떤 요청에도 올라가지 않는다
    requests.forEach((r) => expect(r.formData).toBeUndefined());
  });

  it('머리글이 다른 파일은 학사정보포털 파일이 아니라는 오류', async () => {
    setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await goTo(user, '성적');
    const bytes = makeFakeTranscriptXlsx(SAMPLE_ROWS, ['가', '나']);
    await user.upload(
      await screen.findByLabelText('기이수성적 엑셀 가져오기'),
      new File([bytes as BlobPart], 'x.xlsx'),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '학사정보포털 기이수성적 파일이 아닙니다',
    );
  });

  async function uploadRows(
    user: ReturnType<typeof userEvent.setup>,
    rows: FakeRow[],
  ) {
    await goTo(user, '성적');
    const bytes = makeFakeTranscriptXlsx(rows);
    await user.upload(
      await screen.findByLabelText('기이수성적 엑셀 가져오기'),
      new File([bytes as BlobPart], 'x.xlsx'),
    );
    await screen.findByRole('table', { name: '학기별 계산 결과' });
  }
  const applyButton = () =>
    screen.getByRole('button', { name: '확인하고 프로필에 반영' });
  const fake = (
    term: string,
    name: string,
    grade: string,
    point: number | '' = 4,
  ): FakeRow => ({
    year: 2024,
    term,
    name,
    credits: 3,
    method: 'GRADE',
    grade,
    point,
  });

  it('재수강 질문에 답하기 전에는 반영할 수 없고, "예"인데 과목이 없어도 반영할 수 없다', async () => {
    setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await uploadRows(user, SAMPLE_ROWS);
    expect(applyButton()).toBeDisabled();
    await user.click(screen.getByRole('radio', { name: '예' }));
    expect(applyButton()).toBeDisabled();
    expect(
      screen.getByText("재수강한 과목을 추가하거나 '아니요'를 선택하세요"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: '아니요' }));
    expect(applyButton()).toBeEnabled();
  });

  it('P/NP 재수강 원성적은 P·NP 중 고르고 기본값은 NP (NP는 취득학점에서 빠진다)', async () => {
    setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await uploadRows(user, SAMPLE_ROWS);
    await user.click(screen.getByRole('radio', { name: '예' }));
    await user.selectOptions(screen.getByLabelText('평가방식'), 'P/NP');
    const grade = screen.getByLabelText('그때 받은 등급');
    expect(
      within(grade)
        .getAllByRole('option')
        .map((o) => (o as HTMLOptionElement).value),
    ).toEqual(['P', 'NP']);
    expect(grade).toHaveValue('NP');
    await user.type(screen.getByLabelText('원래 들은 년도'), '2025');
    await user.type(screen.getByLabelText('과목명'), '실습');
    await user.type(screen.getByLabelText('학점'), '3');
    await user.click(screen.getByRole('button', { name: '과목 추가' }));
    await user.click(applyButton());
    // 정렬: 2024-1, 2024 여름, 2024-2(휴학 아님/미입력), 2025-1 → 2025-1 행 찾기
    const label = screen.getByText('2025 1학기');
    const tr = label.closest('tr')!;
    expect(within(tr).getByLabelText(/학기 취득학점/)).toHaveValue('6');
  });

  it('처음 보는 학기 표기는 4가지 중에서 고르게 하고, 고를 때까지 반영할 수 없다', async () => {
    setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await uploadRows(user, [
      fake('1학기', '가상A', 'A0'),
      fake('특별학기', '가상B', 'B0', 3),
    ]);
    const select = screen.getByLabelText('특별학기 학기 구분');
    expect(
      within(select)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['선택하세요', '1학기', '2학기', '여름계절', '겨울계절']);
    await user.click(screen.getByRole('radio', { name: '아니요' }));
    expect(applyButton()).toBeDisabled();
    await user.selectOptions(select, 'regular1');
    // 1학기와 합쳐져 한 행
    const review = screen.getByRole('table', { name: '학기별 계산 결과' });
    expect(within(review).getAllByText('2024년 1학기')).toHaveLength(1);
    expect(review).toHaveTextContent('3.50');
    expect(applyButton()).toBeEnabled();
  });

  it('프로필 표에서 계절 행은 "2024 여름계절"처럼 정규 행과 구분해 보여준다', async () => {
    setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await uploadRows(user, [
      fake('1학기', '가상A', 'A0'),
      fake('하계', '가상B', 'B0', 3),
      fake('동계', '가상C', 'B0', 3),
    ]);
    await user.click(screen.getByRole('radio', { name: '아니요' }));
    await user.click(applyButton());
    expect(screen.getByText('2024 1학기')).toBeInTheDocument();
    expect(screen.getByText('2024 여름계절')).toBeInTheDocument();
    expect(screen.getByText('2024 겨울계절')).toBeInTheDocument();
  });

  it('등급도 평점도 없는 과목은 오류 목록에 보이고 계산에서 빠진다', async () => {
    setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await uploadRows(user, [
      fake('1학기', '가상A', 'A0'),
      fake('1학기', '빈성적과목', '', ''),
    ]);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('빈성적과목');
    expect(alert).toHaveTextContent('계산에서 제외');
    const review = screen.getByRole('table', { name: '학기별 계산 결과' });
    expect(review).toHaveTextContent('4.00');
  });

  it('파일 오류 뒤에 같은 파일을 다시 고를 수 있도록 입력값을 비운다', async () => {
    setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await goTo(user, '성적');
    const bytes = makeFakeTranscriptXlsx(SAMPLE_ROWS, ['가', '나']);
    const input = await screen.findByLabelText('기이수성적 엑셀 가져오기');
    await user.upload(input, new File([bytes as BlobPart], 'x.xlsx'));
    await screen.findByRole('alert');
    expect(input).toHaveValue('');
  });
});

describe('수혜 이력: 서비스 공고에서 선택', () => {
  const SID = '00000000-0000-4000-8000-000000000501';
  const SID2 = '00000000-0000-4000-8000-000000000502';
  const summary = (id: string, name: string) => ({
    id,
    name,
    organization: '세종대',
    category: 'internal',
    applyRoute: 'school',
    deadline: null,
    amountSummary: null,
    url: null,
    postedAt: null,
  });
  const record = {
    target_term: { year: 2026, semester: 2 },
    tracks: [
      {
        name: '등록금 지원',
        amount: { kind: 'tuition_full' },
        nature: 'tuition',
        duplicate_rules: [],
      },
      {
        name: '학업장려금',
        amount: { kind: 'fixed_krw', value: 1000000 },
        nature: 'living',
        duplicate_rules: [],
      },
    ],
  };

  function setupPicker() {
    let saved: { receipts?: unknown[] } | undefined;
    const api = mockApi({
      ...loggedInHandlers(),
      'GET /me/profile': () => apiError(404, 'NOT_FOUND', '없음'),
      'PUT /me/profile': (req) => {
        saved = req.body as { receipts?: unknown[] };
        return json(200, req.body);
      },
      'GET /scholarships': () =>
        json(200, {
          items: [
            summary(SID, '2026-2 성적향상장학금'),
            summary(SID2, '이공계 일시지원'),
          ],
          total: 2,
          page: 1,
          limit: 100,
        }),
      'GET /scholarships/:id': (req) =>
        json(200, {
          ...summary(req.params.id ?? '', '2026-2 성적향상장학금'),
          record,
          bodyText: '',
          attachments: [],
        }),
    });
    return { ...api, saved: () => saved };
  }

  it('같은 학기 안내를 보여준다', async () => {
    setupPicker();
    renderRoute('/profile');
    expect(
      await screen.findByText(/같은 학기 수혜만 중복수혜 계산에 쓰입니다/),
    ).toBeInTheDocument();
  });

  it('제목 검색 → 선택 → 유형·성격·금액 미리 채움 → 저장 본문에 scholarship_id', async () => {
    const { saved } = setupPicker();
    const user = userEvent.setup();
    renderRoute('/profile');
    await fillBasics(user);
    await goTo(user, '수혜');
    await user.click(
      screen.getByRole('button', { name: '서비스 공고에서 선택' }),
    );
    await user.type(await screen.findByLabelText('공고 제목 검색'), '성적');
    expect(
      await screen.findByRole('button', { name: '2026-2 성적향상장학금 선택' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '이공계 일시지원 선택' }),
    ).toBeNull();
    await user.click(
      screen.getByRole('button', { name: '2026-2 성적향상장학금 선택' }),
    );
    // 유형이 여럿이면 학생이 고른다. 첫 유형(등록금성, 금액 없음)
    const track = await screen.findByLabelText('받은 유형');
    expect(screen.getByLabelText('수혜 성격')).toHaveValue('tuition');
    expect(screen.getByLabelText('수혜 금액(원)')).toHaveValue('');
    expect(screen.getByLabelText('수혜 년도')).toHaveValue('2026');
    expect(screen.getByLabelText('수혜 학기')).toHaveValue('2');
    await user.selectOptions(track, '1');
    expect(screen.getByLabelText('수혜 성격')).toHaveValue('living');
    expect(screen.getByLabelText('수혜 금액(원)')).toHaveValue('1000000');
    await user.click(screen.getByRole('button', { name: '수혜 이력에 추가' }));
    expect(screen.getByText('서비스 공고와 연결됨')).toBeInTheDocument();
    await save(user);
    await savedTitle();
    expect(saved()?.receipts).toEqual([
      {
        name: '2026-2 성적향상장학금',
        scholarship_id: SID,
        term: { year: 2026, semester: 2 },
        nature: 'living',
        amount_krw: 1000000,
      },
    ]);
  });

  it('직접 입력도 그대로 쓸 수 있다', async () => {
    setupPicker();
    const user = userEvent.setup();
    renderRoute('/profile');
    await fillBasics(user);
    await goTo(user, '수혜');
    await user.click(
      screen.getByRole('button', { name: '수혜 이력 직접 추가' }),
    );
    expect(screen.getByLabelText('장학금 이름')).toBeInTheDocument();
    expect(screen.queryByText('서비스 공고와 연결됨')).toBeNull();
  });
});

describe('프로필 단계', () => {
  const current = () =>
    within(screen.getByRole('navigation', { name: '프로필 단계' })).getByRole(
      'button',
      { current: 'step' },
    );
  const heading = (name: string) =>
    screen.getByRole('heading', { level: 2, name });
  const next = (user: User) =>
    user.click(screen.getByRole('button', { name: '다음' }));

  it('"다음"은 지금 단계만 검증하고, 넘어가면 단계 제목에 포커스를 옮긴다', async () => {
    setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await screen.findByLabelText('재학 상태');
    expect(screen.queryByRole('button', { name: '저장' })).toBeNull();
    await next(user);
    expect(screen.getByText('재학 상태를 고르세요.')).toBeInTheDocument();
    expect(current()).toHaveAccessibleName('학적');

    await fillBasics(user);
    await next(user);
    expect(current()).toHaveAccessibleName('성적');
    expect(heading('학기별 성적')).toHaveFocus();
    await user.click(screen.getByRole('button', { name: '이전' }));
    expect(screen.getByLabelText('학년')).toHaveValue('3');
  });

  it('앞 단계의 Enter는 저장하지 않고 다음 단계로 간다', async () => {
    const { requests } = setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await fillBasics(user);
    await user.type(screen.getByLabelText('학년'), '{Enter}');
    await waitFor(() => expect(current()).toHaveAccessibleName('성적'));
    expect(requests.some((r) => r.method === 'PUT')).toBe(false);
  });

  it('저장할 때 다른 단계에 오류가 있으면 그 단계로 이동해 입력에 포커스를 준다', async () => {
    const { requests } = setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await fillBasics(user);
    await goTo(user, '거주지');
    await user.type(screen.getByLabelText('거주지 (시·군·구)'), '광진구');
    await save(user);
    await waitFor(() => expect(current()).toHaveAccessibleName('거주지'));
    expect(screen.getByText('시·도를 먼저 고르세요.')).toBeInTheDocument();
    expect(screen.getByLabelText('거주지 (시·군·구)')).toHaveFocus();
    expect(requests.some((r) => r.method === 'PUT')).toBe(false);
  });

  it('저장 완료 화면에서 공고로 가거나 1단계부터 다시 고칠 수 있다', async () => {
    setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await fillBasics(user);
    await save(user);
    await savedTitle();
    expect(
      screen.getByRole('link', { name: '맞춤 공고 보기' }),
    ).toHaveAttribute('href', '/');
    await user.click(screen.getByRole('button', { name: '프로필 수정' }));
    expect(current()).toHaveAccessibleName('학적');
    expect(screen.getByLabelText('학년')).toHaveValue('3');
  });

  it('브라우저 저장소가 막히면 저장 완료 화면에서 알려준다', async () => {
    setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await fillBasics(user);
    const blocked = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('blocked');
      });
    await save(user);
    await savedTitle();
    expect(screen.getByRole('alert')).toHaveTextContent(
      '브라우저 저장소가 막혀 있어',
    );
    blocked.mockRestore();
  });

  it('저장이 403 STUDENT_NOT_VERIFIED면 마지막 단계에서 인증 화면으로 보낸다', async () => {
    mockApi({
      ...loggedInHandlers(),
      'GET /me/profile': () => apiError(404, 'NOT_FOUND', '없음'),
      'PUT /me/profile': () =>
        apiError(403, 'STUDENT_NOT_VERIFIED', '재학생 인증이 필요합니다'),
    });
    const user = userEvent.setup();
    renderRoute('/profile');
    await fillBasics(user);
    await save(user);
    expect(
      await screen.findByRole('heading', { level: 1, name: '재학생 인증' }),
    ).toBeInTheDocument();
  });

  it('1단계에서 재학생 인증 화면으로 갈 수 있다', async () => {
    setup();
    renderRoute('/profile');
    expect(
      await screen.findByRole('link', { name: '재학생 인증 정보' }),
    ).toHaveAttribute('href', '/verify-student');
  });

  it('저장하는 동안에는 단계 이동과 입력을 막아 실패 안내를 놓치지 않는다', async () => {
    let fail = () => {};
    mockApi({
      ...loggedInHandlers(),
      'GET /me/profile': () => apiError(404, 'NOT_FOUND', '없음'),
      'PUT /me/profile': () =>
        new Promise((resolve) => {
          fail = () => resolve(apiError(500, 'INTERNAL', '잠시 뒤 다시'));
        }),
    });
    const user = userEvent.setup();
    renderRoute('/profile');
    await fillBasics(user);
    await save(user);
    await screen.findByRole('button', { name: '저장 중…' });
    expect(
      screen.getByLabelText('소득분위 (0~10, 선택)').closest('[inert]'),
    ).not.toBeNull();
    await goTo(user, '학적');
    expect(current()).toHaveAccessibleName('소득');
    act(() => fail());
    expect(await screen.findByText(/저장하지 못했습니다/)).toBeInTheDocument();
    await goTo(user, '학적');
    expect(current()).toHaveAccessibleName('학적');
  });

  it('비워 둔 채 건너뛴 단계에는 완료 표시를 하지 않는다', async () => {
    setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    const step = (name: string) =>
      within(screen.getByRole('navigation', { name: '프로필 단계' })).getByRole(
        'button',
        { name },
      );
    await screen.findByLabelText('재학 상태');
    await goTo(user, '소득');
    await waitFor(() => expect(step('학적')).toHaveTextContent('1'));
    expect(step('성적')).toHaveTextContent('2');
    await goTo(user, '학적');
    await fillBasics(user);
    await next(user);
    expect(step('학적')).toHaveTextContent('✓');
  });

  it('가져온 성적을 반영하지 않고 넘어가려 하면 알려준다', async () => {
    const { requests } = setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await fillBasics(user);
    await goTo(user, '성적');
    const bytes = makeFakeTranscriptXlsx(SAMPLE_ROWS);
    await user.upload(
      await screen.findByLabelText('기이수성적 엑셀 가져오기'),
      new File([bytes as BlobPart], 'x.xlsx'),
    );
    await screen.findByRole('table', { name: '학기별 계산 결과' });
    await next(user);
    expect(current()).toHaveAccessibleName('성적');
    expect(
      screen.getByText(/가져온 성적을 아직 반영하지 않았습니다/),
    ).toBeInTheDocument();
    await save(user);
    await waitFor(() => expect(current()).toHaveAccessibleName('성적'));
    expect(requests.some((r) => r.method === 'PUT')).toBe(false);
    await user.click(screen.getByRole('button', { name: '취소' }));
    expect(
      screen.queryByText(/가져온 성적을 아직 반영하지 않았습니다/),
    ).toBeNull();
    await next(user);
    expect(current()).toHaveAccessibleName('거주지');
  });

  it('한글 조합을 끝내는 Enter로는 재수강 과목이 추가되지 않는다', async () => {
    setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await goTo(user, '성적');
    const bytes = makeFakeTranscriptXlsx(SAMPLE_ROWS);
    await user.upload(
      await screen.findByLabelText('기이수성적 엑셀 가져오기'),
      new File([bytes as BlobPart], 'x.xlsx'),
    );
    await user.click(await screen.findByRole('radio', { name: '예' }));
    const name = screen.getByLabelText('과목명');
    fireEvent.keyDown(name, { key: 'Enter', isComposing: true });
    expect(screen.queryByText(/원래 들은 년도를 입력/)).toBeNull();
    fireEvent.keyDown(name, { key: 'Enter' });
    expect(screen.getByText(/원래 들은 년도를 입력/)).toBeInTheDocument();
  });

  it('두 단계에 오류가 있으면 앞 단계의 입력에 포커스를 준다', async () => {
    setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await fillBasics(user);
    await goTo(user, '거주지');
    await user.type(screen.getByLabelText('등록금 (원)'), '많음');
    await goTo(user, '성적');
    await user.click(screen.getByRole('button', { name: '학기 직접 추가' }));
    await user.type(screen.getByLabelText('1번째 학기 년도'), '2026');
    await user.type(screen.getByLabelText('1번째 학기 평점'), '9');
    await save(user);
    await waitFor(() => expect(current()).toHaveAccessibleName('성적'));
    await waitFor(() =>
      expect(screen.getByLabelText('1번째 학기 평점')).toHaveFocus(),
    );
  });

  it('프로필을 다시 불러오다 실패해도 입력하던 값을 지우지 않는다', async () => {
    let down = false;
    mockApi({
      ...loggedInHandlers(),
      'GET /me/profile': () =>
        down
          ? apiError(500, 'INTERNAL', '오류')
          : apiError(404, 'PROFILE_NOT_FOUND', '없음'),
    });
    const user = userEvent.setup();
    const { queryClient } = renderRoute('/profile');
    await fillBasics(user);
    down = true;
    await act(() => queryClient.refetchQueries({ queryKey: profileKey }));
    expect(queryClient.getQueryState(profileKey)?.status).toBe('error');
    expect(screen.getByLabelText('학년')).toHaveValue('3');
  });

  it('포털에서 미리 채운 값은 저장한 뒤 다시 쓰지 않는다', async () => {
    const { saved } = setup();
    const user = userEvent.setup();
    const { router } = renderRoute('/');
    await act(() =>
      router.navigate('/profile', {
        state: {
          prefill: {
            departments: ['history'],
            gradeLevel: 3,
            enrollmentStatus: 'enrolled',
          },
        },
      }),
    );
    const grade = await screen.findByLabelText('학년');
    expect(grade).toHaveValue('3');
    await user.clear(grade);
    await user.type(grade, '4');
    await save(user);
    await savedTitle();
    expect(saved()).toMatchObject({ grade_level: 4 });
    await waitFor(() => expect(router.state.location.state).toBeNull());
    expect(router.state.location.pathname).toBe('/profile');
    await savedTitle();
  });
});
