import type { Address } from '@solana/kit'
import { useWalletSession } from '@solana/react-hooks'
import type { BoardState } from '../hooks/useCounterBoard'
import { formatNumber, isComplete, isOwned, progressOf } from '../lib/counter'
import { ProgressBar } from './ProgressBar'
import { Button } from './Button'

export function CounterBoard({
  state,
  selected,
  onSelect,
  onRetry,
}: {
  state: BoardState
  selected: Address | null
  onSelect: (address: Address) => void
  onRetry: () => void
}) {
  const session = useWalletSession()
  const walletAddress = session?.account.address ?? null

  return (
    <section aria-labelledby="board-heading">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 id="board-heading" className="font-display text-lg font-bold tracking-tight text-ink">
          Board
        </h2>
        <span className="text-sm tabular-nums text-ink-soft">
          {state.loading ? '…' : `${state.counters.length} counter${state.counters.length === 1 ? '' : 's'}`}
        </span>
      </div>

      {state.error && (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-lg border border-danger/30 bg-danger-soft p-4 text-sm text-danger"
        >
          <p className="font-medium">Could not load the board.</p>
          <p className="break-words text-danger/90">{state.error}</p>
          <div>
            <Button variant="danger" size="sm" onClick={onRetry}>
              Retry
            </Button>
          </div>
        </div>
      )}
      {!state.loading && !state.error && state.counters.length === 0 && (
        <p className="rounded-lg border border-dashed border-line bg-surface/60 p-6 text-center text-sm text-ink-soft">
          No counters yet — create one!
        </p>
      )}
      <div className="flex flex-col gap-2">
        {state.counters.map((counter, index) => {
          const progress = progressOf(counter.data)
          const complete = isComplete(counter.data)
          const isSelected = selected === counter.address
          const owned = isOwned(counter.data)
          const isMine = owned && walletAddress === counter.data.authority
          return (
            <button
              key={counter.address}
              type="button"
              onClick={() => onSelect(counter.address)}
              aria-pressed={isSelected}
              style={{ animationDelay: `${index * 45}ms` }}
              className={`animate-rise flex flex-col gap-2 rounded-lg border p-4 text-left shadow-xs transition-all duration-200 ease-soft hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                isSelected
                  ? 'border-accent bg-accent-soft shadow-sm'
                  : 'border-line bg-surface hover:border-line-strong'
              }`}
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="truncate font-semibold tracking-tight text-ink">
                    {counter.data.counterName}
                  </span>
                  {isMine && (
                    <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-medium uppercase tracking-widest text-accent-strong">
                      yours
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-sm tabular-nums text-ink-soft">
                  {formatNumber(progress.current)} / {formatNumber(progress.end)}
                </span>
              </div>
              <ProgressBar percent={progress.percent} complete={complete} />
              <div className="flex items-center justify-between gap-3">
                <span className="truncate text-sm text-ink-soft">
                  {counter.data.counterDescription || '\u00a0'}
                </span>
                {complete && (
                  <span className="shrink-0 rounded-full bg-ok-soft px-2 py-0.5 text-xs font-medium text-ok">
                    complete
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}
