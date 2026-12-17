import { describe, expect, it } from 'vitest';
import {
  composeJudgment,
  type ConditionJudgment,
  type Judgment,
} from './compose';

const base = (over: Partial<Judgment>): Judgment => ({
  scholarshipId: 's1',
  result: 'needs_client',
  conditions: [],
  selfChecks: [],
  unparsed: [],
  deadlinePassed: false,
  duplicate: { result: 'ok', reasons: [], affectsExisting: [] },
  ...over,
});
const row = (over: Partial<ConditionJudgment>): ConditionJudgment => ({
  path: 'conditions[0]',
  type: 'gpa',
  state: 'met',
  reason: '충족',
  evidence: null,
  ...over,
});
const income = (max: number, path = 'conditions[1]'): ConditionJudgment =>
  row({
    path,
    type: 'income',
    state: 'client_side',
    reason: '브라우저 판정',
    criteria: { basis: 'kosaf_bracket', max },
  });
const special = (anyOf: string[], path = 'conditions[1]'): ConditionJudgment =>
  row({
    path,
    type: 'special_status',
    state: 'client_side',
    reason: '브라우저 판정',
    criteria: { any_of: anyOf },
  });

const run = (conditions: ConditionJudgment[], co = {}, over = {}) =>
  composeJudgment(base({ conditions, ...over }), co);

describe('소득 조건', () => {
  it('기준값과 같으면 충족, 넘으면 불충족', () => {
    const cs = [row({}), income(8)];
    expect(run(cs, { income_bracket: 8 }).result).toBe('eligible');
    expect(run(cs, { income_bracket: 9 }).result).toBe('ineligible');
    expect(run(cs, { income_bracket: 0 }).result).toBe('eligible');
  });
  it('값이 없으면 판정 불가 → 확인 필요', () => {
    const r = run([row({}), income(8)], {});
    expect(r.result).toBe('check_needed');
    expect(r.conditions[1]?.state).toBe('unknown');
  });
  it('중위소득 비율 기준은 비율 값으로 비교한다', () => {
    const c = row({
      type: 'income',
      state: 'client_side',
      criteria: { basis: 'median_income_pct', max: 150 },
    });
    expect(run([c], { median_income_pct: 150 }).result).toBe('eligible');
    expect(run([c], { median_income_pct: 151 }).result).toBe('ineligible');
    // 소득분위만 입력해서는 비율 기준을 판정할 수 없다
    expect(run([c], { income_bracket: 1 }).result).toBe('check_needed');
  });
  it('기준값(criteria)이 없으면 판정 불가', () => {
    const c = row({ type: 'income', state: 'client_side' });
    expect(run([c], { income_bracket: 1 }).result).toBe('check_needed');
  });
});

describe('특수자격 조건', () => {
  const cs = [special(['disabled', 'veteran_family'])];
  it('하나라도 해당하면 충족', () => {
    expect(run(cs, { special_status: ['veteran_family', 'x'] }).result).toBe(
      'eligible',
    );
  });
  it('해당 없음을 명시하면 불충족', () => {
    expect(run(cs, { special_status_none: true }).result).toBe('ineligible');
  });
  it('다른 자격만 선택했으면 불충족', () => {
    expect(run(cs, { special_status: ['near_poverty'] }).result).toBe(
      'ineligible',
    );
  });
  it('입력하지 않았으면 판정 불가', () => {
    expect(run(cs, {}).result).toBe('check_needed');
    expect(run(cs, { special_status: [] }).result).toBe('check_needed');
  });
});

