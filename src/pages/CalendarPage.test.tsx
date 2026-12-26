import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loggedInHandlers } from '../test/auth-fixtures';
import { apiError, json, mockApi, type MockRequest } from '../test/mock-api';
import { renderRoute } from '../test/render-route';

// 2026-12-17 12:00 KST. Date만 고정하고 타이머는 그대로 둔다.
const NOW = new Date('2026-12-17T03:00:00Z');
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});
afterEach(() => vi.useRealTimers());

const mk = (n: number, name: string, deadline: string | null) => ({
  id: `00000000-0000-4000-8000-00000000020${n}`,
  name,
  organization: '가상재단',
  category: 'internal',
  applyRoute: 'school',
  deadline,
  amountSummary: null,
  url: 'https://example.com/n',
  postedAt: '2026-12-01T00:00:00.000Z',
});
// 마감: 12-20 · 12-20 · 12-22 · 2027-01-05 · 12-10(지남) · 상시
const A = mk(1, '지원가능장학', '2026-12-20T14:59:59.000Z');
const B = mk(2, '확인필요장학', '2026-12-20T14:59:59.000Z');
const C = mk(3, '지원불가장학', '2026-12-22T14:59:59.000Z');
const D = mk(4, '내년장학', '2027-01-05T14:59:59.000Z');
const P = mk(5, '지난장학', '2026-12-10T14:59:59.000Z');
const E = mk(6, '상시장학', null);
const all = [A, B, C, D, P, E];
const list = (items: object[]) => () =>
  json(200, { items, total: items.length, page: 1, limit: 100 });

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
const judgmentList = {
  profileUpdatedAt: '2026-12-17T00:00:00.000Z',
  items: [
    sm(A.id, 'eligible'),
    sm(B.id, 'check_needed'),
    sm(C.id, 'ineligible'),
    sm(D.id, 'eligible'),
    sm(P.id, 'eligible', { deadlinePassed: true }),
  ],
};

const anonymous = {
  'POST /auth/refresh': () => apiError(401, 'REFRESH_INVALID', 'x'),
};
function api(extra: Record<string, (r: MockRequest) => Response> = {}) {
  return mockApi({
    ...loggedInHandlers(),
    'GET /scholarships': list(all),
    'GET /me/judgments': () => json(200, judgmentList),
    ...extra,
  });
}
const cell = (key: string) =>
  document.querySelector<HTMLElement>(`[data-date="${key}"]`)!;
const month = () => within(screen.getByTestId('month-view'));

