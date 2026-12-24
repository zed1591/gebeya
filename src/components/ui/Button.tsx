import { ReactNode, ElementType } from 'react'
import { Link } from 'react-router-dom'

interface ButtonProps {
  children: ReactNode
  variant?: 'primary' | 'accent' | 'outline' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  href?: string
  onClick?: () => void
  disabled?: boolean
  icon?: ElementType
  type?: 'button' | 'submit' | 'reset'
  className?: string
  style?: React.CSSProperties
}

const sizeMap = {
  sm: { padding: '0.5rem 1rem', fontSize: '0.875rem' },
  md: { padding: '0.75rem 1.75rem', fontSize: '1rem' },
  lg: { padding: '1rem 2.25rem', fontSize: '1.125rem' },
}

const variantClass = {
  primary: 'btn-primary',
  accent: 'btn-accent',
  outline: 'btn-outline',
  ghost: 'btn-ghost',
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  href,
  onClick,
  disabled,
  icon: Icon,
  type = 'button',
  className,
  style,
}: ButtonProps) {
  const cls = [variantClass[variant], className].filter(Boolean).join(' ')
  const sz = sizeMap[size]

  const inner = (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cls}
      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', ...sz, ...style }}
    >
      {Icon && <Icon size={size === 'lg' ? 20 : 16} />}
      {children}
    </button>
  )

  if (href) {
    return href.startsWith('/') ? (
      <Link to={href} style={{ textDecoration: 'none' }}>{inner}</Link>
    ) : (
      <a href={href} style={{ textDecoration: 'none' }}>{inner}</a>
    )
  }

  return inner
}
