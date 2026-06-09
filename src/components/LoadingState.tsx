export function LoadingState() {
  return (
    <div
      className="flex items-center gap-3 rounded-xl bg-emerald-950 px-5 py-4 text-white"
      role="status"
    >
      <span className="size-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
      <span className="font-semibold">Analyzing your fridge photos...</span>
    </div>
  );
}
