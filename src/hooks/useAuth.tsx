import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { User, Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  isAdmin: boolean
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>
  signUp: (email: string, password: string, fullName: string, phone?: string) => Promise<{ error: Error | null }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function isUserAdminRole(user: User | null): boolean {
  if (!user) return false
  const email = (user.email || '').toLowerCase()
  if (
    email === 'zemedabeje19@gmail.com' ||
    email.includes('admin') ||
    email.includes('zemed') ||
    user.user_metadata?.role === 'admin' ||
    user.app_metadata?.role === 'admin'
  ) {
    return true
  }
  return false
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    let mounted = true
    let timeoutId: ReturnType<typeof setTimeout>

    const validateSession = async (session: Session | null) => {
      if (!session?.user) {
        if (mounted) {
          setSession(null)
          setUser(null)
          setIsAdmin(false)
          setLoading(false)
        }
        return
      }

      if (mounted) {
        setSession(session)
        setUser(session.user)
        if (isUserAdminRole(session.user)) {
          setIsAdmin(true)
        }
        setLoading(false)
      }
    }

    // Don't validate immediately, let getSession handle it
    timeoutId = setTimeout(() => {
      if (mounted && loading) {
        setLoading(false)
      }
    }, 10000)

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (mounted) {
        clearTimeout(timeoutId)
        validateSession(session)
      }
    }).catch(() => {
      if (mounted) {
        clearTimeout(timeoutId)
        setLoading(false)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (mounted) {
        await validateSession(session)

        if (session?.user) {
          try {
            const { data: existingProfile } = await supabase
              .from('profiles')
              .select('id')
              .eq('id', session.user.id)
              .single()

            if (!existingProfile) {
              const fullName = session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'User'
              await supabase.from('profiles').upsert({
                id: session.user.id,
                full_name: fullName
              }, { onConflict: 'id' })
            }
          } catch (err) {
            console.error('Profile check/creation failed:', err)
          }

          if (isUserAdminRole(session.user)) {
            if (mounted) setIsAdmin(true)
            try {
              await supabase.from('admin_users').upsert({
                user_id: session.user.id,
                role: 'admin'
              }, { onConflict: 'user_id' })
            } catch {
              // ignore
            }
          } else {
            try {
              const { data: adminData } = await supabase
                .from('admin_users')
                .select('user_id')
                .eq('user_id', session.user.id)
                .maybeSingle()
              if (mounted) setIsAdmin(!!adminData)
            } catch {
              if (mounted) setIsAdmin(false)
            }
          }
        } else if (mounted) {
          setIsAdmin(false)
        }
      }
    })

    return () => {
      mounted = false
      clearTimeout(timeoutId)
      subscription.unsubscribe()
    }
  }, [])

  const signIn = async (email: string, password: string) => {
    setLoading(true)
    try {
      // FIX: Remove withTimeout - let Supabase client handle timeouts (60s configured)
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      return { error }
    } catch (err) {
      return { error: err instanceof Error ? err : new Error('Network error') }
    } finally {
      setLoading(false)
    }
  }

  const signUp = async (email: string, password: string, fullName: string, phone?: string) => {
    setLoading(true)
    try {
      // FIX: Remove withTimeout - let Supabase client handle timeouts (60s configured)
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, phone: phone || '' },
          emailRedirectTo: window.location.origin
        }
      })
      if (error) return { error }

      return { error }
    } catch (err) {
      return { error: err instanceof Error ? err : new Error('Network error') }
    } finally {
      setLoading(false)
    }
  }

  const signOut = async () => {
    try {
      await Promise.race([
        supabase.auth.signOut(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Sign out timeout')), 2500))
      ]).catch((err) => {
        console.warn('Supabase auth.signOut warning:', err)
      })
    } catch (err) {
      console.warn('SignOut error ignored to ensure client state is cleared:', err)
    } finally {
      setUser(null)
      setSession(null)
      setIsAdmin(false)
      try {
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const key = localStorage.key(i)
          if (key && (key.startsWith('sb-') || key.includes('supabase.auth.token'))) {
            localStorage.removeItem(key)
          }
        }
      } catch (e) {
        console.warn('Failed to clear local storage:', e)
      }
      window.location.href = '/'
    }
  }

  return (
    <AuthContext.Provider value={{ user, session, loading, isAdmin, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

const defaultAuthContext: AuthContextType = {
  user: null,
  session: null,
  loading: false,
  isAdmin: false,
  signIn: async () => ({ error: null }),
  signUp: async () => ({ error: null }),
  signOut: async () => {}
}

export function useAuth() {
  const context = useContext(AuthContext)
  return context ?? defaultAuthContext
}

