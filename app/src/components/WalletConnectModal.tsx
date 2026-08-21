import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { onWalletConnectUri } from '../lib/solana-client'
import { Button } from './Button'

export function WalletConnectModal() {
  const [uri, setUri] = useState<string | null>(null)

  useEffect(() => onWalletConnectUri(setUri), [])

  if (!uri) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Connect via WalletConnect"
    >
      <div className="animate-rise w-full max-w-xs rounded-lg border border-line bg-surface p-6 text-center shadow-lg">
        <h3 className="font-display text-lg font-bold tracking-tight text-ink">Scan to connect</h3>
        <p className="mt-1 text-sm text-ink-soft">
          Scan this code with your phone&rsquo;s wallet app.
        </p>
        <div className="mx-auto mt-4 w-fit rounded-md border border-line bg-white p-3">
          <QRCodeSVG value={uri} size={192} level="M" />
        </div>
        <Button variant="ghost" size="sm" className="mt-5 w-full" onClick={() => setUri(null)}>
          Cancel
        </Button>
      </div>
    </div>
  )
}
