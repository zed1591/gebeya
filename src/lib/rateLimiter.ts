// Rate Limiter for Client-side Auth attempts
// Configured with relaxed limits so users and developers aren't locked out.

const MAX_ATTEMPTS = 20 // Relaxed from 5 to 20
const WINDOW_MS = 60 * 1000 // 1 minute window (down from 15 minutes)
const LOCK_DURATION_MS = 30 * 1000 // 30 seconds cooldown when max exceeded

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  retryAfterMs: number
}

function storageKey(identifier: string, type: string): string {
  return `gbx_rate_${type}_${identifier.toLowerCase().trim()}`
}

interface StoredRecord {
  attempts: number[]
  lockedUntil?: number
}

function readRecord(key: string): StoredRecord {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return { attempts: [] }
    return JSON.parse(raw) as StoredRecord
  } catch {
    return { attempts: [] }
  }
}

function writeRecord(key: string, record: StoredRecord): void {
  try {
    localStorage.setItem(key, JSON.stringify(record))
  } catch {
    // localStorage unavailable (e.g. private mode); fall back gracefully
  }
}

/**
 * Client-side rate limit check.
 */
export function checkClientRateLimit(
  identifier: string,
  type: string,
  max = MAX_ATTEMPTS,
  windowMs = WINDOW_MS
): RateLimitResult {
  const key = storageKey(identifier, type)
  const now = Date.now()
  const record = readRecord(key)

  // If there's an active lockout, check if it has expired
  if (record.lockedUntil) {
    if (now < record.lockedUntil) {
      return { allowed: false, remaining: 0, retryAfterMs: record.lockedUntil - now }
    } else {
      // Cooldown expired; reset lock
      delete record.lockedUntil
      record.attempts = []
      writeRecord(key, record)
    }
  }

  // Filter out attempts outside the active window
  const recent = record.attempts.filter(t => now - t < windowMs)

  if (recent.length >= max) {
    const lockMs = LOCK_DURATION_MS
    writeRecord(key, { attempts: recent, lockedUntil: now + lockMs })
    return { allowed: false, remaining: 0, retryAfterMs: lockMs }
  }

  return { allowed: true, remaining: max - recent.length, retryAfterMs: 0 }
}

export function recordClientAttempt(identifier: string, type: string, success: boolean): void {
  const key = storageKey(identifier, type)
  const record = readRecord(key)
  const now = Date.now()

  if (success) {
    // Successful auth clears the attempts and locks immediately.
    try {
      localStorage.removeItem(key)
    } catch {
      // ignore
    }
    return
  }

  const attempts = [...record.attempts.filter(t => now - t < WINDOW_MS), now]
  writeRecord(key, { attempts })
}

/**
 * Reset rate limit lock for a user or clear all rate limits completely.
 */
export function resetRateLimit(identifier?: string, type?: string): void {
  try {
    if (identifier && type) {
      localStorage.removeItem(storageKey(identifier, type))
    } else {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i)
        if (key && key.startsWith('gbx_rate_')) {
          localStorage.removeItem(key)
        }
      }
    }
  } catch {
    // ignore
  }
}

/**
 * Local UX protection helper.
 */
export async function checkRateLimit(
  identifier: string,
  type: string,
  max = MAX_ATTEMPTS
): Promise<RateLimitResult> {
  return checkClientRateLimit(identifier, type, max)
}
