import {
  autoDiscover,
  createClient,
  deserializeSolanaState,
  subscribeSolanaState,
} from '@solana/client'
import { ConnectorClient, getDefaultConfig } from '@solana/connector/headless'
import { RPC_ENDPOINT, WS_ENDPOINT } from './config'

const PERSIST_KEY = 'counter.solana.state'

type UriListener = (uri: string | null) => void

const uriListeners = new Set<UriListener>()

/** Subscribe to WalletConnect pairing URI changes (null when cleared). */
export function onWalletConnectUri(listener: UriListener): () => void {
  uriListeners.add(listener)
  return () => {
    uriListeners.delete(listener)
  }
}

const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID as string | undefined

function buildConnectorClient(): ConnectorClient | null {
  if (typeof window === 'undefined') return null
  const config = getDefaultConfig({
    appName: 'Counter',
    appUrl: window.location.origin,
    network: 'devnet',
    // Framework-kit owns the session lifecycle; avoid a second auto-connect
    // state machine fighting it.
    autoConnect: false,
    enableMobile: true,
    walletConnect: projectId ? { projectId, defaultChain: 'solana:devnet' } : false,
  })
  if (config.walletConnect && typeof config.walletConnect === 'object') {
    config.walletConnect.onDisplayUri = (uri) => {
      for (const listener of uriListeners) listener(uri)
    }
    config.walletConnect.onSessionEstablished = () => {
      for (const listener of uriListeners) listener(null)
    }
    config.walletConnect.onSessionDisconnected = () => {
      for (const listener of uriListeners) listener(null)
    }
  }
  return new ConnectorClient(config)
}

// Registers the virtual "WalletConnect" wallet into the Wallet Standard
// registry so `autoDiscover()` below picks it up like any extension.
buildConnectorClient()

/**
 * Register Mobile Wallet Adapter wallets (Android deep-link wallets).
 * Mirrors what ConnectorKit's React provider does on mount; gated to Android
 * so desktop users don't see entries that can never connect.
 */
export async function registerMobileWalletAdapter(): Promise<void> {
  if (typeof window === 'undefined') return
  if (!/android/i.test(navigator.userAgent)) return
  try {
    const mod = await import('@solana-mobile/wallet-standard-mobile')
    mod.registerMwa({
      appIdentity: { name: 'Counter', uri: window.location.origin, icon: '/favicon.svg' },
      authorizationCache: mod.createDefaultAuthorizationCache(),
      chains: ['solana:mainnet', 'solana:devnet', 'solana:testnet'],
      chainSelector: mod.createDefaultChainSelector(),
      onWalletNotFound: mod.createDefaultWalletNotFoundHandler(),
    })
  } catch {
    // MWA unavailable — extension + WalletConnect flows still work.
  }
}

export const solanaClient = createClient({
  endpoint: RPC_ENDPOINT,
  websocketEndpoint: WS_ENDPOINT,
  walletConnectors: autoDiscover(),
})

/**
 * Auto-connect on return visits: restore the last connector and reconnect
 * silently. Retries briefly because the WalletConnect wallet registers
 * asynchronously after page load.
 */
function restoreSession(): void {
  const saved = deserializeSolanaState(localStorage.getItem(PERSIST_KEY))
  const connectorId = saved?.lastConnectorId
  if (!connectorId) return

  const attempt = (retriesLeft: number): void => {
    const known = solanaClient.connectors.get(connectorId)
    if (!known) {
      if (retriesLeft > 0) {
        setTimeout(() => attempt(retriesLeft - 1), 400)
      } else {
        localStorage.removeItem(PERSIST_KEY)
      }
      return
    }
    solanaClient.actions.connectWallet(connectorId, { autoConnect: true }).catch(() => {
      localStorage.removeItem(PERSIST_KEY)
    })
  }
  attempt(12)
}

if (typeof window !== 'undefined') {
  restoreSession()
  subscribeSolanaState(solanaClient, (state) => {
    try {
      localStorage.setItem(PERSIST_KEY, JSON.stringify(state))
    } catch {
      // Storage full/unavailable — reconnection simply won't persist.
    }
  })
}
