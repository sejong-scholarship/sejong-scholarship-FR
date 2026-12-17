import { useQuery } from '@tanstack/react-query';
import { apiRequest } from './client';
import type { components } from './schema';

// 공고 조회 (학생) SCH-1·2. 판정은 3주차.
export type ScholarshipSummary = components['schemas']['ScholarshipSummaryDto'];
export type ScholarshipList = components['schemas']['ScholarshipListDto'];
export type ScholarshipDetail = components['schemas']['ScholarshipDetailDto'];

export type ScholarshipFilters = {
  category: string;
  applyRoute: string;
  deadline: 'open' | 'all';
  sort: 'deadline' | 'recent';
  page: number;
};

export const CATEGORY_LABELS: Record<string, string> = {
  internal: '교내',
  external_recommended: '교외(학교 추천)',
  external_direct: '교외(직접 신청)',
};
export const APPLY_ROUTE_LABELS: Record<string, string> = {
  school: '학교 경유',
  institution: '기관에 직접',
  both: '둘 다',
};

export function useScholarships(f: ScholarshipFilters) {
  return useQuery({
    queryKey: ['scholarships', f],
    queryFn: ({ signal }) => {
      const q = new URLSearchParams({
        deadline: f.deadline,
        sort: f.sort,
        page: String(f.page),
        limit: '20',
      });
      if (f.category) q.set('category', f.category);
      if (f.applyRoute) q.set('applyRoute', f.applyRoute);
      return apiRequest<ScholarshipList>('GET', `/scholarships?${q}`, {
        signal,
      });
    },
  });
}

export function useScholarship(id: string | undefined) {
  return useQuery({
    queryKey: ['scholarships', 'detail', id],
    enabled: !!id,
    queryFn: ({ signal }) =>
      apiRequest<ScholarshipDetail>(
        'GET',
        `/scholarships/${encodeURIComponent(id ?? '')}`,
        { signal },
      ),
  });
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '상시·미정';
  const d = new Date(iso);
  return new Intl.DateTimeFormat('ko-KR', {
    dateStyle: 'medium',
    timeZone: 'Asia/Seoul',
  }).format(d);
}
