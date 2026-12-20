import type { CollectionSource } from '../../../api/admin';

/** 화면에 보여줄 수집 출처. BE CreateCollectionRunDto.source enum과 맞춘다. */
export const COLLECTION_SOURCES: readonly {
  source: CollectionSource;
  label: string;
  /** 게시판형 출처만 최대 페이지·첨부파일 옵션이 의미가 있다 */
  board: boolean;
}[] = [
  { source: 'sejong_board', label: '세종대 장학 게시판', board: true },
  { source: 'kosaf_api', label: '한국장학재단 API', board: false },
];

export const WORKER_COMMAND = 'uv run python -m sejong_pipeline.worker';
