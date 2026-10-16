import { createClient, SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

let cached: SupabaseClient | null = null

function init() {
  if (!cached) {
    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error('Missing Supabase environment variables')
    }
    cached = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        // A request deadline prevents an indefinitely hung UI. Do not add
        // forbidden browser headers or replace Supabase's abort signal.
        fetch: ((url, options) => {
          const timeout = AbortSignal.timeout(30_000)
          const requestSignal: AbortSignal | null | undefined = options?.signal
          const combinedSignal = requestSignal
            ? AbortSignal.any([requestSignal, timeout])
            : timeout
          return fetch(url, { ...options, signal: combinedSignal })
        }) as typeof fetch,
      },
      db: {
        schema: 'public'
      }
    })
  }
  return cached
}

export const supabase = new Proxy({} as SupabaseClient, {
  get(_, prop) {
    return init()[prop as keyof SupabaseClient]
  }
})
