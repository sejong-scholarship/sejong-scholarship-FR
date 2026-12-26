import type { ProfileFormValues } from '../../profile/form';

export const STEPS: {
  label: string;
  fields: (keyof ProfileFormValues)[];
}[] = [
  {
    label: '학적',
    fields: [
      'enrollment_status',
      'grade_level',
      'completed_semesters',
      'is_final_year',
      'within_regular_semesters',
      'birth_year',
      'departments',
    ],
  },
  { label: '성적', fields: ['terms', 'cumulative_gpa'] },
  {
    label: '거주지',
    fields: [
      'residence_sido',
      'residence_sigungu',
      'guardian_sido',
      'guardian_sigungu',
      'hs_sido',
      'hs_sigungu',
      'tuition_krw',
    ],
  },
  { label: '수혜', fields: ['receipts'] },
  {
    label: '소득',
    fields: [
      'income_bracket',
      'median_income_pct',
      'special_status',
      'special_status_none',
    ],
  },
];

export const LAST_STEP = STEPS.length - 1;
export const stepTitleId = (i: number) => `profile-step-${i}`;
