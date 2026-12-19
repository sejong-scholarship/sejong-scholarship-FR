import type { StructuringRunStatus } from '../../../api/structuring';
import { STATUS_CLASS, STATUS_LABEL } from './format';

export function StatusBadge({ status }: { status: StructuringRunStatus }) {
  return (
    <span
      className={`inline-block rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap ${STATUS_CLASS[status]}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}
