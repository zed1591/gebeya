/**
 * Error tracking.
 *
 * When VITE_ERROR_REPORT_URL is set, errors are POSTed there (e.g. a Sentry
 * tunnel, or your own error endpoint). Otherwise errors are logged to the
 * console. Optionally install Sentry by setting VITE_SENTRY_DSN.
 */

const REPORT_URL = import.meta.env.VITE_ERROR_REPORT_URL?.trim()
const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN?.trim()

let sentryInstalled = false

async function installSentry(): Promise<void> {
  if (!SENTRY_DSN || sentryInstalled) return
  try {
    const Sentry = await import('@sentry/browser')
    Sentry.init({ dsn: SENTRY_DSN, integrations: [], tracesSampleRate: 0.2 })
    sentryInstalled = true
  } catch {
    // @sentry/browser is optional; degrade gracefully if not installed.
  }
}

export async function reportError(error: unknown, context?: Record<string, unknown>): Promise<void> {
  const normalized = error instanceof Error ? error : new Error(String(error))

  if (SENTRY_DSN) {
    await installSentry()
    try {
      const Sentry = await import('@sentry/browser')
      Sentry.captureException(normalized, { extra: context })
      return
    } catch {
      // fall through to console/reporting below
    }
  }

  console.error('[error-tracker]', normalized, context ?? {})

  if (REPORT_URL) {
    try {
      await fetch(REPORT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: normalized.message,
          stack: normalized.stack,
          context,
          url: typeof window !== 'undefined' ? window.location.href : undefined,
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
        }),
      })
    } catch {
      // Never throw from the tracker.
    }
  }
}

/** Wire up global error handlers (call once from main.tsx). */
export function initErrorTracking(): void {
  if (typeof window === 'undefined') return
  window.addEventListener('error', (event) => {
    void reportError(event.error ?? new Error(event.message), { source: 'window.onerror' })
  })
  window.addEventListener('unhandledrejection', (event) => {
    void reportError(event.reason ?? new Error('Unhandled promise rejection'), { source: 'unhandledrejection' })
  })
}
