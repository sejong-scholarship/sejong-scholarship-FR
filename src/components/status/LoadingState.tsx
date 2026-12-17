export function LoadingState({ label = '불러오는 중…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="py-8 text-center text-gray-500"
    >
      {label}
    </div>
  );
}
