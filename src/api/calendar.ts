import { apiRequestRaw } from './client';

// CAL-1 마감 캘린더 .ics. 어떤 공고를 넣을지는 브라우저가 최종 판정으로 정해 id만 보낸다.
export const ICS_FILENAME = 'sejong-scholarships.ics';
/** CAL-1이 한 번에 받는 공고 수 상한 */
export const ICS_MAX_IDS = 200;

export type IcsExport = {
  blob: Blob;
  /** 게시되지 않아 서버가 건너뛴 공고 수 (X-Skipped-Count) */
  skippedCount: number;
};

export async function requestCalendarIcs(
  scholarshipIds: string[],
): Promise<IcsExport> {
  const res = await apiRequestRaw('POST', '/me/calendar.ics', {
    auth: true,
    accept: 'text/calendar',
    body: { scholarshipIds },
  });
  const skipped = Number(res.headers.get('X-Skipped-Count') ?? 0);
  return {
    blob: await res.blob(),
    skippedCount: Number.isFinite(skipped) && skipped > 0 ? skipped : 0,
  };
}

/** Blob을 파일로 저장한다 (임시 링크 클릭). */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // 일부 브라우저가 다운로드를 시작하기 전에 해제하지 않도록 잠시 뒤에 해제한다.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
