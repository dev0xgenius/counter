import { useWalletSession } from '@solana/react-hooks'
import { Button } from './Button'
import { ProgressBar } from './ProgressBar'
import { useCounterAccount } from '../hooks/useCounterAccount'
import { useCounterMutations } from '../hooks/useCounterMutations'
import { explorerAddressUrl, explorerTxUrl } from '../lib/config'
import { formatNumber, isComplete, isOwned, progressOf, shortenAddress } from '../lib/counter'
import { COUNTER_PROGRAM_ADDRESS } from '@counter/programs/counter'
import { useState, useEffect } from 'react'

function Label({ children }: { children: string }) {
  return <dt className="text-xs font-medium uppercase tracking-wider text-ink-faint">{children}</dt>
}

export function CounterDetail({ name, onIncremented }: { name: string; onIncremented?: () => void }) {
  const { address, data, fetching, error, hasLoadedOnce, refetch } = useCounterAccount(name)
  const { increment, isSending, status, error: txError } = useCounterMutations()
  const session = useWalletSession()
  const [confirmedSig, setConfirmedSig] = useState<string | null>(null)
  const [optimisticCount, setOptimisticCount] = useState<bigint | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  useEffect(() => {
    if (optimisticCount !== null && data && data.counterCurrentIndex >= optimisticCount) {
      setOptimisticCount(null)
    }
  }, [data, optimisticCount])

  if (!hasLoadedOnce && fetching && !data) {
    return (
      <div className="animate-pulse rounded-lg border border-line bg-surface p-6" aria-busy="true">
        <div className="h-6 w-1/3 rounded bg-line" />
        <div className="mt-4 h-12 w-2/3 rounded bg-line" />
        <div className="mt-4 h-2 rounded bg-line" />
      </div>
    )
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-lg border border-danger/30 bg-danger-soft p-6 text-sm text-danger"
      >
        Could not load this counter: {String(error)}
      </div>
    )
  }

  if (!address || !data) {
    return (
      <div className="rounded-lg border border-line bg-surface p-6 text-sm text-ink-soft">
        This counter was not found on chain.
      </div>
    )
  }

  const effectiveData =
    optimisticCount !== null ? { ...data, counterCurrentIndex: optimisticCount } : data
  const progress = progressOf(effectiveData)
  const complete = isComplete(effectiveData)

  const handleIncrement = () => {
    setConfirmedSig(null)
    setIsRefreshing(true)
    void increment(name)
      .then(async (sig) => {
        setOptimisticCount(data.counterCurrentIndex + 1n)
        setConfirmedSig(sig.toString())
        await refetch()
        onIncremented?.()
      })
      .catch(() => {})
      .finally(() => setIsRefreshing(false))
  }

  const showSending = isSending || status === 'loading' || isRefreshing
  const showError = txError

  const owned = isOwned(data)
  const isOwner = owned && session?.account.address === data.authority
  const canIncrement = !owned || isOwner
  const hint = !session
    ? owned
      ? 'Connect a wallet to increment.'
      : 'Connect a wallet to increment. This counter is permissionless.'
    : owned && !isOwner
      ? 'Only the counter owner can increment.'
      : null

  return (
    <div className="animate-rise rounded-lg border border-line bg-surface p-6 shadow-sm">
      <div className="flex flex-col gap-1">
        <div className="flex items-baseline gap-2">
          <h2 className="font-display text-xl font-bold tracking-tight text-ink">{data.counterName}</h2>
          {!owned && (
            <span className="rounded-full border border-line-strong bg-paper px-2 py-0.5 text-[10px] font-medium uppercase tracking-widest text-ink-soft">
              legacy
            </span>
          )}
        </div>
        {data.counterDescription && (
          <p className="text-sm text-ink-soft">{data.counterDescription}</p>
        )}
      </div>

      <div className="mt-6 flex flex-col gap-1" aria-label="Count">
        <span className="text-sm text-ink-soft">Count</span>
        <span
          key={progress.current.toString()}
          className="animate-pop font-display text-6xl font-bold tabular-nums tracking-tight text-ink"
        >
          {formatNumber(progress.current)}
        </span>
        <span className="text-sm text-ink-soft">
          of {formatNumber(progress.end)} ·{' '}
          {complete ? 'complete' : `${Math.round(progress.percent)}%`}
        </span>
      </div>

      <div className="mt-4">
        <ProgressBar percent={progress.percent} complete={complete} />
      </div>

      <div className="mt-6 flex flex-col gap-3">
        <Button
          onClick={handleIncrement}
          disabled={complete || !session || showSending || !canIncrement}
          className="w-full"
        >
          {complete
            ? 'Counter complete'
            : showSending
              ? 'Incrementing…'
              : !canIncrement
                ? 'Only the owner can increment'
                : 'Increment +1'}
        </Button>
        {hint && !complete && (
          <p className="text-center text-sm text-ink-soft">{hint}</p>
        )}
        {(showError || confirmedSig) && (
          <p
            className={`text-center text-sm ${showError ? 'text-danger' : 'text-ok'}`}
            role="alert"
          >
            {showError}
            {!showError && confirmedSig && (
              <>
                Done.{' '}
                <a
                  className="underline underline-offset-2"
                  href={explorerTxUrl(confirmedSig)}
                  target="_blank"
                  rel="noreferrer"
                >
                  View transaction
                </a>
              </>
            )}
          </p>
        )}
      </div>

      <dl className="mt-6 grid grid-cols-1 gap-3 border-t border-line pt-5 sm:grid-cols-2">
        <div className="flex flex-col gap-0.5">
          <Label>Owner</Label>
          <dd className="break-all font-mono text-xs text-ink-soft">
            {owned ? (
              <a
                href={explorerAddressUrl(data.authority)}
                target="_blank"
                rel="noreferrer"
                className="hover:text-accent-strong"
              >
                {shortenAddress(data.authority, 8)}
              </a>
            ) : (
              <span className="italic">permissionless (legacy)</span>
            )}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <Label>PDA</Label>
          <dd className="break-all font-mono text-xs text-ink-soft">
            <a
              href={explorerAddressUrl(address)}
              target="_blank"
              rel="noreferrer"
              className="hover:text-accent-strong"
            >
              {shortenAddress(address, 8)}
            </a>
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <Label>Program</Label>
          <dd className="break-all font-mono text-xs text-ink-soft">
            <a
              href={explorerAddressUrl(COUNTER_PROGRAM_ADDRESS)}
              target="_blank"
              rel="noreferrer"
              className="hover:text-accent-strong"
            >
              {shortenAddress(COUNTER_PROGRAM_ADDRESS, 8)}
            </a>
          </dd>
        </div>
      </dl>
    </div>
  )
}