describe('마감 캘린더 화면', () => {
  it('비로그인이면 판정 배지 없이 전체 공고 마감을 보여주고 안내한다', async () => {
    mockApi({ ...anonymous, 'GET /scholarships': list(all) });
    renderRoute('/calendar');
    expect(await screen.findByText(/전체 공고의 마감일/)).toBeInTheDocument();
    await waitFor(() =>
      expect(
        within(cell('2026-12-20')).getByText('지원가능장학'),
      ).toBeVisible(),
    );
    expect(within(cell('2026-12-20')).getByText('확인필요장학')).toBeVisible();
    expect(within(cell('2026-12-22')).getByText('지원불가장학')).toBeVisible();
    expect(screen.queryByLabelText('맞춤 판정')).toBeNull();
    expect(screen.queryByText('지원 가능')).toBeNull();
    // 상시 공고는 칸에 없고 안내만
    expect(screen.queryByText('상시장학')).toBeNull();
    expect(screen.getByText(/상시 공고 1건/)).toBeInTheDocument();
  });

  it('오늘 칸을 표시하고 월을 이동하며, 빈 달은 빈 상태를 보여준다', async () => {
    const user = userEvent.setup();
    mockApi({ ...anonymous, 'GET /scholarships': list(all) });
    renderRoute('/calendar');
    await screen.findByText('2026년 12월');
    expect(cell('2026-12-17')).toHaveAttribute('aria-current', 'date');
    expect(cell('2026-12-17')).toHaveAccessibleName('12월 17일 (오늘)');
    expect(cell('2026-12-20')).toHaveAccessibleName(
      '12월 20일, 마감 2건, 마감 3일 이내',
    );
    expect(
      month().queryByText('이 달에는 표시할 마감 일정이 없습니다'),
    ).toBeNull();

    await user.click(screen.getByRole('button', { name: '다음 달' }));
    expect(screen.getByText('2027년 1월')).toBeInTheDocument();
    expect(
      within(cell('2027-01-05')).getByText('내년장학'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '다음 달' }));
    expect(screen.getByText('2027년 2월')).toBeInTheDocument();
    expect(
      month().getByText('이 달에는 표시할 마감 일정이 없습니다'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '이전 달' }));
    await user.click(screen.getByRole('button', { name: '이전 달' }));
    await user.click(screen.getByRole('button', { name: '이전 달' }));
    expect(screen.getByText('2026년 11월')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '오늘' }));
    expect(screen.getByText('2026년 12월')).toBeInTheDocument();
  });

  it('날짜를 누르면 그날 마감 공고 목록을 보여준다', async () => {
    const user = userEvent.setup();
    mockApi({ ...anonymous, 'GET /scholarships': list(all) });
    renderRoute('/calendar');
    await screen.findByText('2026년 12월');
    await user.click(cell('2026-12-20'));
    const dayList = within(screen.getByTestId('day-list'));
    expect(dayList.getByText('12월 20일 마감')).toBeInTheDocument();
    expect(dayList.getByRole('link', { name: '지원가능장학' })).toHaveAttribute(
      'href',
      `/scholarships/${A.id}`,
    );
    // 12-20 23:59 KST: 12-17 정오 기준 D-3 임박
    expect(dayList.getAllByText('D-3')).toHaveLength(2);
    await user.click(cell('2026-12-19'));
    expect(
      screen.getByText('이 날 마감되는 공고가 없습니다.'),
    ).toBeInTheDocument();
  });

  it('판정이 있으면 기본은 지원 가능 + 확인 필요, 필터를 바꾸면 지원 불가·전체를 본다', async () => {
    const user = userEvent.setup();
    api();
    renderRoute('/calendar');
    await waitFor(() =>
      expect(
        within(cell('2026-12-20')).getByText('지원가능장학'),
      ).toBeVisible(),
    );
    expect(within(cell('2026-12-22')).queryByText('지원불가장학')).toBeNull();
    // 지난 공고(마감)는 지난 칸에 마감 색으로 남는다
    expect(within(cell('2026-12-10')).getByText('지난장학')).toBeVisible();

    const select = screen.getByLabelText('맞춤 판정');
    await user.selectOptions(select, 'ineligible');
    expect(within(cell('2026-12-22')).getByText('지원불가장학')).toBeVisible();
    expect(within(cell('2026-12-20')).queryByText('지원가능장학')).toBeNull();
    await user.selectOptions(select, 'all');
    expect(within(cell('2026-12-20')).getByText('지원가능장학')).toBeVisible();
    expect(within(cell('2026-12-22')).getByText('지원불가장학')).toBeVisible();
  });

  it('칸은 임박·지난 마감을 구분하고 판정은 문구와 상세 배지로 남긴다', async () => {
    const user = userEvent.setup();
    api();
    renderRoute('/calendar');
    await screen.findByLabelText('맞춤 판정');
    const chipOf = (id: string) =>
      document.querySelector<HTMLElement>(`[data-chip="${id}"]`)!;
    await waitFor(() => expect(chipOf(A.id)).not.toBeNull());
    expect(chipOf(A.id)).toHaveAttribute('data-tone', 'urgent');
    expect(chipOf(P.id)).toHaveAttribute('data-tone', 'closed');
    expect(chipOf(A.id)).toHaveAttribute('title', '지원가능장학 · 지원 가능');
    expect(chipOf(B.id)).toHaveAttribute('title', '확인필요장학 · 확인 필요');
    expect(chipOf(P.id)).toHaveAttribute('title', '지난장학 · 마감');
    expect(cell('2026-12-20')).toHaveAccessibleName(
      '12월 20일, 마감 2건, 마감 3일 이내, 지원 가능 1건, 확인 필요 1건',
    );
    expect(cell('2026-12-10')).toHaveAccessibleName(
      '12월 10일, 마감 1건, 지난 마감',
    );
    await user.click(screen.getByRole('button', { name: '다음 달' }));
    expect(chipOf(D.id)).toHaveAttribute('data-tone', 'normal');
    await user.click(screen.getByRole('button', { name: '오늘' }));
    await user.click(cell('2026-12-20'));
    const dayList = within(screen.getByTestId('day-list'));
    expect(dayList.getByText('지원 가능')).toBeInTheDocument();
    expect(dayList.getByText('확인 필요')).toBeInTheDocument();
  });

  it('날짜를 고르기 전에는 이 달의 가장 가까운 마감일을 보여준다(모바일)', async () => {
    const user = userEvent.setup();
    mockApi({ ...anonymous, 'GET /scholarships': list(all) });
    renderRoute('/calendar');
    const dayList = await screen.findByTestId('day-list');
    expect(dayList).toHaveClass('md:hidden');
    expect(within(dayList).getByText('12월 20일 마감')).toBeInTheDocument();
    await user.click(cell('2026-12-22'));
    expect(screen.getByTestId('day-list')).not.toHaveClass('md:hidden');
    await user.click(screen.getByRole('button', { name: '이전 달' }));
    expect(screen.queryByTestId('day-list')).toBeNull();
  });

  it('칸에 다 못 보이는 공고는 "+N건"을 누르면 모두 보인다', async () => {
    const user = userEvent.setup();
    const many = [1, 2, 3, 4].map((n) =>
      mk(n, `장학${n}`, '2026-12-20T14:59:59.000Z'),
    );
    mockApi({ ...anonymous, 'GET /scholarships': list(many) });
    renderRoute('/calendar');
    await user.click(await screen.findByText('+2건'));
    expect(
      within(screen.getByTestId('day-list')).getAllByRole('link'),
    ).toHaveLength(4);
  });

  it('모바일용 "다가오는 마감" 목록은 지난 마감을 빼고 마감순으로 보여준다', async () => {
    api();
    renderRoute('/calendar');
    const upcoming = await screen.findByTestId('upcoming-view');
    await waitFor(() =>
      expect(within(upcoming).getAllByRole('listitem').length).toBeGreaterThan(
        0,
      ),
    );
    const names = within(upcoming)
      .getAllByRole('link')
      .map((a) => a.textContent);
    expect(names).toEqual(['지원가능장학', '확인필요장학', '내년장학']);
    expect(within(upcoming).queryByText('지난장학')).toBeNull();
    expect(within(upcoming).getAllByText('D-3')).toHaveLength(2);
    expect(within(upcoming).getByText('D-19')).toBeInTheDocument();
  });

  it('다가오는 마감이 없으면 빈 상태', async () => {
    mockApi({ ...anonymous, 'GET /scholarships': list([P, E]) });
    renderRoute('/calendar');
    expect(
      await screen.findByText('다가오는 마감이 없습니다'),
    ).toBeInTheDocument();
  });

  it('공고 불러오기에 실패하면 재시도 버튼', async () => {
    mockApi({
      ...anonymous,
      'GET /scholarships': () => apiError(500, 'INTERNAL', 'x'),
    });
    renderRoute('/calendar');
    expect(
      await screen.findByRole('button', { name: '다시 시도' }),
    ).toBeInTheDocument();
  });
});

