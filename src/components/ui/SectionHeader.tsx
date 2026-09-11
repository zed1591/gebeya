import { ReactNode } from 'react'

interface SectionHeaderProps {
  eyebrow?: string
  title: string
  subtitle?: string
  align?: 'left' | 'center'
  action?: ReactNode
}

export default function SectionHeader({
  eyebrow,
  title,
  subtitle,
  align = 'center',
  action,
}: SectionHeaderProps) {
  const textAlign = align === 'center' ? 'center' : 'left'

  return (
    <div style={{ textAlign, marginBottom: '2.5rem' }}>
      {eyebrow && (
        <p className="eyebrow" style={{ marginBottom: '0.5rem' }}>
          {eyebrow}
        </p>
      )}
      <h2 className="section-title" style={{ marginBottom: subtitle ? '0.5rem' : 0 }}>
        {title}
      </h2>
      {subtitle && (
        <p className="section-subtitle" style={{ margin: align === 'center' ? '0 auto' : undefined }}>
          {subtitle}
        </p>
      )}
      {action && (
        <div style={{ marginTop: '1rem' }}>{action}</div>
      )}
    </div>
  )
}
