import { useCallback } from 'react'
import type { TransactionSigner } from '@solana/kit'
import { useSendTransaction, useWalletSession } from '@solana/react-hooks'
import { getIncrementInstructionAsync } from '@counter/instructions/increment'
import { getInitCounterInstructionAsync } from '@counter/instructions/initCounter'
import { describeTxError, isBlockhashError } from '../lib/errors'

export type InitCounterInput = {
  name: string
  description: string
  end: bigint
}

export function useCounterMutations() {
  const send = useSendTransaction()
  const session = useWalletSession()

  const requireAddress = useCallback((): string => {
    if (!session) {
      throw new Error('Connect a wallet to send transactions.')
    }
    return session.account.address
  }, [session])

  const sendWithRetry = useCallback(
    async (request: Parameters<typeof send.send>[0]) => {
      try {
        return await send.send(request)
      } catch (error) {
        if (!isBlockhashError(error)) throw error
        return send.send(request)
      }
    },
    [send],
  )

  const initCounter = useCallback(
    async (input: InitCounterInput) => {
      const address = requireAddress()
      // The signer account is keyed by address; the session (via
      // `useSendTransaction`'s authority) provides the actual signature.
      // The cast bridges the kit version brand mismatch.
      const instruction = await getInitCounterInstructionAsync({
        signer: address as unknown as TransactionSigner<string>,
        name: input.name,
        description: input.description,
        end: input.end,
      })
      return sendWithRetry({ instructions: [instruction] })
    },
    [requireAddress, sendWithRetry],
  )

  const increment = useCallback(
    async (name: string) => {
      const address = requireAddress()
      const instruction = await getIncrementInstructionAsync({
        // Signer account keyed by address; session provides the signature.
        signer: address as unknown as TransactionSigner<string>,
        name,
      })
      return sendWithRetry({ instructions: [instruction] })
    },
    [requireAddress, sendWithRetry],
  )

  return {
    initCounter,
    increment,
    isSending: send.isSending,
    status: send.status,
    signature: send.signature,
    error: send.error ? describeTxError(send.error) : null,
    reset: send.reset,
  }
}
