import { useEffect, useState } from 'react'

// Category and product-specific high quality working image fallbacks
const FALLBACK_MAP: { keywords: string[]; url: string }[] = [
  {
    keywords: ['coffee', 'jebena', 'yirgacheffe', 'sidamo', 'jimma', 'limmu', 'harrar', 'roast', 'bean', 'espresso'],
    url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600'
  },
  {
    keywords: ['berbere', 'spice', 'mitmita', 'cardamom', 'korerima', 'shiro', 'pepper', 'curry', 'teff', 'flour'],
    url: 'https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=600'
  },
  {
    keywords: ['honey', 'kibbeh', 'butter', 'oil'],
    url: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=600'
  },
  {
    keywords: ['dress', 'kemis', 'netela', 'kuta', 'shawl', 'cloth', 'scarf', 'textile', 'cotton', 'habesha', 'wedding'],
    url: 'https://images.unsplash.com/photo-1607083206869-4c7672e72a8a?w=600'
  },
  {
    keywords: ['basket', 'mesob', 'cross', 'pendant', 'clay', 'pot', 'wood', 'craft', 'art', 'statue', 'bowl', 'handicraft'],
    url: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=600'
  },
  {
    keywords: ['leather', 'bag', 'wallet', 'shoe', 'belt', 'jacket'],
    url: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600'
  },
  {
    keywords: ['jewelry', 'bracelet', 'necklace', 'earring', 'ring', 'silver', 'gold', 'cuff'],
    url: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600'
  }
]

// Default Ethiopian market fallback
const DEFAULT_FALLBACK_URL = 'https://images.unsplash.com/photo-1511920170033-f8396924c348?w=600'

// Branded SVG in case network is completely offline
const BRANDED_SVG_FALLBACK = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"%3E%3Cdefs%3E%3ClinearGradient id="g" x1="0%25" y1="0%25" x2="100%25" y2="100%25"%3E%3Cstop offset="0%25" stop-color="%23d97706"/%3E%3Cstop offset="100%25" stop-color="%23ea580c"/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width="600" height="600" fill="%23fffbeb"/%3E%3Ccircle cx="300" cy="270" r="70" fill="url(%23g)" opacity="0.15"/%3E%3Cpath d="M260 250h80v70c0 10-8 18-18 18h-44c-10 0-18-8-18-18v-70z" fill="none" stroke="%23d97706" stroke-width="8" stroke-linecap="round"/%3E%3Cpath d="M280 250v-20c0-11 9-20 20-20s20 9 20 20v20" fill="none" stroke="%23d97706" stroke-width="8" stroke-linecap="round"/%3E%3Ctext x="300" y="390" text-anchor="middle" fill="%23d97706" font-family="system-ui, sans-serif" font-weight="700" font-size="24"%3EMudayHub Marketplace%3C/text%3E%3C/svg%3E'

interface ImageWithFallbackProps {
  src?: string | null
  alt: string
  className?: string
  style?: React.CSSProperties
  /** Request a downscaled variant for storage-hosted images (performance). */
  width?: number
}

function getFallbackForAlt(altText: string): string {
  const lower = (altText || '').toLowerCase()
  for (const entry of FALLBACK_MAP) {
    if (entry.keywords.some(k => lower.includes(k))) {
      return entry.url
    }
  }
  return DEFAULT_FALLBACK_URL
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
  if (!src) return getFallbackForAlt(alt)
  try {
    const url = new URL(src, window.location.origin)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return getFallbackForAlt(alt)
    return optimizeSrc(url.toString(), width)
  } catch {
    return getFallbackForAlt(alt)
  }
}

export default function ImageWithFallback({ src, alt, className, style, width }: ImageWithFallbackProps) {
  const [errorLevel, setErrorLevel] = useState(0) // 0: initial src, 1: category photo, 2: SVG badge

  useEffect(() => {
    setErrorLevel(0)
  }, [src])

  const initialSrc = safeImageSource(src, alt, width)
  const categoryFallback = getFallbackForAlt(alt)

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
