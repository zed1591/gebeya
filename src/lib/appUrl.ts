export const DEFAULT_SITE_ORIGIN = 'https://mudayhub-marketplace.onrender.com'

/** Resolve the active public origin from VITE_APP_URL or window.location.origin. */
export function getSiteOrigin(): string {
  const configured = import.meta.env.VITE_APP_URL?.trim().replace(/\/+$/, '')
  if (configured) return configured
  if (typeof window !== 'undefined' && window.location?.origin) return window.location.origin
  return DEFAULT_SITE_ORIGIN
}

/** Build an auth return URL from the configured public site origin. */
export function getAppAuthRedirect(path: string): string {
  const configuredOrigin = import.meta.env.VITE_APP_URL?.trim()
  const base = configuredOrigin ? new URL(configuredOrigin) : new URL(window.location.origin)

  if (base.hostname.toLowerCase() === 'greeting-project-g9mk.bolt.host') {
    throw new Error('Password reset is still configured for the retired Bolt site. Set VITE_APP_URL to the current Gebeya deployment.')
  }

  if (base.username || base.password || (base.protocol !== 'https:' && base.hostname !== 'localhost' && base.hostname !== '127.0.0.1')) {
    throw new Error('The configured app URL must be an HTTPS origin.')
  }

  return new URL(path, base.origin).toString()
}
