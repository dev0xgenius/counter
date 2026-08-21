import { useMemo, useState } from 'react'
import type { Address } from '@solana/kit'
import { useWalletSession } from '@solana/react-hooks'
import type { BoardState } from '../hooks/useCounterBoard'
import { formatNumber, isComplete, isOwned, progressOf } from '../lib/counter'
import { ProgressBar } from './ProgressBar'
import { Button } from './Button'

const MAX_VISIBLE = 3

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
  const [searchQuery, setSearchQuery] = useState('')
  const [expanded, setExpanded] = useState(false)

  const query = searchQuery.trim().toLowerCase()
  const isSearching = query !== ''

  const filteredCounters = useMemo(() => {
    if (!query) return state.counters
    return state.counters.filter(
      (counter) =>
        counter.data.counterName.toLowerCase().includes(query) ||
        (counter.data.counterDescription ?? '').toLowerCase().includes(query),
    )
  }, [state.counters, query])

  const visibleCounters = expanded
    ? filteredCounters
    : filteredCounters.slice(0, MAX_VISIBLE)
  const hasMore = filteredCounters.length > MAX_VISIBLE
  const hiddenCount = filteredCounters.length - MAX_VISIBLE

  const updateSearch = (value: string) => {
    setSearchQuery(value)
    setExpanded(false)
  }

  return (
    <section aria-labelledby="board-heading">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 id="board-heading" className="font-display text-lg font-bold tracking-tight text-ink">
          Board
        </h2>
        <span className="text-sm tabular-nums text-ink-soft">
          {state.loading
            ? '…'
            : isSearching
              ? `${filteredCounters.length} of ${state.counters.length} counter${state.counters.length === 1 ? '' : 's'}`
              : `${state.counters.length} counter${state.counters.length === 1 ? '' : 's'}`}
        </span>
      </div>

      <div className="relative mb-3">
        <label htmlFor="board-search" className="sr-only">
          Search counters
        </label>
        <input
          id="board-search"
          type="search"
          value={searchQuery}
          onChange={(e) => updateSearch(e.target.value)}
          placeholder="Filter by name or description..."
          autoComplete="off"
          spellCheck={false}
          className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 pr-10 text-sm text-ink shadow-inner placeholder:text-ink-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 focus:shadow-none transition-all duration-150"
        />
        {isSearching && (
          <button
            type="button"
            onClick={() => updateSearch('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-lg leading-none text-ink-soft transition-colors hover:bg-line hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            ×
          </button>
        )}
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
      {!state.loading && !state.error && filteredCounters.length === 0 && (
        <p className="rounded-lg border border-dashed border-line bg-surface/60 p-6 text-center text-sm text-ink-soft">
          {isSearching
            ? 'No counters match your search.'
            : 'No counters yet — create one!'}
        </p>
      )}
      <div id="board-list" className="flex flex-col gap-2">
        {visibleCounters.map((counter, index) => {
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
      {hasMore && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 w-full"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls="board-list"
        >
          {expanded ? 'Show Less' : `See ${hiddenCount} More`}
        </Button>
      )}
    </section>
  )
}
