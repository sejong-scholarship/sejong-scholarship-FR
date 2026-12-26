export function LoadingState({
  label = '불러오는 중입니다.',
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col gap-2.5 border-b border-line py-5 leading-[21px]"
    >
      <p>{label}</p>
      <span className="h-3 w-full max-w-[480px] rounded-[2px] bg-skeleton" />
      <span className="h-3 w-2/3 max-w-[320px] rounded-[2px] bg-skeleton" />
    </div>
  );
}
