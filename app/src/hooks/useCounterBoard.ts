import { useCallback, useEffect, useState } from 'react'
import { useSolanaClient } from '@solana/react-hooks'
import { describeError } from '../lib/errors'
import { fetchBoard, type BoardCounter } from '../lib/counter'

export type BoardState = {
  counters: BoardCounter[]
  loading: boolean
  error: string | null
}

export function useCounterBoard(): {
  state: BoardState
  refresh: () => void
} {
  const client = useSolanaClient()
  const [counters, setCounters] = useState<BoardCounter[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    fetchBoard(client.runtime.rpc)
      .then((result) => {
        if (!active) return
        setCounters(result)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (!active) return
        setError(describeError(err))
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [client, revision])

  const refresh = useCallback(() => setRevision((r) => r + 1), [])

  return { state: { counters, loading, error }, refresh }
}
