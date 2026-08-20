export function ProgressBar({
  percent,
  complete,
}: {
  percent: number
  complete: boolean
}) {
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-line shadow-inner"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
    >
      <div
        className={`h-full rounded-full shadow-xs transition-[width] duration-500 ease-soft ${
          complete
            ? 'bg-ok'
            : 'bg-gradient-to-r from-accent-strong to-accent'
        }`}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
