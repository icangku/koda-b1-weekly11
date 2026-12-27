import type { Role } from '../types'

/**
 * What the app remembers about the sign-in. The token itself is in an HttpOnly
 * cookie, which scripts can't read.
 */
export interface Session {
  userId: number
  /** Time in milliseconds. */
  expiresAt: number
  /** The workspace in use, for accounts with more than one role. */
  role?: Role
}

const KEY = 'kodadesk-session'

function restore(): Session | null {
  try {
    const saved: Session | null = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return saved?.userId && saved.expiresAt > Date.now() ? saved : null
  } catch {
    return null
  }
}

let current = restore()
let onExpired = () => {}

export const getSession = () => current

/** Shared by all tabs, like the cookie. */
export function saveSession(session: Session | null) {
  current = session
  if (session) localStorage.setItem(KEY, JSON.stringify(session))
  else localStorage.removeItem(KEY)
}

/** Runs when another tab signs in or out, or switches the workspace. */
export function watchSession(onChange: (session: Session | null) => void) {
  function handleStorage({ key }: StorageEvent) {
    if (key !== KEY && key !== null) return
    current = restore()
    onChange(current)
  }
  window.addEventListener('storage', handleStorage)
  return () => window.removeEventListener('storage', handleStorage)
}

/** Called by the API client when the backend refuses the token. */
export function reportExpired({ userId, expiresAt }: Session) {
  // A late answer to an older token must not end a new session.
  if (current?.userId === userId && current.expiresAt === expiresAt) onExpired()
}

export function setExpiredHandler(handler: () => void) {
  onExpired = handler
}
