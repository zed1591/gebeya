import { createClient, SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

let cached: SupabaseClient | null = null

function init() {
  if (!cached) {
    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error('Missing Supabase environment variables')
    }
    cached = createClient(supabaseUrl, supabaseAnonKey)
  }
  return cached
}

export const supabase = new Proxy({} as SupabaseClient, {
  get(_, prop) {
    return init()[prop as keyof SupabaseClient]
  }
})
