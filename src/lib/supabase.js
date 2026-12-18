import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
let client = null
try {
  if (url && anonKey && /^https?:\/\//i.test(url) && !url.includes('SEU-PROJETO') && !anonKey.startsWith('SUA_')) client = createClient(url, anonKey)
} catch { /* keep the local demo available even with invalid configuration */ }
export const supabase = client
export const isSupabaseConfigured = Boolean(client)
