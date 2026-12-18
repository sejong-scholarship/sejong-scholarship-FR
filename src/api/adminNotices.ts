import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAdminSession } from '../admin/admin-session-context';
import { apiRequest } from './client';
import type { components } from './schema';

// 관리자 공고 등록·검수 ADN-1~4
export type NoticeSummary = components['schemas']['NoticeSummaryDto'];
export type NoticeList = components['schemas']['NoticeListDto'];
export type NoticeDetail = components['schemas']['NoticeDetailDto'];
export type NoticeStatus = NoticeSummary['status'];
export type NoticeSource = NoticeSummary['source'];

export const STATUS_LABELS: Record<NoticeStatus, string> = {
  collected: '수집됨',
  structured: '구조화됨',
  failed: '실패',
  published: '게시',
  hidden: '숨김',
};
export const SOURCE_LABELS: Record<NoticeSource, string> = {
  sejong_board: '세종대 게시판',
  kosaf_api: '한국장학재단',
  manual: '수동 등록',
};

export const MAX_FILES = 3;
export const MAX_FILE_BYTES = 20 * 1024 * 1024;

export type NoticeFilters = {
  status: string;
  source: string;
  q: string;
  page: number;
};

export const noticeKeys = {
  all: ['admin', 'notices'] as const,
  list: (f: NoticeFilters) => ['admin', 'notices', 'list', f] as const,
  detail: (id: string) => ['admin', 'notices', 'detail', id] as const,
};

export function useNoticeList(f: NoticeFilters) {
  const { accessToken: adminToken } = useAdminSession();
  return useQuery({
    queryKey: noticeKeys.list(f),
    queryFn: ({ signal }) => {
      const q = new URLSearchParams({ page: String(f.page), limit: '20' });
      if (f.status) q.set('status', f.status);
      if (f.source) q.set('source', f.source);
      if (f.q.trim()) q.set('q', f.q.trim());
      return apiRequest<NoticeList>('GET', `/admin/notices?${q}`, {
        adminToken,
        signal,
      });
    },
  });
}

export function useNoticeDetail(id: string) {
  const { accessToken: adminToken } = useAdminSession();
  return useQuery({
    queryKey: noticeKeys.detail(id),
    queryFn: ({ signal }) =>
      apiRequest<NoticeDetail>(
        'GET',
        `/admin/notices/${encodeURIComponent(id)}`,
        { adminToken, signal },
      ),
  });
}

export function useUpdateNoticeStatus(id: string) {
  const { accessToken: adminToken } = useAdminSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { status: 'published' | 'hidden'; reason?: string }) =>
      apiRequest<NoticeDetail>(
        'PATCH',
        `/admin/notices/${encodeURIComponent(id)}/status`,
        {
          adminToken,
          body,
        },
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: noticeKeys.all }),
  });
}

export type NewNotice = {
  title: string;
  organization: string;
  url: string;
  bodyText: string;
  files: File[];
};

export function useCreateNotice() {
  const { accessToken: adminToken } = useAdminSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (n: NewNotice) => {
      const form = new FormData();
      form.set('title', n.title.trim());
      if (n.organization.trim())
        form.set('organization', n.organization.trim());
      if (n.url.trim()) form.set('url', n.url.trim());
      form.set('bodyText', n.bodyText);
      n.files.forEach((f) => form.append('files', f));
      return apiRequest<NoticeDetail>('POST', '/admin/notices', {
        adminToken,
        body: form,
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: noticeKeys.all }),
  });
}

/** 파일 선택 단계의 클라이언트 검증. 서버는 매직바이트까지 다시 확인한다. */
export function validateFiles(files: File[]): string | undefined {
  if (files.length > MAX_FILES)
    return `PDF는 최대 ${MAX_FILES}개까지 올릴 수 있습니다.`;
  for (const f of files) {
    if (!/\.pdf$/i.test(f.name))
      return `${f.name}: PDF 파일만 올릴 수 있습니다.`;
    if (f.size > MAX_FILE_BYTES)
      return `${f.name}: 20MB를 넘는 파일은 올릴 수 없습니다.`;
  }
  return undefined;
}
