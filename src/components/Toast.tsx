import { AlertCircle, Check, Info, AlertTriangle } from 'lucide-react'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

interface ToastProps {
  type: ToastType
  message: string
  onClose?: () => void
}

export default function Toast({ type, message, onClose }: ToastProps) {
  const styles = {
    success: {
      bg: '#dcfce7',
      border: '#22c55e',
      text: '#166534',
      icon: <Check size={20} />
    },
    error: {
      bg: '#fee2e2',
      border: '#ef4444',
      text: '#991b1b',
      icon: <AlertCircle size={20} />
    },
    warning: {
      bg: '#fef3c7',
      border: '#f59e0b',
      text: '#92400e',
      icon: <AlertTriangle size={20} />
    },
    info: {
      bg: '#dbeafe',
      border: '#3b82f6',
      text: '#1e3a8a',
      icon: <Info size={20} />
    }
  }

  const style = styles[type]

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        padding: '1rem',
        background: style.bg,
        border: `1px solid ${style.border}`,
        borderRadius: '8px',
        color: style.text,
        animation: 'slideIn 0.3s ease-out',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}
    >
      <span style={{ color: style.border }}>{style.icon}</span>
      <p style={{ flex: 1, fontSize: '0.9375rem' }}>{message}</p>
      {onClose && (
        <button
          onClick={onClose}
          style={{
            background: 'none',
            color: style.border,
            fontSize: '1.25rem',
            cursor: 'pointer'
          }}
        >
          ×
        </button>
      )}

      <style>{`
        @keyframes slideIn {
          from {
            transform: translateY(-100%);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  )
}
