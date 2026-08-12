import { useState } from 'react'

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1511537190424-039f31c5334d?w=600&h=600&fit=crop'

interface ImageWithFallbackProps {
  src?: string
  alt: string
  className?: string
  style?: React.CSSProperties
}

export default function ImageWithFallback({ src, alt, className, style }: ImageWithFallbackProps) {
  const [error, setError] = useState(false)

  if (!src || error) {
    return (
      <img
        src={FALLBACK_IMAGE}
        alt={alt}
        className={className}
        style={style}
        onError={() => setError(true)}
      />
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={style}
      onError={() => setError(true)}
    />
  )
}