describe('any_of 묶음', () => {
  const bundle = row({
    path: 'conditions[0]',
    type: 'any_of',
    state: 'client_side',
    reason: '묶음',
  });
  const gpa = row({
    path: 'conditions[0].any_of[0][0]',
    state: 'unmet',
    reason: '3.2 < 3.5',
  });
  const inc = income(5, 'conditions[0].any_of[1][0]');
  it('멤버의 client_side가 충족되면 묶음이 충족된다', () => {
    const r = run([bundle, gpa, inc], { income_bracket: 3 });
    expect(r.conditions[0]?.state).toBe('met');
    expect(r.conditions[2]?.state).toBe('met');
    expect(r.result).toBe('eligible');
  });
  it('모든 그룹이 불충족이면 지원 불가', () => {
    expect(run([bundle, gpa, inc], { income_bracket: 9 }).result).toBe(
      'ineligible',
    );
  });
  it('값이 없으면 묶음은 판정 불가', () => {
    const r = run([bundle, gpa, inc], {});
    expect(r.conditions[0]?.state).toBe('unknown');
    expect(r.result).toBe('check_needed');
  });
  it('그룹 안(AND)에 불충족이 있으면 그 그룹은 충족될 수 없다', () => {
    const g0b = row({
      path: 'conditions[0].any_of[0][1]',
      state: 'client_side',
      type: 'income',
      criteria: { basis: 'kosaf_bracket', max: 5 },
    });
    const r = run([bundle, gpa, g0b, inc], { income_bracket: 3 });
    // 그룹0: gpa unmet → unmet / 그룹1: 소득 충족 → 묶음 충족
    expect(r.result).toBe('eligible');
  });
});

describe('any_of 항상 재합성', () => {
  it('묶음 행이 client_side여도 멤버가 unknown이면 unknown으로 다시 계산한다', () => {
    const bundle = row({
      path: 'conditions[0]',
      type: 'any_of',
      state: 'client_side',
    });
    const m0 = row({ path: 'conditions[0].any_of[0][0]', state: 'unknown' });
    const m1 = row({ path: 'conditions[0].any_of[1][0]', state: 'unmet' });
    const r = run([bundle, m0, m1], {});
    expect(r.conditions[0]?.state).toBe('unknown');
    expect(r.result).toBe('check_needed');
  });
  it('서버가 check_needed로 준 묶음도 멤버 기준으로 다시 계산한다 (모두 unmet이면 지원 불가)', () => {
    const bundle = row({
      path: 'conditions[0]',
      type: 'any_of',
      state: 'unknown',
    });
    const m0 = row({ path: 'conditions[0].any_of[0][0]', state: 'unmet' });
    const m1 = row({ path: 'conditions[0].any_of[1][0]', state: 'unmet' });
    expect(run([bundle, m0, m1], {}, { result: 'check_needed' }).result).toBe(
      'ineligible',
    );
  });
  it('client_side 묶음 행이 재합성되면 묶음 전용 사유를 쓴다', () => {
    const bundle = row({
      path: 'conditions[0]',
      type: 'any_of',
      state: 'client_side',
      reason: '서버',
    });
    const m0 = row({ path: 'conditions[0].any_of[0][0]', state: 'unknown' });
    const r = run([bundle, m0], {});
    expect(r.conditions[0]?.reason).toBe('묶음 안의 조건을 확인해야 합니다');
  });
  it('서버의 check_needed(중복수혜 확인 등)를 더 좋게 바꾸지 않는다', () => {
    expect(run([row({})], {}, { result: 'check_needed' }).result).toBe(
      'check_needed',
    );
  });
});

const dup = (result: 'ok' | 'reduced' | 'conflict' | 'unknown') => ({
  result,
  reasons: [],
  affectsExisting: [],
});

