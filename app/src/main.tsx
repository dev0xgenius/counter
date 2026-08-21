import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/dm-sans'
import './index.css'
import { SolanaProvider } from '@solana/react-hooks'
import { registerMobileWalletAdapter, solanaClient } from './lib/solana-client'
import App from './App.tsx'

void registerMobileWalletAdapter()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SolanaProvider client={solanaClient}>
      <App />
    </SolanaProvider>
  </StrictMode>,
)
