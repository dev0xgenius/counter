import { createClient } from '@solana/client'
import { getBase64Encoder } from '@solana/kit'
import { getCounterAccountDecoder } from '../../clients/counter/src/generated/accounts/counterAccount.ts'

async function main() {
  const client = createClient('https://api.devnet.solana.com')
  const rpc = client.runtime.rpc
  const resp = await rpc
    .getProgramAccounts('9aKU8N2yLf2CiaooSCwuJvJnaJYRheGAPSKGTtZABAMZ', { encoding: 'base64' })
    .send()
  for (const { pubkey, account } of resp) {
    const decoded = getCounterAccountDecoder().decode(getBase64Encoder().encode(account.data[0]))
    console.log(
      'pubkey:', pubkey,
      '| name:', decoded.counterName,
      '| end:', decoded.counterEnd.toString(),
      '| current:', decoded.counterCurrentIndex.toString(),
    )
  }
}
void main()
