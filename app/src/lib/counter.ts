import { getBase58Decoder, getBase64Encoder, type Address } from '@solana/kit'
import type { SolanaClient } from '@solana/client'
import {
  COUNTER_ACCOUNT_DISCRIMINATOR,
  getCounterAccountDecoder,
  type CounterAccount,
} from '@counter/accounts/counterAccount'
import { COUNTER_PROGRAM_ADDRESS } from '@counter/programs/counter'

type SolanaRpc = SolanaClient['runtime']['rpc']

type GpaFilters = NonNullable<
  Parameters<SolanaRpc['getProgramAccounts']>[1]
>['filters']

export type CounterData = CounterAccount

export type CounterEntry = {
  address: Address
  data: CounterData
}

/** Raw `getAccountInfo` value as returned by the framework-kit account cache. */
export type RawAccountInfo =
  | {
      data: [string, 'base64']
      executable: boolean
      lamports: number | bigint
      owner: string
      rentEpoch: number | bigint
      space: number | bigint
    }
  | null
  | undefined

/** Decode a base64-encoded account payload into a counter account. */
export function decodeAccountData(encoded: string): CounterData {
  const bytes = getBase64Encoder().encode(encoded)
  return getCounterAccountDecoder().decode(bytes)
}

export function decodeCounterData(raw: RawAccountInfo): CounterData | null {
  if (!raw || !raw.data) return null
  return decodeAccountData(raw.data[0])
}

export type BoardCounter = {
  address: Address
  data: CounterData
}

export async function fetchBoard(
  rpc: SolanaRpc,
): Promise<BoardCounter[]> {
  // Cast: `@solana/client` 1.7.0 bundles kit ^5 types with distinct nominal
  // brands, so the kit-7 filter type must be bridged at this boundary.
  const filters = [
    {
      memcmp: {
        offset: 0n,
        bytes: getBase58Decoder().decode(COUNTER_ACCOUNT_DISCRIMINATOR),
        encoding: 'base58',
      },
    },
  ] as unknown as GpaFilters

  const response = await rpc
    .getProgramAccounts(COUNTER_PROGRAM_ADDRESS, {
      encoding: 'base64',
      filters,
    })
    .send()

  return sortBoardCounters(
    response.map(({ account, pubkey }) => ({
      address: pubkey,
      data: decodeAccountData(account.data[0]),
    })),
  )
}

export function sortBoardCounters(counters: BoardCounter[]): BoardCounter[] {
  return [...counters].sort((a, b) => {
    const aRatio = Number(a.data.counterCurrentIndex) / Number(a.data.counterEnd)
    const bRatio = Number(b.data.counterCurrentIndex) / Number(b.data.counterEnd)
    if (aRatio !== bRatio) return bRatio - aRatio
    return b.data.counterCurrentIndex > a.data.counterCurrentIndex ? 1 : -1
  })
}

const numberFormat = new Intl.NumberFormat('en-US')

export function formatNumber(value: bigint | number): string {
  return numberFormat.format(value)
}

export function shortenAddress(address: string, chars = 4): string {
  if (address.length <= chars * 2 + 1) return address
  return `${address.slice(0, chars)}…${address.slice(-chars)}`
}

export function progressOf(data: CounterData): { current: bigint; end: bigint; percent: number } {
  const current = data.counterCurrentIndex
  const end = data.counterEnd
  const percent =
    end === 0n ? 0 : Math.min(100, (Number(current) / Number(end)) * 100)
  return { current, end, percent }
}

export function isComplete(data: CounterData): boolean {
  return data.counterCurrentIndex >= data.counterEnd
}

/** Pubkey::default() — counters with this authority are permissionless (legacy). */
export const LEGACY_AUTHORITY = '11111111111111111111111111111111'

export function isOwned(data: CounterData): boolean {
  return data.authority !== LEGACY_AUTHORITY
}
