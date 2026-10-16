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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    let mounted = true
    let authEventSeen = false
    let activeUserId: string | null = null
    let timeoutId: ReturnType<typeof setTimeout>

    const loadUserRecords = async (currentUser: User) => {
      // Defer database calls until after onAuthStateChange returns. Supabase
      // auth calls made inside that callback can deadlock its internal lock.
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', currentUser.id)
        .maybeSingle()

      if (!profile && mounted && activeUserId === currentUser.id) {
        const fullName = currentUser.user_metadata?.full_name || currentUser.email?.split('@')[0] || 'User'
        await supabase.from('profiles').upsert({ id: currentUser.id, full_name: fullName }, { onConflict: 'id' })
      }

      const { data: adminRecord, error } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', currentUser.id)
        .maybeSingle()
      if (mounted && activeUserId === currentUser.id) setIsAdmin(!error && !!adminRecord)
    }

    const applySession = (nextSession: Session | null) => {
      activeUserId = nextSession?.user.id ?? null
      setSession(nextSession)
      setUser(nextSession?.user ?? null)
      setIsAdmin(false)
      setLoading(false)
      if (nextSession?.user) {
        const userSnapshot = nextSession.user
        setTimeout(() => { void loadUserRecords(userSnapshot) }, 0)
      }
    }

    timeoutId = setTimeout(() => { if (mounted) setLoading(false) }, 10_000)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      authEventSeen = true
      clearTimeout(timeoutId)
      applySession(nextSession)
    })

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      if (mounted && !authEventSeen) {
        clearTimeout(timeoutId)
        applySession(currentSession)
      }
    }).catch(() => {
      if (mounted) {
        clearTimeout(timeoutId)
        setLoading(false)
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
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, phone: phone || '' },
          emailRedirectTo: window.location.origin,
        },
      })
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
        new Promise((_, reject) => setTimeout(() => reject(new Error('Sign out timeout')), 2500)),
      ]).catch(err => console.warn('Supabase auth.signOut warning:', err))
    } catch (err) {
      console.warn('SignOut error ignored to ensure client state is cleared:', err)
    } finally {
      setUser(null)
      setSession(null)
      setIsAdmin(false)
      try {
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const key = localStorage.key(i)
          if (key && (key.startsWith('sb-') || key.includes('supabase.auth.token'))) localStorage.removeItem(key)
        }
      } catch (err) {
        console.warn('Failed to clear local storage:', err)
      }
      window.location.href = '/'
    }
  }

  return <AuthContext.Provider value={{ user, session, loading, isAdmin, signIn, signUp, signOut }}>{children}</AuthContext.Provider>
}

const defaultAuthContext: AuthContextType = {
  user: null,
  session: null,
  loading: false,
  isAdmin: false,
  signIn: async () => ({ error: null }),
  signUp: async () => ({ error: null }),
  signOut: async () => {},
}

export function useAuth() {
  const context = useContext(AuthContext)
  return context ?? defaultAuthContext
}
