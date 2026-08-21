import { useEffect, useState } from 'react'
import { getWalletStandardConnectors } from '@solana/client'
import { useBalance, useWallet, useWalletActions } from '@solana/react-hooks'
import { Button } from './Button'
import { ShortAddress } from './ShortAddress'

const SOL_DIVISOR = 1_000_000_000n

type DiscoveredConnector = { id: string; name: string; icon?: string }

function useDiscoveredConnectors(): DiscoveredConnector[] {
  const [connectors, setConnectors] = useState<DiscoveredConnector[]>([])

  useEffect(() => {
    const refresh = () => {
      setConnectors(
        getWalletStandardConnectors()
          .filter((c) => c.isSupported())
          .map((c) => ({ id: c.id, name: c.name, icon: c.icon })),
      )
    }
    refresh()
    window.addEventListener('wallet-standard:app-ready', refresh)
    window.addEventListener('wallet-standard:register-wallet', refresh)
    return () => {
      window.removeEventListener('wallet-standard:app-ready', refresh)
      window.removeEventListener('wallet-standard:register-wallet', refresh)
    }
  }, [])

  return connectors
}

export function WalletButton() {
  const wallet = useWallet()
  const actions = useWalletActions()
  const connectors = useDiscoveredConnectors()
  const [menuOpen, setMenuOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(t)
  }, [copied])

  const address = wallet.status === 'connected' ? wallet.session.account.address : null
  const balance = useBalance(address ?? undefined, { watch: true })
  const sol = balance.lamports !== null ? Number(balance.lamports) / Number(SOL_DIVISOR) : null

  const connect = (id: string) => {
    setMenuOpen(false)
    void actions.connectWallet(id, { allowInteractiveFallback: true }).catch((e: unknown) => {
      if (import.meta.env.DEV) console.error('Wallet connect failed:', e)
    })
  }

  if (wallet.status !== 'connected' || !address) {
    return (
      <div className="flex flex-col items-end gap-1">
        <div className="relative">
          <Button
            size="sm"
            onClick={() => setMenuOpen((open) => !open)}
            disabled={connectors.length === 0}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            {wallet.status === 'connecting'
              ? 'Connecting…'
              : connectors.length === 0
                ? 'No wallet found'
                : 'Connect wallet'}
          </Button>
          {menuOpen && (
            <>
              <button
                type="button"
                aria-hidden="true"
                tabIndex={-1}
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setMenuOpen(false)}
              />
              <div
                role="menu"
                aria-label="Choose a wallet"
                className="animate-rise absolute right-0 top-full z-50 mt-2 flex w-56 flex-col gap-0.5 rounded-lg border border-line bg-surface p-1.5 shadow-lg"
              >
                {connectors.map((connector) => (
                  <button
                    key={connector.id}
                    type="button"
                    role="menuitem"
                    onClick={() => connect(connector.id)}
                    className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm font-medium text-ink transition-colors hover:bg-accent-soft focus-visible:bg-accent-soft focus-visible:outline-none"
                  >
                    {connector.icon ? (
                      <img
                        src={connector.icon}
                        alt=""
                        width={20}
                        height={20}
                        className="h-5 w-5 rounded"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-5 w-5 items-center justify-center rounded bg-line text-xs"
                      >
                        {connector.name.charAt(0)}
                      </span>
                    )}
                    {connector.name}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        {connectors.length === 0 && (
          <p className="text-xs text-ink-faint">Install a wallet or use WalletConnect</p>
        )}
        {wallet.status === 'error' && (
          <p className="max-w-48 text-right text-xs text-danger" role="alert">
            Connection failed. Try again.
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3">
      {sol !== null && (
        <span className="hidden text-sm tabular-nums text-ink-soft sm:inline">
          {sol >= 100 ? sol.toFixed(0) : sol.toFixed(2)} SOL
        </span>
      )}
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard.writeText(address).then(() => setCopied(true))
        }}
        title="Copy address"
        className="flex items-center gap-2 rounded-full border border-line-strong bg-surface px-3 py-1.5 text-sm shadow-xs transition-all duration-150 ease-soft hover:border-ink hover:shadow-sm hover:-translate-y-px active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <span className="h-2 w-2 rounded-full bg-ok" aria-hidden="true" />
        <ShortAddress address={address} chars={4} title={address} />
        {copied && (
          <span aria-live="polite" className="text-xs text-ink-faint">
            copied
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={() => {
          void actions.disconnectWallet().catch(() => {})
        }}
        title="Disconnect"
        className="text-sm text-ink-faint transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        Disconnect
      </button>
    </div>
  )
}
