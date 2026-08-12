import { AlertCircle, Check, Info, AlertTriangle } from 'lucide-react'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

interface ToastProps {
  type: ToastType
  message: string
  exiting?: boolean
  onClose?: () => void
}

export default function Toast({ type, message, exiting = false, onClose }: ToastProps) {
  const styles = {
    success: {
      bg: 'var(--success-100)',
      border: 'var(--success-500)',
      text: 'var(--success-700)',
      icon: <Check size={20} />,
    },
    error: {
      bg: 'var(--error-50)',
      border: 'var(--error-500)',
      text: 'var(--error-700)',
      icon: <AlertCircle size={20} />,
    },
    warning: {
      bg: '#fef3c7',
      border: 'var(--warning-500)',
      text: '#92400e',
      icon: <AlertTriangle size={20} />,
    },
    info: {
      bg: '#dbeafe',
      border: 'var(--info-500)',
      text: 'var(--info-700)',
      icon: <Info size={20} />,
    },
  }

  const style = styles[type]

  return (
    <div
      className={exiting ? 'toast-exit' : 'toast-enter'}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        padding: '1rem',
        background: style.bg,
        border: `1px solid ${style.border}`,
        borderRadius: '8px',
        color: style.text,
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      }}
    >
      <span style={{ color: style.border }}>{style.icon}</span>
      <p style={{ flex: 1, fontSize: '0.9375rem' }}>{message}</p>
      {onClose && (
        <button
          onClick={onClose}
          aria-label="Dismiss notification"
          style={{
            background: 'none',
            color: style.border,
            fontSize: '1.25rem',
            lineHeight: 1,
            border: 'none',
            cursor: 'pointer',
            padding: '0.25rem',
          }}
        >
          ×
        </button>
      )}
    </div>
  )
}
