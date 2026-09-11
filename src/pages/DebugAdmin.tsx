import { useAuth } from '../hooks/useAuth'
import { Link } from 'react-router-dom'
import { Shield, CheckCircle, XCircle } from 'lucide-react'

export default function DebugAdmin() {
  const { user, isAdmin, loading } = useAuth()

  return (
    <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '2rem' }}>
        🔍 Admin Panel Debug Page
      </h1>

      <div style={{ 
        background: 'white', 
        border: '2px solid var(--gray-300)', 
        borderRadius: '12px', 
        padding: '2rem',
        marginBottom: '2rem'
      }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem' }}>
          Authentication Status
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <strong>Loading:</strong>
            {loading ? (
              <span style={{ color: 'var(--warning-600)' }}>⏳ Loading...</span>
            ) : (
              <CheckCircle size={20} color="var(--success-600)" />
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <strong>Logged In:</strong>
            {user ? (
              <CheckCircle size={20} color="var(--success-600)" />
            ) : (
              <XCircle size={20} color="var(--error-600)" />
            )}
            <span>{user ? user.email : 'Not logged in'}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <strong>Is Admin:</strong>
            {isAdmin ? (
              <CheckCircle size={20} color="var(--success-600)" />
            ) : (
              <XCircle size={20} color="var(--error-600)" />
            )}
            <span style={{ 
              fontWeight: 700, 
              color: isAdmin ? 'var(--success-600)' : 'var(--error-600)'
            }}>
              {isAdmin ? 'TRUE ✅' : 'FALSE ❌'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <strong>User ID:</strong>
            <span style={{ fontSize: '0.875rem', fontFamily: 'monospace', background: 'var(--gray-100)', padding: '0.25rem 0.5rem', borderRadius: '4px' }}>
              {user?.id || 'N/A'}
            </span>
          </div>
        </div>
      </div>

      <div style={{ 
        background: isAdmin ? 'var(--success-50)' : 'var(--error-50)', 
        border: `2px solid ${isAdmin ? 'var(--success-500)' : 'var(--error-500)'}`, 
        borderRadius: '12px', 
        padding: '2rem',
        marginBottom: '2rem'
      }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1rem' }}>
          Expected Behavior
        </h2>

        {isAdmin ? (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <Shield size={24} color="var(--success-600)" />
              <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--success-600)' }}>
                You ARE an Admin!
              </span>
            </div>
            <p style={{ marginBottom: '1rem', lineHeight: 1.6 }}>
              The "Admin Panel" tab <strong>SHOULD BE VISIBLE</strong> in the Account page sidebar.
            </p>
            <div style={{ background: 'white', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
              <strong>Expected sidebar order:</strong>
              <ol style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
                <li>Overview</li>
                <li>Your Orders</li>
                <li><strong style={{ color: 'var(--brand-primary)' }}>⭐ Admin Panel</strong> ← Should be here!</li>
                <li>Account Settings</li>
                <li>Sign Out</li>
              </ol>
            </div>
            <Link to="/account">
              <button style={{
                padding: '1rem 2rem',
                background: 'var(--brand-primary)',
                color: 'white',
                borderRadius: '8px',
                fontWeight: 600,
                border: 'none',
                cursor: 'pointer',
                fontSize: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <Shield size={20} />
                Go to Account Page (Check Sidebar)
              </button>
            </Link>
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <XCircle size={24} color="var(--error-600)" />
              <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--error-600)' }}>
                You are NOT an Admin
              </span>
            </div>
            <p style={{ marginBottom: '1rem', lineHeight: 1.6 }}>
              The "Admin Panel" tab will <strong>NOT BE VISIBLE</strong> in the Account page.
            </p>
            {!user ? (
              <Link to="/auth">
                <button style={{
                  padding: '1rem 2rem',
                  background: 'var(--brand-primary)',
                  color: 'white',
                  borderRadius: '8px',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '1rem'
                }}>
                  Login as Admin
                </button>
              </Link>
            ) : (
              <p style={{ color: 'var(--error-600)', fontWeight: 600 }}>
                You need to be added to the admin_users table.
              </p>
            )}
          </div>
        )}
      </div>

      <div style={{ 
        background: 'var(--gray-100)', 
        borderRadius: '12px', 
        padding: '2rem'
      }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem' }}>
          Admin Login Credentials
        </h2>
        <div style={{ background: 'white', padding: '1rem', borderRadius: '8px', fontFamily: 'monospace', fontSize: '0.875rem' }}>
          <div><strong>Email:</strong> zemedabeje19@gmail.com</div>
          <div><strong>Password:</strong> 123456</div>
        </div>
      </div>

      <div style={{ marginTop: '2rem', textAlign: 'center' }}>
        <Link to="/" style={{ color: 'var(--brand-primary)', textDecoration: 'underline' }}>
          ← Back to Home
        </Link>
      </div>
    </div>
  )
}
