import type { components } from '../api/schema';
import type { ClientOnly } from '../profile/types';

// 서버 판정(JDG-1·2) + 브라우저 전용 값(소득분위·특수자격) → 최종 판정 (스키마 §6).
// 순수 함수: 네트워크·저장소를 쓰지 않는다. 브라우저 전용 값은 이 함수 안에서만 쓰고 밖으로 내보내지 않는다.

/** JDG-2 (조건별 사유·근거 포함) */
export type Judgment = components['schemas']['JudgmentDto'];
export type ConditionJudgment = components['schemas']['ConditionJudgmentDto'];
/** JDG-1 (사유·근거 문장 없는 경량 판정) */
export type JudgmentSummary = components['schemas']['JudgmentSummaryDto'];
export type ConditionState = ConditionJudgment['state'];
export type FinalResult = 'eligible' | 'check_needed' | 'ineligible';

/** 합성에 필요한 최소 조건 행. JDG-1·JDG-2 둘 다 이 모양을 만족한다. */
export type ConditionRow = Pick<
  ConditionJudgment,
  'path' | 'type' | 'state' | 'criteria'
> & {
  reason?: string;
};
export type DuplicateResult = components['schemas']['DuplicateDto']['result'];
type TrackRow = {
  track: number;
  name?: string;
  reason?: string;
  result: Judgment['result'];
  duplicate: { result: DuplicateResult };
};
type JudgmentBase<C extends ConditionRow> = {
  result: Judgment['result'];
  conditions: C[];
  byTrack?: TrackRow[];
  duplicate: { result: DuplicateResult };
};

type WithFinal<R extends { result: unknown }> = Omit<R, 'result'> & {
  result: FinalResult;
};
export type Composed<T extends JudgmentBase<ConditionRow>> = Omit<
  T,
  'result' | 'byTrack'
> & {
  result: FinalResult;
  byTrack?: WithFinal<NonNullable<T['byTrack']>[number]>[];
};
export type ComposedJudgment = Composed<Judgment>;
export type ComposedSummary = Composed<JudgmentSummary>;

const unparsedCountOf = (j: Judgment | JudgmentSummary): number =>
  'unparsedCount' in j ? j.unparsedCount : j.unparsed.length;

const MEMBER = /^(.*)\.any_of\[(\d+)\]\[(\d+)\]$/;

/** AND: unmet > client_side > unknown > met */
export function andState(states: readonly ConditionState[]): ConditionState {
  if (states.includes('unmet')) return 'unmet';
  if (states.includes('client_side')) return 'client_side';
  if (states.includes('unknown')) return 'unknown';
  return 'met';
}

/** OR: 하나라도 met → met, 전부 unmet → unmet, client_side가 남으면 client_side, 아니면 unknown */
export function orState(states: readonly ConditionState[]): ConditionState {
  if (states.includes('met')) return 'met';
  if (states.length > 0 && states.every((s) => s === 'unmet')) return 'unmet';
  if (states.includes('client_side')) return 'client_side';
  return 'unknown';
}

/** 공고 결과 (§6): unmet → ineligible, unknown·unparsed → check_needed, 그 외 eligible */
export function finalResult(
  states: readonly ConditionState[],
  hasUnparsed: boolean,
): FinalResult {
  if (states.includes('unmet')) return 'ineligible';
  if (
    states.includes('unknown') ||
    states.includes('client_side') ||
    hasUnparsed
  )
    return 'check_needed';
  return 'eligible';
}

type Outcome = { state: ConditionState; reason: string };

function resolveIncome(
  criteria: Record<string, unknown> | undefined,
  co: ClientOnly,
): Outcome {
  const max = criteria?.max;
  const basis = criteria?.basis;
  if (
    typeof max !== 'number' ||
    (basis !== 'kosaf_bracket' && basis !== 'median_income_pct')
  )
    return {
      state: 'unknown',
      reason: '소득 기준을 알 수 없어 직접 확인이 필요합니다',
    };
  const isBracket = basis === 'kosaf_bracket';
  const value = isBracket ? co.income_bracket : co.median_income_pct;
  const unit = isBracket ? '구간' : '%';
  const label = isBracket ? '소득분위' : '기준 중위소득 비율';
  if (value === undefined)
    return {
      state: 'unknown',
      reason: `${label}를 입력하면 판정됩니다 (기준 ${max}${unit} 이하)`,
    };
  return value <= max
    ? { state: 'met', reason: `${label} ${value}${unit} ≤ 기준 ${max}${unit}` }
    : {
        state: 'unmet',
        reason: `${label} ${value}${unit} > 기준 ${max}${unit}`,
      };
}

function resolveSpecial(
  criteria: Record<string, unknown> | undefined,
  co: ClientOnly,
): Outcome {
  const anyOf = criteria?.any_of;
  if (!Array.isArray(anyOf) || anyOf.length === 0)
    return {
      state: 'unknown',
      reason: '특수자격 기준을 알 수 없어 직접 확인이 필요합니다',
    };
  const selected = co.special_status ?? [];
  if (selected.some((s) => anyOf.includes(s)))
    return { state: 'met', reason: '선택한 특수자격이 기준에 해당합니다' };
  if (selected.length > 0 || co.special_status_none)
    return {
      state: 'unmet',
      reason: '선택한 특수자격 중 기준에 해당하는 것이 없습니다',
    };
  return {
    state: 'unknown',
    reason: '특수자격을 입력하면 판정됩니다 (해당 없으면 "해당 없음" 선택)',
  };
}

