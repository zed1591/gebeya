import { useEffect, useState } from 'react'

// Kept in the bundle so a failed third-party image never results in a blank card.
const FALLBACK_IMAGE = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"%3E%3Crect width="600" height="600" fill="%23f1f5f9"/%3E%3Cpath d="M160 410l100-110 70 70 55-60 95 100H160z" fill="%2394a3b8"/%3E%3Ccircle cx="235" cy="220" r="42" fill="%2394a3b8"/%3E%3Ctext x="300" y="505" text-anchor="middle" fill="%23475569" font-family="sans-serif" font-size="28"%3EImage unavailable%3C/text%3E%3C/svg%3E'

interface ImageWithFallbackProps {
  src?: string | null
  alt: string
  className?: string
  style?: React.CSSProperties
  /** Request a downscaled variant for storage-hosted images (performance). */
  width?: number
}

function optimizeSrc(src: string, width?: number): string {
  if (!width) return src
  const base = src.split('?')[0]
  // Only transform images we host on Supabase storage.
  if (base.includes('/storage/v1/object/public/')) {
    return `${base}?width=${width}&quality=80`
  }
  return src
}

function safeImageSource(src?: string | null, width?: number): string {
  if (!src) return FALLBACK_IMAGE
  try {
    const url = new URL(src, window.location.origin)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return FALLBACK_IMAGE
    return optimizeSrc(url.toString(), width)
  } catch {
    return FALLBACK_IMAGE
  }
}

export default function ImageWithFallback({ src, alt, className, style, width }: ImageWithFallbackProps) {
  const [error, setError] = useState(false)
  useEffect(() => setError(false), [src])

  const resolvedSrc = error ? FALLBACK_IMAGE : safeImageSource(src, width)

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      style={style}
      loading="lazy"
      decoding="async"
      onError={() => setError(true)}
    />
  )
}
