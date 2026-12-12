import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.RENDERER_VITE_SUPABASE_URL
const key = import.meta.env.RENDERER_VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  throw new Error('Missing RENDERER_VITE_SUPABASE_URL / RENDERER_VITE_SUPABASE_PUBLISHABLE_KEY in .env')
}

// Session tokens are stored by the main process, encrypted with safeStorage.
export const supabase = createClient(url, key, {
  auth: {
    storage: window.tutor.authStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false
  }
})
