import type { PortalPrefill } from '../api/studentVerification';
import type { ProfileFormValues } from './form';
import { DEPARTMENTS } from './departments';

/** 포털 인증 직후 프로필 폼으로 넘기는 라우터 state (스토리지에 두지 않는다) */
export type ProfilePrefillState = { prefill?: PortalPrefill };

export function readPrefill(state: unknown): PortalPrefill | undefined {
  const p = (state as ProfilePrefillState | null)?.prefill;
  return p && Array.isArray(p.departments) ? p : undefined;
}

/** 포털 값으로 폼의 학과·학년·재학 상태를 덮어쓴다. 나머지는 그대로. */
export function applyPrefill(
  values: ProfileFormValues,
  prefill: PortalPrefill,
): ProfileFormValues {
  const known = new Set(DEPARTMENTS.map((d) => d.code));
  const codes = prefill.departments.filter((c) => known.has(c));
  return {
    ...values,
    ...(prefill.enrollmentStatus && {
      enrollment_status: prefill.enrollmentStatus,
    }),
    ...(prefill.gradeLevel !== undefined && {
      grade_level: String(prefill.gradeLevel),
    }),
    ...(codes.length > 0 && { departments: codes.map((code) => ({ code })) }),
  };
}
