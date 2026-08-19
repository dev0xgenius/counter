import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { createClient, createTransactionHelper } from '@solana/client'
import { createKeyPairSignerFromBytes } from '@solana/kit'
import { getIncrementInstructionAsync } from '../../clients/counter/src/generated/instructions/increment.ts'

async function main() {
  const client = createClient('https://api.devnet.solana.com')
  const helper = createTransactionHelper(client.runtime, () => 'confirmed')
  const raw = JSON.parse(readFileSync(path.join(homedir(), '.config/solana/id.json'), 'utf8'))
  const signer = await createKeyPairSignerFromBytes(Uint8Array.from(raw))
  const ix = await getIncrementInstructionAsync({ signer, name: 'demo' })
  try {
    const signature = await helper.prepareAndSend({
      instructions: [ix],
      feePayer: signer,
      commitment: 'confirmed',
    })
    console.log('SUCCESS:', signature)
  } catch (e) {
    console.log('FAILED:', (e as Error).message)
    const ctx = (e as { context?: Record<string, unknown> }).context
    if (ctx) {
      console.log('code:', ctx.__code)
      console.log('context keys:', Object.keys(ctx).join(', '))
    }
  }
}
void main()
