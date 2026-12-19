import { useStructuringSummary } from '../../../api/structuring';
import { ErrorState, LoadingState } from '../../../components/status';
import { SOURCE_LABEL, usd } from './format';

/** ADM-S7: 공고 구조화 현황과 누적 비용 */
export function SummaryCard() {
  const summary = useStructuringSummary();
  let body;
  if (summary.isPending) body = <LoadingState label="현황을 불러오는 중…" />;
  else if (summary.isError)
    body = (
      <ErrorState
        message={summary.error.message}
        onRetry={() => void summary.refetch()}
      />
    );
  else {
    const { notices, bySource, totalCostUsd } = summary.data;
    const stats: [string, number][] = [
      ['구조화 대기', notices.collected],
      ['실패', notices.failed],
      ['게시', notices.published],
      ['숨김', notices.hidden],
    ];
    body = (
      <>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {stats.map(([label, n]) => (
            <div key={label}>
              <dt className="text-xs text-gray-600">{label}</dt>
              <dd className="text-xl font-semibold">{n}</dd>
            </div>
          ))}
          <div>
            <dt className="text-xs text-gray-600">누적 비용</dt>
            <dd className="text-xl font-semibold">{usd(totalCostUsd)}</dd>
          </div>
        </dl>
        <table
          aria-label="출처별 현황"
          className="mt-3 w-full text-left text-sm"
        >
          <thead className="border-b border-gray-300 text-gray-600">
            <tr>
              <th scope="col" className="py-1 font-medium">
                출처
              </th>
              <th scope="col" className="py-1 font-medium">
                대기
              </th>
              <th scope="col" className="py-1 font-medium">
                실패
              </th>
              <th scope="col" className="py-1 font-medium">
                게시
              </th>
              <th scope="col" className="py-1 font-medium">
                숨김
              </th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(bySource).map(([source, c]) => (
              <tr key={source} className="border-b border-gray-100">
                <th scope="row" className="py-1 font-normal">
                  {SOURCE_LABEL[source] ?? source}
                </th>
                <td>{c.collected}</td>
                <td>{c.failed}</td>
                <td>{c.published}</td>
                <td>{c.hidden}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </>
    );
  }
  return (
    <section
      aria-labelledby="structuring-summary"
      className="rounded border border-gray-200 p-4"
    >
      <h2 id="structuring-summary" className="mb-3 text-lg font-semibold">
        구조화 현황
      </h2>
      {body}
    </section>
  );
}