// 캘린더 화면의 버튼 문구
const ICS_BUTTON = '내 캘린더에 추가 (.ics)';

describe('.ics 내보내기', () => {
  const ics = (skipped = '0') =>
    new Response('BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n', {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'X-Skipped-Count': skipped,
      },
    });

  function stubDownload() {
    let blob: Blob | undefined;
    const create = vi.fn((b: Blob) => {
      blob = b;
      return 'blob:fake';
    });
    const revoke = vi.fn();
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke }),
    );
    const clicks: { download: string; href: string }[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicks.push({ download: this.download, href: this.href });
    });
    return { create, clicks, blob: () => blob };
  }

  async function openPanel(user: ReturnType<typeof userEvent.setup>) {
    await screen.findByLabelText('맞춤 판정');
    await user.click(screen.getByRole('button', { name: ICS_BUTTON }));
    return screen.getByRole('list', { name: '내보낼 공고' });
  }

  it('기본 선택(마감 안 지난 지원 가능 + 확인 필요)을 보내고 파일로 저장하며 건너뜀을 알린다', async () => {
    const user = userEvent.setup();
    const dl = stubDownload();
    const { requests } = api({ 'POST /me/calendar.ics': () => ics('1') });
    renderRoute('/calendar');
    const items = await openPanel(user);
    const boxes = within(items).getAllByRole('checkbox');
    // 판정 필터(기본)를 통과한 공고: A B D P — P는 마감이라 해제
    expect(within(items).getByLabelText(/지난장학/)).not.toBeChecked();
    expect(within(items).getByLabelText(/지원가능장학/)).toBeChecked();
    expect(boxes).toHaveLength(4);

    await user.click(within(items).getByLabelText(/내년장학/));
    await user.click(
      screen.getByRole('button', { name: /\.ics 파일 받기 \(2건\)/ }),
    );

    expect(await screen.findByText(/파일을 저장했습니다/)).toBeInTheDocument();
    expect(screen.getByText(/1건은 게시되지 않은 공고/)).toBeInTheDocument();
    const post = requests.find((r) => r.path === '/me/calendar.ics')!;
    expect(post.method).toBe('POST');
    expect(post.headers.get('Authorization')).toBe('Bearer tok-1');
    expect(post.body).toEqual({ scholarshipIds: [A.id, B.id] });
    expect(dl.clicks).toEqual([
      { download: 'sejong-scholarships.ics', href: 'blob:fake' },
    ]);
    expect(dl.blob()?.size).toBeGreaterThan(0);
  });

  it('403 STUDENT_NOT_VERIFIED면 인증 안내', async () => {
    const user = userEvent.setup();
    stubDownload();
    api({
      'POST /me/calendar.ics': () =>
        apiError(403, 'STUDENT_NOT_VERIFIED', '재학생 인증 필요'),
    });
    renderRoute('/calendar');
    await openPanel(user);
    await user.click(screen.getByRole('button', { name: /\.ics 파일 받기/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '재학생 인증이 필요합니다',
    );
  });

  it('선택이 없으면 받기 버튼이 비활성, 안내를 접이식으로 보여준다', async () => {
    const user = userEvent.setup();
    api();
    renderRoute('/calendar');
    await openPanel(user);
    await user.click(screen.getByRole('button', { name: '모두 해제' }));
    expect(
      screen.getByRole('button', { name: /\.ics 파일 받기 \(0건\)/ }),
    ).toBeDisabled();
    const guide = screen
      .getByText('캘린더에 가져오는 방법')
      .closest('details')!;
    expect(guide).not.toHaveAttribute('open');
    expect(within(guide).getByText(/Google 캘린더:/)).toBeInTheDocument();
    expect(within(guide).getByText(/Apple 캘린더/)).toBeInTheDocument();
    expect(within(guide).getByText(/Outlook:/)).toBeInTheDocument();
  });

  it('비로그인이면 로그인 안내', async () => {
    const user = userEvent.setup();
    mockApi({ ...anonymous, 'GET /scholarships': list(all) });
    renderRoute('/calendar');
    await screen.findByText('2026년 12월');
    await user.click(screen.getByRole('button', { name: ICS_BUTTON }));
    const panel = document.getElementById(
      screen
        .getByRole('button', { name: ICS_BUTTON })
        .getAttribute('aria-controls')!,
    )!;
    expect(within(panel).getByRole('link', { name: '로그인' })).toHaveAttribute(
      'href',
      '/login',
    );
  });

  it('Escape로 패널을 닫고 버튼으로 돌아간다', async () => {
    const user = userEvent.setup();
    api();
    renderRoute('/calendar');
    await openPanel(user);
    await user.click(screen.getByRole('button', { name: '모두 해제' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('list', { name: '내보낼 공고' })).toBeNull();
    expect(screen.getByRole('button', { name: ICS_BUTTON })).toHaveFocus();
  });

  it('공고 목록에서도 내보내기를 열 수 있다', async () => {
    const user = userEvent.setup();
    stubDownload();
    const { requests } = api({ 'POST /me/calendar.ics': () => ics() });
    renderRoute('/');
    await screen.findByText('지원가능장학');
    await user.click(screen.getByRole('button', { name: '내 캘린더에 추가' }));
    await user.click(
      screen.getByRole('button', { name: /\.ics 파일 받기 \(3건\)/ }),
    );
    await screen.findByText(/파일을 저장했습니다/);
    expect(requests.find((r) => r.path === '/me/calendar.ics')?.body).toEqual({
      scholarshipIds: [A.id, B.id, D.id],
    });
  });
});

describe('목록·상세 마감 배지', () => {
  it('목록 카드에 D-day·오늘 마감·상시 배지를 보여준다', async () => {
    const today = mk(7, '오늘장학', '2026-12-17T14:59:59.000Z');
    mockApi({ ...anonymous, 'GET /scholarships': list([today, A, D, E]) });
    renderRoute('/');
    await screen.findByText('오늘장학');
    // 모바일용과 데스크톱용 두 벌이 있고 CSS가 하나만 보여준다. 둘 다 같아야 한다.
    const badges = (name: string) => {
      const found = within(
        screen.getByText(name).closest('li')!,
      ).getAllByTestId('deadline-badge');
      expect(found).toHaveLength(2);
      return found;
    };
    for (const el of badges('오늘장학')) {
      expect(el).toHaveTextContent('오늘 마감');
      expect(el).toHaveAttribute('data-urgent', 'true');
    }
    for (const el of badges('지원가능장학'))
      expect(el).toHaveTextContent('D-3');
    for (const el of badges('내년장학')) {
      expect(el).toHaveTextContent('D-19');
      expect(el).not.toHaveAttribute('data-urgent');
    }
    for (const el of badges('상시장학')) expect(el).toHaveTextContent('상시');
  });

  it('상세에도 마감 배지를 보여준다', async () => {
    mockApi({
      ...anonymous,
      'GET /scholarships/:id': () =>
        json(200, { ...A, bodyText: '본문', attachments: [] }),
    });
    renderRoute(`/scholarships/${A.id}`);
    expect(await screen.findByTestId('deadline-badge')).toHaveTextContent(
      'D-3',
    );
  });
});

describe('자정을 넘겨 켜 둔 화면', () => {
  // 12-20 12:00 KST에 열고, 12-21 00:01 KST에 앱이 다시 보인다.
  const crossMidnight = () => {
    vi.setSystemTime(new Date('2026-12-20T03:00:00Z'));
  };
  const afterMidnight = () => {
    vi.setSystemTime(new Date('2026-12-20T15:01:00Z'));
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
  };

  it('캘린더의 "오늘 마감" 배지가 날짜가 바뀌면 "마감"으로 바뀐다', async () => {
    crossMidnight();
    api();
    renderRoute('/calendar');
    await screen.findByLabelText('맞춤 판정');
    await waitFor(() =>
      expect(screen.getAllByText('오늘 마감').length).toBeGreaterThan(0),
    );
    afterMidnight();
    await waitFor(() => expect(screen.queryByText('오늘 마감')).toBeNull());
  });

  it('.ics 기본 선택에서 지난 공고가 빠진다', async () => {
    const user = userEvent.setup();
    crossMidnight();
    api();
    renderRoute('/');
    await screen.findByText('지원가능장학');
    await user.click(screen.getByRole('button', { name: '내 캘린더에 추가' }));
    expect(
      await screen.findByRole('button', { name: /\.ics 파일 받기 \(3건\)/ }),
    ).toBeInTheDocument();
    afterMidnight();
    expect(
      await screen.findByRole('button', { name: /\.ics 파일 받기 \(1건\)/ }),
    ).toBeInTheDocument();
  });
});

describe('.ics 가져오기 안내', () => {
  it('Google은 알림 무시, Outlook은 알림 하나만 적용됨을 알린다', async () => {
    const user = userEvent.setup();
    api();
    renderRoute('/calendar');
    await screen.findByLabelText('맞춤 판정');
    await user.click(screen.getByRole('button', { name: ICS_BUTTON }));
    await user.click(screen.getByText('캘린더에 가져오는 방법'));
    expect(
      screen.getByText(
        /Google 캘린더는 파일의 알림을 무시합니다 — 일정에 알림을 직접 설정하세요/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Outlook은 알림이 하나만 적용될 수 있습니다/),
    ).toBeInTheDocument();
  });
});
