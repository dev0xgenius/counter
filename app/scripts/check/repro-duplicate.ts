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
  const publicKey = new Uint8Array(await crypto.subtle.exportKey('raw', keyPair.publicKey as CryptoKey))
  const session = {
    account: { address: signer.address, publicKey, label: 'test' },
    connector: { id: 'test', name: 'test' },
    disconnect: async () => {},
    signTransaction: async (tx: Transaction) => signTransaction([keyPair], tx),
  }

  // Case 1: app's exact bug — instruction signed by one wallet-signer instance,
  // fee payer derived from authority:session (a SECOND wallet-signer instance).
  {
    const walletSigner = createWalletTransactionSigner(session as never).signer
    const ix = await getIncrementInstructionAsync({ signer: walletSigner, name: 'demo' })
    try {
      await helper.prepareAndSend({
        instructions: [ix],
        authority: session as never,
        commitment: 'confirmed',
      })
      console.log('CASE 1 (bug): SUCCESS — unexpected')
    } catch (e) {
      const cause = (e as { cause?: Error }).cause
      console.log('CASE 1 (bug): FAILED —', cause?.message ?? (e as Error).message)
    }
  }

  // Case 2: proposed fix — instruction signer account given as plain address,
  // signing entirely via authority:session.
  {
    const ix = await getIncrementInstructionAsync({ signer: signer.address as never, name: 'demo' })
    try {
      const sig = await helper.prepareAndSend({
        instructions: [ix],
        authority: session as never,
        commitment: 'confirmed',
      })
      console.log('CASE 2 (fix): SUCCESS —', sig)
    } catch (e) {
      const cause = (e as { cause?: Error }).cause
      console.log('CASE 2 (fix): FAILED —', cause?.message ?? (e as Error).message)
    }
  }
}
void main()
