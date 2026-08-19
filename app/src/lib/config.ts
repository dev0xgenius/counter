export const RPC_ENDPOINT =
  import.meta.env.VITE_SOLANA_RPC_URL ?? 'https://devnet.rpcpool.com'

export const WS_ENDPOINT =
  import.meta.env.VITE_SOLANA_WS_URL ??
  RPC_ENDPOINT.replace('https://', 'wss://').replace('http://', 'ws://')

const EXPLORER_BASE = 'https://explorer.solana.com'
const CLUSTER_QUERY = 'cluster=devnet'

export function explorerAddressUrl(address: string): string {
  return `${EXPLORER_BASE}/address/${address}?${CLUSTER_QUERY}`
}

export function explorerTxUrl(signature: string): string {
  return `${EXPLORER_BASE}/tx/${signature}?${CLUSTER_QUERY}`
}