function resolveCondition<C extends ConditionRow>(c: C, co: ClientOnly): C {
  // 묶음 행은 아래에서 멤버 행으로 다시 계산한다
  if (c.state !== 'client_side' || c.type === 'any_of') return c;
  const o =
    c.type === 'income'
      ? resolveIncome(c.criteria, co)
      : c.type === 'special_status'
        ? resolveSpecial(c.criteria, co)
        : {
            state: 'unknown' as const,
            reason: '이 조건은 직접 확인이 필요합니다',
          };
  return { ...c, ...o };
}

/** 조건 행(묶음 행 + 멤버 행 포함)을 브라우저 값으로 다시 판정한다. */
export function resolveConditions<C extends ConditionRow>(
  conditions: readonly C[],
  co: ClientOnly,
): C[] {
  const resolved = conditions.map((c) => resolveCondition(c, co));
  // any_of 묶음 재집계: 멤버 행을 그룹(AND) → 묶음(OR)으로 합친다
  return resolved.map((c) => {
    if (c.type !== 'any_of') return c;
    const groups = new Map<number, ConditionState[]>();
    for (const m of resolved) {
      const hit = MEMBER.exec(m.path);
      if (hit?.[1] === c.path) {
        const g = Number(hit[2]);
        groups.set(g, [...(groups.get(g) ?? []), m.state]);
      }
    }
    if (groups.size === 0) return c;
    const state = orState([...groups.values()].map(andState));
    // 서버가 정한 상태가 그대로면 서버의 사유 문구를 살린다
    return state === c.state ? c : { ...c, state, reason: anyOfReason(state) };
  });
}

function anyOfReason(state: ConditionState): string {
  if (state === 'met') return '묶음 안의 조건 중 하나를 충족합니다';
  if (state === 'unmet') return '묶음 안의 모든 선택지가 충족되지 않습니다';
  return '묶음 안의 조건을 확인해야 합니다';
}

/** 최상위 조건 상태 (멤버 행 제외) */
const topLevel = (cs: readonly ConditionRow[]) =>
  cs.filter((c) => !MEMBER.test(c.path));

const RANK: Record<FinalResult, number> = {
  ineligible: 0,
  check_needed: 1,
  eligible: 2,
};

export function composeJudgment(j: Judgment, co: ClientOnly): ComposedJudgment;
export function composeJudgment(
  j: JudgmentSummary,
  co: ClientOnly,
): ComposedSummary;
export function composeJudgment(
  j: Judgment | JudgmentSummary,
  co: ClientOnly,
): ComposedJudgment | ComposedSummary {
  const unparsed = unparsedCountOf(j);
  // 서버가 이미 지원 불가면 브라우저 판정이 필요 없다
  // any_of는 묶음 행의 상태를 믿지 않고 항상 멤버 행으로 다시 계산한다
  const conditions: ConditionRow[] =
    j.result === 'ineligible'
      ? j.conditions
      : resolveConditions(j.conditions, co);

  const hasClientSide = j.conditions.some((c) => c.state === 'client_side');
  const toFinal = (
    r: Judgment['result'],
    duplicate: DuplicateResult,
  ): FinalResult => {
    if (r === 'ineligible') return 'ineligible';
    const recomputed = finalResult(
      topLevel(conditions).map((c) => c.state),
      unparsed > 0,
    );
    // 서버 result는 중복수혜를 이미 합친 값이라 needs_client 신호가 사라질 수 있다.
    // client_side 조건이 있으면 서버 result를 믿지 않고 조건 재합성 결과로 다시 계산한다.
    const merged =
      r === 'needs_client' || hasClientSide
        ? recomputed
        : // client_side가 없으면 서버가 정한 결과보다 좋게 바꾸지 않는다
          RANK[recomputed] < RANK[r]
          ? recomputed
          : r;
    return applyDuplicate(merged, duplicate);
  };
  const { byTrack, ...rest } = j;
  return {
    ...rest,
    conditions,
    result: toFinal(j.result, j.duplicate.result),
    ...(byTrack && {
      byTrack: byTrack.map((t) => ({
        ...t,
        result: toFinal(t.result, t.duplicate.result),
      })),
    }),
  } as ComposedJudgment | ComposedSummary;
}

/** 중복수혜 반영 (judgments.md): conflict → ineligible, unknown → (ineligible이 아니면) check_needed */
export function applyDuplicate(
  r: FinalResult,
  duplicate: DuplicateResult,
): FinalResult {
  if (r === 'ineligible') return r;
  if (duplicate === 'conflict') return 'ineligible';
  if (duplicate === 'unknown') return 'check_needed';
  return r;
}

export const RESULT_LABELS: Record<FinalResult, string> = {
  eligible: '지원 가능',
  check_needed: '확인 필요',
  ineligible: '지원 불가',
};
