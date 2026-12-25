import { AlertCircle, Check, Info, AlertTriangle } from 'lucide-react'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

interface ToastProps {
  type: ToastType
  message: string
  exiting?: boolean
  onClose?: () => void
}

export default function Toast({ type, message, exiting = false, onClose }: ToastProps) {
  const icons = {
    success: <Check size={20} />,
    error: <AlertCircle size={20} />,
    warning: <AlertTriangle size={20} />,
    info: <Info size={20} />,
  }

  return (
    <div
      className={`toast-card toast-card--${type} ${exiting ? 'toast-exit' : 'toast-enter'}`}
    >
      <span className="toast-card__icon">{icons[type]}</span>
      <p className="toast-card__msg">{message}</p>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="toast-card__close"
        >
          ×
        </button>
      )}
    </div>
  )
}
