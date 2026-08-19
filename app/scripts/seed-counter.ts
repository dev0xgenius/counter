import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import {
  appendTransactionMessageInstruction,
  createKeyPairSignerFromBytes,
  createSolanaRpc,
  createTransactionMessage,
  getBase64EncodedWireTransaction,
  getSignatureFromTransaction,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
} from '@solana/kit'
import { getInitCounterInstructionAsync } from '../clients/counter/src/generated/instructions/initCounter.js'
import { getIncrementInstructionAsync } from '../clients/counter/src/generated/instructions/increment.js'

const ENDPOINT = process.env.RPC_URL ?? 'https://api.devnet.solana.com'
const KEYPAIR_PATH =
  process.env.KEYPAIR_PATH ?? path.join(homedir(), '.config/solana/id.json')

const name = process.argv[2] ?? 'demo'
const description = process.argv[3] ?? 'Seeded by the counter board seed script.'
const end = BigInt(process.argv[4] ?? '50')

const rpc = createSolanaRpc(ENDPOINT)

const keypairBytes = JSON.parse(readFileSync(KEYPAIR_PATH, 'utf8'))
const signer = await createKeyPairSignerFromBytes(Uint8Array.from(keypairBytes))

const { value: blockhash } = await rpc.getLatestBlockhash().send()

const mode = process.argv[5] ?? 'init'

const withPayer = setTransactionMessageFeePayerSigner(signer, createTransactionMessage({ version: 0 }))
const withLifetime = setTransactionMessageLifetimeUsingBlockhash(blockhash, withPayer)

const finalTx =
  mode === 'increment'
    ? appendTransactionMessageInstruction(
        await getIncrementInstructionAsync({ signer, name }),
        withLifetime,
      )
    : appendTransactionMessageInstruction(
        await getInitCounterInstructionAsync({ signer, name, description, end }),
        withLifetime,
      )

const signed = await signTransactionMessageWithSigners(finalTx)
const signature = getSignatureFromTransaction(signed)
const wire = await getBase64EncodedWireTransaction(signed)

await rpc
  .sendTransaction(wire, { encoding: 'base64', preflightCommitment: 'confirmed' })
  .send()

for (let i = 0; i < 45; i++) {
  const { value: statuses } = await rpc.getSignatureStatuses([signature]).send()
  const status = statuses[0]
  if (status && (status.confirmationStatus === 'confirmed' || status.confirmationStatus === 'finalized')) {
    console.log('confirmed:', signature)
    process.exit(0)
  }
  await new Promise((resolve) => setTimeout(resolve, 1000))
}
console.error('timed out waiting for confirmation:', signature)
process.exit(1)