import { useRef, useState } from 'react'
import { errorMessage } from '../api/client'

/**
 * Runs a request for a button or form. While one is running, further calls are
 * ignored, so a double click can't submit twice.
 */
export function useAction() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const running = useRef(false)

  async function run(action: () => unknown, onError?: (error: unknown) => void) {
    if (running.current) return
    running.current = true
    setPending(true)
    setError('')
    try {
      await action()
    } catch (cause) {
      if (onError) onError(cause)
      else setError(errorMessage(cause))
    } finally {
      running.current = false
      setPending(false)
    }
  }

  return { run, pending, error, setError }
}
