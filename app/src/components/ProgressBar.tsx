export function ProgressBar({
  percent,
  complete,
}: {
  percent: number
  complete: boolean
}) {
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-line"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-500 ${complete ? 'bg-ok' : 'bg-accent'}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}