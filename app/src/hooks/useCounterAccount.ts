import { useEffect, useMemo, useState } from 'react'
import type { Address } from '@solana/kit'
import { useAccount } from '@solana/react-hooks'
import { findCounterAccountPda } from '@counter/pdas/counterAccount'
import { decodeCounterData, type CounterData, type RawAccountInfo } from '../lib/counter'

export type CounterAccountState = {
  address: Address | null
  data: CounterData | null
  exists: boolean
  fetching: boolean
  error: unknown
}

export function useCounterAccount(name: string | null): CounterAccountState {
  const [address, setAddress] = useState<Address | null>(null)

  useEffect(() => {
    if (!name) {
      setAddress(null)
      return
    }
    let active = true
    void findCounterAccountPda({ name }).then(([pda]) => {
      if (active) setAddress(pda)
    })
    return () => {
      active = false
    }
  }, [name])

  const entry = useAccount(address ?? undefined, { fetch: true, watch: true })
  const data = useMemo(
    () => decodeCounterData(entry?.data as RawAccountInfo | undefined),
    [entry?.data],
  )

  return {
    address,
    data,
    exists: data !== null,
    fetching: entry ? entry.fetching : true,
    error: entry?.error ?? null,
  }
}
