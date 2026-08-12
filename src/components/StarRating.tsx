import { Star } from 'lucide-react'

interface StarRatingProps {
  rating: number
  count?: number
  size?: number
  showCount?: boolean
  className?: string
}

const starFill = 'var(--brand-accent)'
const starEmpty = 'var(--gray-300)'
const countColor = 'var(--text-muted)'

export default function StarRating({
  rating = 0,
  count,
  size = 16,
  showCount = true,
  className,
}: StarRatingProps) {
  const safeRating = Math.max(0, Math.min(rating, 5))

  return (
    <div
      className={['star-rating', className].filter(Boolean).join(' ')}
      role="img"
      aria-label={
        count !== undefined
          ? `${safeRating.toFixed(1)} out of 5 stars from ${count} review${count === 1 ? '' : 's'}`
          : `${safeRating.toFixed(1)} out of 5 stars`
      }
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.125rem' }}>
        {[1, 2, 3, 4, 5].map((i) => {
          const fill = Math.min(Math.max(safeRating - (i - 1), 0), 1)
          return (
            <span
              key={i}
              style={{
                position: 'relative',
                display: 'inline-block',
                width: `${size}px`,
                height: `${size}px`,
              }}
            >
              <Star
                size={size}
                color={starEmpty}
                fill={starEmpty}
                style={{ position: 'absolute', inset: 0 }}
                aria-hidden="true"
              />
              {fill > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    inset: 0,
                    overflow: 'hidden',
                    clipPath: `inset(0 ${(1 - fill) * 100}% 0 0)`,
                  }}
                >
                  <Star
                    size={size}
                    color={starFill}
                    fill={starFill}
                    aria-hidden="true"
                  />
                </span>
              )}
            </span>
          )
        })}
      </span>
      {showCount && count !== undefined && count > 0 && (
        <span
          style={{
            color: countColor,
            fontSize: '0.875rem',
            fontWeight: 500,
            marginLeft: '0.375rem',
          }}
        >
          ({count})
        </span>
      )}
    </div>
  )
}
