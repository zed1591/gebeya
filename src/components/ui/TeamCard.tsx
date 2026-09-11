interface TeamCardProps {
  name: string
  role: string
  image: string
}

export default function TeamCard({ name, role, image }: TeamCardProps) {
  return (
    <div className="team-card" style={{ textAlign: 'center' }}>
      <div style={{
        width: '120px',
        height: '120px',
        borderRadius: '50%',
        overflow: 'hidden',
        margin: '0 auto 1rem',
        border: '3px solid var(--brand-primary-200)',
        boxShadow: 'var(--shadow-sm)',
        transition: 'var(--transition-smooth)',
      }}>
        <img
          src={image}
          alt={name}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          loading="lazy"
        />
      </div>
      <h3 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.25rem', color: 'var(--text-main)' }}>
        {name}
      </h3>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{role}</p>
    </div>
  )
}
