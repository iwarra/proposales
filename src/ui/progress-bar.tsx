/** A determinate bar. Always shows a sliver, so it never looks empty while work is under way. */
export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const percent = max > 0 ? Math.max(4, Math.round((value / max) * 100)) : 4;
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="h-2 w-full overflow-hidden rounded-full bg-chip">
      <div className="h-full rounded-full bg-foreground transition-[width] duration-700 ease-out" style={{ width: `${percent}%` }} />
    </div>
  );
}
