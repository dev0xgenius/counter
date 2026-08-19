import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Address } from '@solana/kit'
import { useAccount, useWalletActions } from '@solana/react-hooks'
import { findCounterAccountPda } from '@counter/pdas/counterAccount'
import { decodeCounterData, type CounterData, type RawAccountInfo } from '../lib/counter'

export type CounterAccountState = {
  address: Address | null
  data: CounterData | null
  exists: boolean
  fetching: boolean
  error: unknown
  hasLoadedOnce: boolean
  refetch: () => Promise<void>
}

export function useCounterAccount(name: string | null): CounterAccountState {
  const [address, setAddress] = useState<Address | null>(null)
  const [lastSuccessfulData, setLastSuccessfulData] = useState<CounterData | null>(null)
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false)

  useEffect(() => {
    setAddress(null)
    setLastSuccessfulData(null)
    setHasLoadedOnce(false)
    if (!name) return
    let active = true
    void findCounterAccountPda({ name }).then(([pda]) => {
      if (active) setAddress(pda)
    })
    return () => {
      active = false
    }
  }, [name])

  const entry = useAccount(address ?? undefined, { fetch: true, watch: true })
  const actions = useWalletActions()

  const currentData = useMemo(
    () => decodeCounterData(entry?.data as RawAccountInfo | undefined),
    [entry?.data],
  )

  // Update lastSuccessfulData only when we have valid data and not fetching
  useEffect(() => {
    if (currentData && entry && !entry.fetching) {
      setLastSuccessfulData(currentData)
      setHasLoadedOnce(true)
    }
  }, [currentData, entry?.fetching, entry])

  // Prefer current data, fall back to last successful data during fetch
  const data = currentData ?? lastSuccessfulData

  const refetch = useCallback(async () => {
    if (!address) return
    await actions.fetchAccount(address)
  }, [address, actions])

  return {
    address,
    data,
    exists: data !== null,
    fetching: entry ? entry.fetching : true,
    error: entry?.error ?? null,
    hasLoadedOnce,
    refetch,
  }
}
