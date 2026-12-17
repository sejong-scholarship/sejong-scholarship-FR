import type { CollectionRunStatus } from '../../../api/admin';
import { STATUS_BADGE_CLASS, STATUS_LABEL } from './format';

export function StatusBadge({ status }: { status: CollectionRunStatus }) {
  return (
    <span
      className={`inline-block rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap ${STATUS_BADGE_CLASS[status]}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}
