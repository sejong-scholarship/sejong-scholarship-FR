import { buttonClass, subButtonClass } from '../components/Field';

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
      className="fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center gap-3 rounded border border-line bg-white p-3 shadow-lg md:bottom-3"
    >
      <span className="flex-1">새 버전이 있습니다 — 새로고침</span>
      <button type="button" onClick={onRefresh} className={buttonClass}>
        새로고침
      </button>
      <button type="button" onClick={onClose} className={subButtonClass}>
        나중에
      </button>
    </div>
  );
}
