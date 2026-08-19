import { useEffect, useState } from 'react'
import { getWalletStandardConnectors } from '@solana/client'
import { useBalance, useWallet, useWalletActions } from '@solana/react-hooks'
import { Button } from './Button'
import { ShortAddress } from './ShortAddress'

const SOL_DIVISOR = 1_000_000_000n

type DiscoveredConnector = { id: string; name: string }

export function WalletButton() {
  const wallet = useWallet()
  const actions = useWalletActions()
  const [connectors, setConnectors] = useState<DiscoveredConnector[]>([])
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const refresh = () => {
      setConnectors(
        getWalletStandardConnectors()
          .filter((c) => c.isSupported())
          .map((c) => ({ id: c.id, name: c.name })),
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

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(t)
  }, [copied])

  const address = wallet.status === 'connected' ? wallet.session.account.address : null
  const balance = useBalance(address ?? undefined, { watch: true })
  const sol = balance.lamports !== null ? Number(balance.lamports) / Number(SOL_DIVISOR) : null

  const connect = () => {
    if (connectors.length === 0) return
    void actions
      .connectWallet(connectors[0].id, { allowInteractiveFallback: true })
      .catch((e: unknown) => {
        if (import.meta.env.DEV) console.error('Wallet connect failed:', e)
      })
  }

  if (wallet.status !== 'connected' || !address) {
    return (
      <div className="flex flex-col items-end gap-1">
        <Button size="sm" onClick={connect} disabled={connectors.length === 0}>
          {connectors.length === 0 ? 'No wallet found' : `Connect wallet`}
        </Button>
        {connectors.length === 0 && (
          <p className="text-xs text-ink-faint">Install a wallet-standard extension</p>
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
