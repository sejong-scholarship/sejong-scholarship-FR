import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { loggedInHandlers } from '../test/auth-fixtures';
import { apiError, json, mockApi } from '../test/mock-api';
import { renderRoute } from '../test/render-route';
import {
  makeFakeTranscriptXlsx,
  SAMPLE_ROWS,
} from '../test/transcript-fixtures';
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

describe('프로필', () => {
  it('필수 항목이 비면 검증 오류를 보여주고 저장하지 않는다', async () => {
    const { requests } = setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await user.click(await screen.findByRole('button', { name: '저장' }));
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
    await user.click(screen.getByRole('button', { name: '학기 직접 추가' }));
    await user.type(screen.getByLabelText('1번째 학기 평점'), '5');
    await user.click(screen.getByRole('button', { name: '저장' }));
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
    await user.type(screen.getByLabelText(/소득분위/), '4');
    await user.type(screen.getByLabelText(/중위소득/), '120');
    await user.click(screen.getByLabelText('기초생활수급자'));
    await user.click(screen.getByRole('button', { name: '저장' }));
    expect(
      await screen.findByText('프로필을 저장했습니다.'),
    ).toBeInTheDocument();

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
    expect(loadClientOnly()).toEqual({
      income_bracket: 4,
      median_income_pct: 120,
      special_status: ['basic_livelihood'],
    });
  });

  it('성적 엑셀을 올려 계산·휴학·재수강을 거쳐 반영하고 저장한다', async () => {
    const { requests } = setup();
    const user = userEvent.setup();
    renderRoute('/profile');
    await fillBasics(user);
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
    await user.click(screen.getByRole('button', { name: '저장' }));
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
    const bytes = makeFakeTranscriptXlsx(SAMPLE_ROWS, ['가', '나']);
    await user.upload(
      await screen.findByLabelText('기이수성적 엑셀 가져오기'),
      new File([bytes as BlobPart], 'x.xlsx'),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '학사정보포털 기이수성적 파일이 아닙니다',
    );
  });
});
