import {
  SOLANA_ERROR__FAILED_TO_SEND_TRANSACTION,
  SOLANA_ERROR__FAILED_TO_SEND_TRANSACTIONS,
  SOLANA_ERROR__INSTRUCTION_PLANS__FAILED_TO_EXECUTE_TRANSACTION_PLAN,
  SOLANA_ERROR__JSON_RPC__SERVER_ERROR_SEND_TRANSACTION_PREFLIGHT_FAILURE,
  SOLANA_ERROR__TRANSACTION_ERROR__BLOCKHASH_NOT_FOUND,
  getFirstFailedSingleTransactionPlanResult,
  isSolanaError,
} from '@solana/kit'

export function describeError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return String(error)
}

/**
 * Detect expired-blockhash failures by walking the nested error graph
 * (causes, SolanaError contexts, plan results) for the code or message.
 */
export function isBlockhashError(error: unknown): boolean {
  const seen = new Set<object>()
  const stack: unknown[] = [error]
  while (stack.length > 0) {
    const current = stack.pop()
    if (!current || typeof current !== 'object' || seen.has(current)) continue
    seen.add(current)
    if (/blockhash/i.test(describeError(current))) return true
    if (
      isSolanaError(current) &&
      current.context.__code === SOLANA_ERROR__TRANSACTION_ERROR__BLOCKHASH_NOT_FOUND
    ) {
      return true
    }
    const asError = current as { cause?: unknown; context?: Record<string, unknown> }
    if (asError.cause !== undefined) stack.push(asError.cause)
    if (asError.context) {
      for (const value of Object.values(asError.context)) {
        if (value && typeof value === 'object') stack.push(value)
      }
    }
  }
  return false
}

const NOISE_LOG = /Program log: (Instruction:|Invoking|Success$|consumed \d+ of)/

function summarizeLogs(logs: readonly string[] | undefined): string | null {
  if (!logs) return null
  const lines = logs
    .map((line) =>
      line
        .replace(/Program log:\s*/, '')
        .replace(/Program [1-9A-HJ-NP-Za-km-z]{32,44}\b/, 'Program')
        .replace(/[1-9A-HJ-NP-Za-km-z]{32,44}/g, '…'),
    )
    .filter(
      (line) =>
        !NOISE_LOG.test(line) &&
        /error|fail|already in use|already initialized|insufficient/i.test(line) &&
        !/consumed \d+ of/.test(line),
    )
  if (lines.length === 0) return null
  const specific = lines.filter((line) => !/failed: custom program error/i.test(line))
  return (specific.length > 0 ? specific : lines).slice(-2).join(' · ')
}

function describePreflight(error: unknown, logs: readonly string[] | undefined): string {
  const summary = summarizeLogs(logs)
  if (summary) return friendlyMessage(summary)
  return friendlyMessage(describeError(error))
}

export function describeTxError(error: unknown): string {
  if (!isSolanaError(error)) return friendlyMessage(describeError(error))

  const code = error.context.__code

  if (code === SOLANA_ERROR__INSTRUCTION_PLANS__FAILED_TO_EXECUTE_TRANSACTION_PLAN) {
    const planResult = error.context.transactionPlanResult as unknown
    let failed: { error?: Error } | null = null
    try {
      failed = getFirstFailedSingleTransactionPlanResult(planResult as never)
    } catch {
      failed = null
    }
    if (failed?.error) return describeTxError(failed.error)
    if (error.context.abortReason != null) return describeTxError(error.context.abortReason)
    return friendlyMessage(describeError(error))
  }

  if (code === SOLANA_ERROR__FAILED_TO_SEND_TRANSACTIONS) {
    const context = error.context as {
      causeMessages?: string
      failedTransactions?: ReadonlyArray<{
        error?: Error
        logs?: readonly string[]
        preflightData?: { logs?: readonly string[] }
      }>
    }
    const first = context.failedTransactions?.[0]
    const logs = first?.preflightData?.logs ?? first?.logs
    if (first?.error) {
      const described = describeTxError(first.error)
      const summary = summarizeLogs(logs)
      if (summary && !described.includes(summary)) return `${described} (${summary})`
      return described
    }
    if (logs) return describePreflight(context.causeMessages ?? 'Transaction failed to send.', logs)
    return friendlyMessage(context.causeMessages ?? 'Transaction failed to send.')
  }

  if (code === SOLANA_ERROR__FAILED_TO_SEND_TRANSACTION) {
    const context = error.context as { logs?: readonly string[]; preflightData?: { logs?: readonly string[] } }
    return describePreflight(error, context.preflightData?.logs ?? context.logs)
  }

  if (code === SOLANA_ERROR__JSON_RPC__SERVER_ERROR_SEND_TRANSACTION_PREFLIGHT_FAILURE) {
    return describePreflight(error, error.context.logs as readonly string[] | undefined)
  }

  return friendlyMessage(describeError(error))
}

function friendlyMessage(message: string): string {
  // 0x1770 is ErrorCode::Unauthorized (6000) from the counter program.
  if (/unauthorized|authority may increment|0x1770/i.test(message)) {
    return 'Only the counter owner can increment this counter.'
  }
  if (/reject/i.test(message)) {
    return 'Transaction was rejected in your wallet.'
  }
  if (/insufficient/i.test(message)) {
    return 'Insufficient SOL in the connected wallet to pay for this transaction.'
  }
  if (/blockhash/i.test(message)) {
    return 'The transaction expired before it could be sent. Please try again.'
  }
  if (/already in use|already initialized|already exists/i.test(message)) {
    return 'A counter with this name already exists on chain.'
  }
  if (/cancelled|canceled/i.test(message)) {
    return 'The transaction was cancelled.'
  }
  return message
}