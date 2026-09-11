// Lightweight client-side burst protection. Authorization and integrity checks
// must always happen on the server; a browser-held signing key is not secret.

const THROTTLE_STATE: Record<string, number> = {}

/**
 * Returns true if the action identified by `key` is allowed to run now.
 * Enforces a minimum `intervalMs` between calls; suppresses bursts/abuse.
 */
export function throttle(key: string, intervalMs = 400): boolean {
  const now = Date.now()
  const last = THROTTLE_STATE[key] ?? 0
  if (now - last < intervalMs) return false
  THROTTLE_STATE[key] = now
  return true
}
