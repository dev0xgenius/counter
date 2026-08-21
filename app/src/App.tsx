import { useState } from 'react'
import type { Address } from '@solana/kit'
import { Header } from './components/Header'
import { CounterBoard } from './components/CounterBoard'
import { CounterDetail } from './components/CounterDetail'
import { CreateCounterForm } from './components/CreateCounterForm'
import { WalletConnectModal } from './components/WalletConnectModal'
import { useCounterBoard } from './hooks/useCounterBoard'

export default function App() {
  const { state, refresh } = useCounterBoard()
  const [selected, setSelected] = useState<Address | null>(null)

  const selectedName = selected
    ? state.counters.find((c) => c.address === selected)?.data.counterName ?? null
    : null

  return (
    <div className="min-h-screen bg-paper text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-paper"
      >
        Skip to content
      </a>
      <Header />
      <WalletConnectModal />
      <main id="main" className="mx-auto max-w-6xl px-6 py-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
          <div className="flex flex-col gap-8">
            {selectedName ? (
              <CounterDetail key={selectedName} name={selectedName} onIncremented={refresh} />
            ) : (
              <div
                className="rounded-lg border border-dashed border-line-strong bg-surface/60 p-6 text-sm text-ink-soft"
                aria-live="polite"
              >
                {state.loading
                  ? 'Loading counters…'
                  : 'Select a counter from the board to inspect it.'}
              </div>
            )}
            <CounterBoard
              state={state}
              selected={selected}
              onSelect={(address) => setSelected(address)}
              onRetry={refresh}
            />
          </div>
          <div className="lg:sticky lg:top-8 lg:self-start">
            <CreateCounterForm onCreated={refresh} />
          </div>
        </div>
      </main>
    </div>
  )
}
