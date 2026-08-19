import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { createClient, createTransactionHelper, createWalletTransactionSigner } from '@solana/client'
import {
  createKeyPairFromBytes,
  createKeyPairSignerFromBytes,
  signTransaction,
  type Transaction,
} from '@solana/kit'
import { getIncrementInstructionAsync } from '../../clients/counter/src/generated/instructions/increment.ts'

async function main() {
  const client = createClient('https://api.devnet.solana.com')
  const helper = createTransactionHelper(client.runtime, () => 'confirmed')
  const raw = JSON.parse(readFileSync(path.join(homedir(), '.config/solana/id.json'), 'utf8'))
  const signer = await createKeyPairSignerFromBytes(Uint8Array.from(raw))
  const keyPair = await createKeyPairFromBytes(Uint8Array.from(raw))
  const publicKey = new Uint8Array(
    await crypto.subtle.exportKey('raw', keyPair.publicKey as CryptoKey),
  )

  const session = {
    account: { address: signer.address, publicKey, label: 'test' },
    connector: { id: 'test', name: 'test' },
    disconnect: async () => {},
    signTransaction: async (tx: Transaction) => signTransaction([keyPair], tx),
  }

  const { signer: walletSigner } = createWalletTransactionSigner(session as never)
  const ix = await getIncrementInstructionAsync({ signer: walletSigner, name: 'demo' })
  try {
    const signature = await helper.prepareAndSend({
      instructions: [ix],
      feePayer: walletSigner,
      commitment: 'confirmed',
    })
    console.log('SUCCESS:', signature)
  } catch (e) {
    console.log('FAILED:', (e as Error).message)
    const ctx = (e as { context?: Record<string, unknown> }).context
    if (ctx) {
      console.log('code:', ctx.__code)
      console.log('context keys:', Object.keys(ctx).join(', '))
      const plan = ctx.transactionPlanResult as { error?: { message?: string } } | undefined
      console.log('plan leaf error:', plan?.error?.message)
    }
  }
}
void main()
