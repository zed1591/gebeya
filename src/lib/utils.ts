import { formatMoney } from './currency'

// Prices are stored in ETB; this converts + formats for the active currency.
export function formatPrice(price: number, currency?: string) {
  return formatMoney(price, currency)
}

export function formatDate(date: string, options?: Intl.DateTimeFormatOptions) {
  return new Date(date).toLocaleDateString('en-ET', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    ...options
  })
}

export function debounce<T extends (...args: Parameters<T>) => void>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => fn(...args), delay)
  }
}

export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export function getYoutubeEmbedUrl(url: string): string | null {
  if (!url || typeof url !== 'string') return null
  const match = url.trim().match(/(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i)
  return match ? `https://www.youtube.com/embed/${match[1]}` : null
}

export function classNames(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ')
}

/**
 * Strip all HTML from user-generated text. Use this when rendering content
 * that may contain markup (reviews, comments) to prevent stored XSS.
 * DOMPurify is the source of truth; we expose a single helper so the
 * sanitization strategy lives in one place.
 */
export function sanitizeText(input: string): string {
  if (typeof window !== 'undefined' && typeof (window as any).DOMPurify !== 'undefined') {
    return (window as any).DOMPurify.sanitize(input, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] })
  }
  // Server/fallback: crude tag stripper.
  return input.replace(/<[^>]*>?/gm, '')
}
