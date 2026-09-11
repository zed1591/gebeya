import React, { ReactNode } from 'react'
import { AlertCircle } from 'lucide-react'
import { reportError } from '../lib/errorTracker'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

export default class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo)
    void reportError(error, { source: 'React ErrorBoundary', componentStack: errorInfo.componentStack })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          padding: '2rem',
          background: '#fee2e2',
          borderRadius: '12px',
          display: 'flex',
          gap: '1rem',
          alignItems: 'flex-start',
          margin: '2rem 0'
        }}>
          <AlertCircle size={24} style={{ color: '#dc2626', flexShrink: 0 }} />
          <div>
            <h3 style={{ fontWeight: 600, color: '#991b1b', marginBottom: '0.5rem' }}>
              Something went wrong
            </h3>
            <p style={{ color: '#7f1d1d', fontSize: '0.9375rem' }}>
              {this.state.error?.message || 'An unexpected error occurred. Please try refreshing the page.'}
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{
                marginTop: '1rem',
                padding: '0.5rem 1rem',
                background: '#dc2626',
                color: 'white',
                borderRadius: '6px',
                fontWeight: 500,
                fontSize: '0.875rem'
              }}
            >
              Refresh Page
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
