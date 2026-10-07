import { describe, it, expect, beforeEach } from 'vitest'
import { checkClientRateLimit, recordClientAttempt, resetRateLimit } from './rateLimiter'

describe('rateLimiter', () => {
  const store: Record<string, string> = {}
  
  beforeEach(() => {
    for (const k in store) delete store[k]
    // @ts-ignore
    globalThis.localStorage = {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => { store[k] = String(v) },
      removeItem: (k: string) => { delete store[k] },
      clear: () => { for (const k in store) delete store[k] },
      length: Object.keys(store).length,
      key: (i: number) => Object.keys(store)[i] ?? null
    }
  })

  it('allows initial requests under the limit', () => {
    const res = checkClientRateLimit('user@example.com', 'login', 5)
    expect(res.allowed).toBe(true)
    expect(res.remaining).toBe(5)
  })

  it('decrements remaining attempts after failed attempts', () => {
    recordClientAttempt('user@example.com', 'login', false)
    const res = checkClientRateLimit('user@example.com', 'login', 5)
    expect(res.allowed).toBe(true)
    expect(res.remaining).toBe(4)
  })

  it('locks out after exceeding maximum attempts', () => {
    for (let i = 0; i < 5; i++) {
      recordClientAttempt('test@example.com', 'login', false)
    }
    const res = checkClientRateLimit('test@example.com', 'login', 5)
    expect(res.allowed).toBe(false)
    expect(res.remaining).toBe(0)
    expect(res.retryAfterMs).toBeGreaterThan(0)
  })

  it('resets rate limit correctly on successful login', () => {
    recordClientAttempt('test@example.com', 'login', false)
    resetRateLimit('test@example.com', 'login')
    const res = checkClientRateLimit('test@example.com', 'login', 5)
    expect(res.allowed).toBe(true)
    expect(res.remaining).toBe(5)
  })
})
