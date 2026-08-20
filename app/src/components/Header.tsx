import { WalletButton } from './WalletButton'
import { ThemeToggle } from './ThemeToggle'
import { RPC_ENDPOINT } from '../lib/config'

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/75 shadow-xs backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-baseline gap-3">
          <span className="font-display text-xl font-bold tracking-tight text-ink">
            Counter
          </span>
          <span className="rounded-full border border-line-strong bg-surface/60 px-2 py-0.5 text-[10px] font-medium uppercase tracking-widest text-ink-soft">
            devnet
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <WalletButton />
        </div>
      </div>
      <div className="border-t border-line px-6 py-1.5">
        <p className="mx-auto max-w-6xl text-xs text-ink-faint">
          RPC: <span className="font-mono">{RPC_ENDPOINT}</span>
        </p>
      </div>
    </header>
  )
}
