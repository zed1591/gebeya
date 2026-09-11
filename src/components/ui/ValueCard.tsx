import { ElementType } from 'react'

interface ValueCardProps {
  icon: ElementType
  title: string
  desc: string
}

export default function ValueCard({ icon: Icon, title, desc }: ValueCardProps) {
  return (
    <div className="value-card feature-card">
      <div className="feature-icon">
        <Icon size={28} />
      </div>
      <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: '0.5rem' }}>{title}</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>{desc}</p>
    </div>
  )
}
