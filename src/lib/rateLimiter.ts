const MAX_ATTEMPTS = 5
const WINDOW_MS = 15 * 60 * 1000

interface RateLimitResult {
  allowed: boolean
  remaining: number
  retryAfterMs: number
}

function storageKey(identifier: string, type: string): string {
  return `gbx_rate_${type}_${identifier}`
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
    // localStorage unavailable (private mode); fall back to in-memory behaviour
  }
}

/** Client-side rate limit check (primary defence is server-side via RPC). */
export function checkClientRateLimit(
  identifier: string,
  type: string,
  max = MAX_ATTEMPTS,
  windowMs = WINDOW_MS
): RateLimitResult {
  const key = storageKey(identifier, type)
  const now = Date.now()
  const record = readRecord(key)

  const recent = record.attempts.filter(t => now - t < windowMs)

  if (record.lockedUntil && now < record.lockedUntil) {
    return { allowed: false, remaining: 0, retryAfterMs: record.lockedUntil - now }
  }

  if (recent.length >= max) {
    const lockMs = Math.max(windowMs - (now - recent[0]), 5 * 60 * 1000)
    writeRecord(key, { attempts: recent, lockedUntil: now + lockMs })
    return { allowed: false, remaining: 0, retryAfterMs: lockMs }
  }

  return { allowed: true, remaining: max - recent.length, retryAfterMs: 0 }
}

export function recordClientAttempt(identifier: string, type: string, success: boolean): void {
  const key = storageKey(identifier, type)
  const record = readRecord(key)
  const now = Date.now()
  const attempts = [...record.attempts.filter(t => now - t < WINDOW_MS), now]

  if (success) {
    // Successful auth clears the window.
    localStorage.removeItem(key)
    return
  }
  writeRecord(key, { attempts })
}

/**
 * Local UX protection only. Supabase Auth's project-level limits are the
 * enforcement point for unauthenticated sign-in and password-reset requests.
 */
export async function checkRateLimit(identifier: string, type: string, max = MAX_ATTEMPTS): Promise<RateLimitResult> {
  return checkClientRateLimit(identifier, type, max)
}
