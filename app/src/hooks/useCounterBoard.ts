import { useCallback, useMemo } from 'react'
import { useProgramAccounts } from '@solana/react-hooks'
import type { SolanaClient } from '@solana/client'
import { getBase58Decoder } from '@solana/kit'
import { COUNTER_ACCOUNT_DISCRIMINATOR } from '@counter/accounts/counterAccount'
import { COUNTER_PROGRAM_ADDRESS } from '@counter/programs/counter'
import { describeError } from '../lib/errors'
import { decodeAccountData, sortBoardCounters, type BoardCounter } from '../lib/counter'

type SolanaRpc = SolanaClient['runtime']['rpc']

type GpaFilters = NonNullable<
  Parameters<SolanaRpc['getProgramAccounts']>[1]
>['filters']

export type BoardState = {
  counters: BoardCounter[]
  loading: boolean
  error: string | null
}

export function useCounterBoard(): {
  state: BoardState
  refresh: () => void
} {
  const filters = useMemo(
    () =>
      [
        {
          memcmp: {
            offset: 0n,
            bytes: getBase58Decoder().decode(COUNTER_ACCOUNT_DISCRIMINATOR),
            encoding: 'base58',
          },
        },
      ] as unknown as GpaFilters,
    [],
  )

  const { accounts, error, isLoading, mutate } = useProgramAccounts(
    COUNTER_PROGRAM_ADDRESS,
    {
      config: { encoding: 'base64', filters },
      swr: { refreshInterval: 5000 },
    },
  )

  const counters = useMemo(
    () =>
      sortBoardCounters(
        (accounts ?? []).map(({ account, pubkey }) => ({
          address: pubkey,
          data: decodeAccountData(account.data[0]),
        })),
      ),
    [accounts],
  )

  const refresh = useCallback(() => {
    void mutate()
  }, [mutate])

  return {
    state: {
      counters,
      loading: isLoading && counters.length === 0,
      error: error ? describeError(error) : null,
    },
    refresh,
  }
}