describe('중복수혜 반영', () => {
  it('조건이 모두 충족(eligible)이어도 conflict면 지원 불가', () => {
    const r = run(
      [row({})],
      {},
      { result: 'eligible', duplicate: dup('conflict') },
    );
    expect(r.result).toBe('ineligible');
  });
  it('client_side를 충족해 eligible이 돼도 conflict면 지원 불가', () => {
    const r = run(
      [income(8)],
      { income_bracket: 1 },
      { duplicate: dup('conflict') },
    );
    expect(r.result).toBe('ineligible');
  });
  it('needs_client + unknown은 소득이 충족돼도 확인 필요', () => {
    const r = run(
      [row({}), income(8)],
      { income_bracket: 1 },
      { duplicate: dup('unknown') },
    );
    expect(r.result).toBe('check_needed');
  });
  it('unknown은 지원 불가를 확인 필요로 올리지 않는다', () => {
    expect(
      run([income(8)], { income_bracket: 9 }, { duplicate: dup('unknown') })
        .result,
    ).toBe('ineligible');
    expect(
      run([row({})], {}, { result: 'ineligible', duplicate: dup('unknown') })
        .result,
    ).toBe('ineligible');
  });
  it('reduced·ok는 판정을 바꾸지 않는다', () => {
    expect(
      run([row({})], {}, { result: 'eligible', duplicate: dup('reduced') })
        .result,
    ).toBe('eligible');
    expect(
      run([row({})], {}, { result: 'eligible', duplicate: dup('ok') }).result,
    ).toBe('eligible');
  });
  it('서버가 지원 불가면 conflict가 아니어도 유지한다', () => {
    const r = run(
      [row({ state: 'unmet' })],
      {},
      { result: 'ineligible', duplicate: dup('ok') },
    );
    expect(r.result).toBe('ineligible');
  });
  it('duplicate 본문은 그대로 이어받는다', () => {
    const d = { ...dup('reduced'), expectedAmountKrw: 5, originalAmountKrw: 9 };
    expect(
      run([row({})], {}, { result: 'eligible', duplicate: d }).duplicate,
    ).toEqual(d);
  });
  it('서버가 duplicate unknown으로 check_needed를 내려도 client_side 소득으로 다시 계산한다', () => {
    const over = { result: 'check_needed' as const, duplicate: dup('unknown') };
    expect(run([income(8)], { income_bracket: 9 }, over).result).toBe(
      'ineligible',
    );
    expect(run([income(8)], { income_bracket: 1 }, over).result).toBe(
      'check_needed',
    );
    // duplicate가 ok면 소득 충족 시 지원 가능으로 올라간다
    expect(
      run(
        [income(8)],
        { income_bracket: 1 },
        { result: 'check_needed', duplicate: dup('ok') },
      ).result,
    ).toBe('eligible');
  });
  it('유형별 결과에도 각 유형의 duplicate를 적용한다', () => {
    const r = run(
      [income(8)],
      { income_bracket: 1 },
      {
        byTrack: [
          { track: 0, result: 'needs_client', duplicate: dup('unknown') },
          { track: 1, result: 'needs_client', duplicate: dup('ok') },
          { track: 2, result: 'needs_client', duplicate: dup('conflict') },
        ],
      },
    );
    expect(r.byTrack?.map((t) => t.result)).toEqual([
      'check_needed',
      'eligible',
      'ineligible',
    ]);
    expect(r.byTrack?.[0]?.duplicate.result).toBe('unknown');
  });
});

describe('서버 결과 유지', () => {
  it('서버가 지원 불가면 브라우저 값과 상관없이 유지한다', () => {
    const r = run(
      [row({ state: 'unmet' }), income(8)],
      { income_bracket: 1 },
      { result: 'ineligible' },
    );
    expect(r.result).toBe('ineligible');
    expect(r.conditions[1]?.state).toBe('client_side');
  });
  it('client_side가 없으면 서버 결과를 그대로 쓴다', () => {
    expect(run([row({})], {}, { result: 'eligible' }).result).toBe('eligible');
    expect(
      run([row({ state: 'unknown' })], {}, { result: 'check_needed' }).result,
    ).toBe('check_needed');
  });
  it('unparsed가 있으면 소득이 충족돼도 확인 필요', () => {
    const r = run(
      [income(8)],
      { income_bracket: 1 },
      {
        unparsed: [{ text: '어학 점수', evidence: null }],
      },
    );
    expect(r.result).toBe('check_needed');
  });
  it('유형별 결과(byTrack)도 합성한다', () => {
    const r = run(
      [income(8)],
      { income_bracket: 1 },
      {
        byTrack: [
          { track: 0, result: 'needs_client', duplicate: dup('ok') },
          { track: 1, result: 'ineligible', duplicate: dup('ok') },
        ],
      },
    );
    expect(r.byTrack?.map((t) => t.result)).toEqual(['eligible', 'ineligible']);
  });
  it('입력을 바꾸지 않는다', () => {
    const cs = [income(8)];
    const copy = structuredClone(cs);
    run(cs, { income_bracket: 1 });
    expect(cs).toEqual(copy);
  });
});
