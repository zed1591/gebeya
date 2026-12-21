import { useEffect, useState } from 'react'
import {
  BRANDED_SVG_FALLBACK,
  getFallbackForHint,
  resolveMarketplaceImageUrl,
} from '../lib/imageFallbacks'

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

function safeImageSource(src?: string | null, alt = '', width?: number): string {
  const resolved = resolveMarketplaceImageUrl(src, alt)
  if (resolved.startsWith('/images/')) {
    return resolved
  }
  try {
    const url = new URL(resolved, window.location.origin)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return getFallbackForHint(alt)
    return optimizeSrc(url.toString(), width)
  } catch {
    return getFallbackForHint(alt)
  }
}

export default function ImageWithFallback({ src, alt, className, style, width }: ImageWithFallbackProps) {
  const [errorLevel, setErrorLevel] = useState(0) // 0: initial src, 1: category photo, 2: SVG badge

  useEffect(() => {
    setErrorLevel(0)
  }, [src])

  const initialSrc = safeImageSource(src, alt, width)
  const categoryFallback = getFallbackForHint(alt)

  let resolvedSrc: string
  if (errorLevel === 0) {
    resolvedSrc = initialSrc
  } else if (errorLevel === 1) {
    resolvedSrc = categoryFallback !== initialSrc ? categoryFallback : BRANDED_SVG_FALLBACK
  } else {
    resolvedSrc = BRANDED_SVG_FALLBACK
  }

  const handleError = () => {
    setErrorLevel(prev => (prev < 2 ? prev + 1 : 2))
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      style={style}
      loading="lazy"
      decoding="async"
      onError={handleError}
    />
  )
}
