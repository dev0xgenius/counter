import { autoDiscover, createClient } from '@solana/client'
import { RPC_ENDPOINT, WS_ENDPOINT } from './config'

export const solanaClient = createClient({
  endpoint: RPC_ENDPOINT,
  websocketEndpoint: WS_ENDPOINT,
  walletConnectors: autoDiscover(),
})
