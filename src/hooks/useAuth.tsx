import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { User, Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  isAdmin: boolean
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const withTimeout = async <T,>(promise: Promise<T>, ms = 30000): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Request timed out. The server may be unreachable or slow. Please try again.')), ms)
    )
  ])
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
          setLoading(false)
        }
        return
      }

      try {
        const { data: existingProfile } = await withTimeout(
          Promise.resolve(supabase.from('profiles').select('id').eq('id', session.user.id).single())
        )

        if (!existingProfile) {
          await supabase.auth.signOut({ scope: 'global' })
          if (mounted) {
            setSession(null)
            setUser(null)
            setLoading(false)
          }
          return
        }

        if (mounted) {
          setSession(session)
          setUser(session.user)
          setLoading(false)
        }
      } catch (err) {
        console.error('Session validation failed:', err)
        if (mounted) {
          setLoading(false)
        }
      }
    }

    validateSession(null)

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
            const { data: existingProfile } = await withTimeout(
              Promise.resolve(supabase.from('profiles').select('id').eq('id', session.user.id).single())
            )

            if (!existingProfile) {
              const fullName = session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'User'
              await supabase.from('profiles').insert({
                id: session.user.id,
                full_name: fullName
              })
            }
          } catch (err) {
            console.error('Profile check/creation failed:', err)
          }
        }

        if (mounted && session?.user) {
          try {
            const { data: adminData } = await supabase
              .from('admin_users')
              .select('user_id')
              .eq('user_id', session.user.id)
              .single()
            setIsAdmin(!!adminData)
          } catch {
            setIsAdmin(false)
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
      const { error } = await withTimeout(
        supabase.auth.signInWithPassword({ email, password })
      )
      return { error }
    } catch (err) {
      return { error: err instanceof Error ? err : new Error('Network error') }
    } finally {
      setLoading(false)
    }
  }

  const signUp = async (email: string, password: string, fullName: string) => {
    setLoading(true)
    try {
      const { error } = await withTimeout(
        supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: window.location.origin
          }
        })
      )
      if (error) return { error }

      const { data: adminCount } = await supabase
        .from('admin_users')
        .select('user_id', { count: 'exact', head: true })

      if (!adminCount || adminCount.length === 0) {
        const { data: { user: newUser } } = await supabase.auth.getUser()
        if (newUser) {
          await supabase
            .from('admin_users')
            .insert({ user_id: newUser.id, role: 'super_admin' })
        }
      }

      return { error }
    } catch (err) {
      return { error: err instanceof Error ? err : new Error('Network error') }
    } finally {
      setLoading(false)
    }
  }

  const signOut = async () => {
    await supabase.auth.signOut({ scope: 'global' })
    setUser(null)
    setSession(null)
    window.location.href = '/'
  }

  return (
    <AuthContext.Provider value={{ user, session, loading, isAdmin, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}