import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
// No env vars -> null -> the app runs in offline demo mode (lib/demo.js).
export const supabase = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null
