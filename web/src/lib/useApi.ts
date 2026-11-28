import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api'

/**
 * Loads a GET endpoint and reloads when the path changes.
 * Keeps the previous data while reloading so tables don't flash empty.
 */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(path !== null)
  const latest = useRef(0)

  const reload = useCallback(async () => {
    if (path === null) return
    const call = ++latest.current
    setLoading(true)
    setError(null)
    try {
      const res = await api.get<T>(path)
      if (call === latest.current) setData(res)
    } catch (err) {
      if (call === latest.current) setError(err instanceof Error ? err.message : 'Could not load this page.')
    } finally {
      if (call === latest.current) setLoading(false)
    }
  }, [path])

  useEffect(() => {
    void reload()
  }, [reload])

  return { data, error, loading, reload }
}
