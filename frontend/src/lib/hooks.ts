import { useSyncExternalStore } from 'react'

const compact = window.matchMedia('(width < 64rem)')

function subscribeCompact(onChange: () => void) {
  compact.addEventListener('change', onChange)
  return () => compact.removeEventListener('change', onChange)
}

/** True when the sidebar no longer fits and the mobile layout applies. */
export function useIsMobile() {
  return useSyncExternalStore(subscribeCompact, () => compact.matches)
}
