/** 새 버전 안내 (registerType: prompt). 사용자가 누를 때만 새로고침한다. */
export function UpdateBanner({
  onRefresh,
  onClose,
}: {
  onRefresh: () => void;
  onClose: () => void;
}) {
  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-md items-center gap-3 rounded border border-gray-300 bg-white p-3 text-sm shadow-lg"
    >
      <span className="flex-1">새 버전이 있습니다 — 새로고침</span>
      <button
        type="button"
        onClick={onRefresh}
        className="rounded bg-gray-900 px-3 py-1 text-white"
      >
        새로고침
      </button>
      <button
        type="button"
        onClick={onClose}
        className="rounded border border-gray-300 px-3 py-1"
      >
        나중에
      </button>
    </div>
  );
}
