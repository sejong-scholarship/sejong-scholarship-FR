import type { CollectionSource } from '../../../api/admin';

/** 화면에 보여줄 수집 출처. BE CreateCollectionRunDto.source enum과 맞춘다. */
export const COLLECTION_SOURCES: readonly {
  source: CollectionSource;
  label: string;
}[] = [{ source: 'sejong_board', label: '세종대 장학 게시판' }];

export const WORKER_COMMAND = 'uv run python -m sejong_pipeline.worker';
