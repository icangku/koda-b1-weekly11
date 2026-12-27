import { useEffect, useState } from 'react'

/** Follows a value once it stops changing, e.g. while someone is typing. */
export function useDebounced(value: string, delay = 300) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return settled.trim()
}
