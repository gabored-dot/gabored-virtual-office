import { createClient } from '@supabase/supabase-js';
// Only the PUBLIC anon key is used here. Security comes from Row Level Security, never from hiding this key.
export const sb = (import.meta.env.VITE_TEST && window.__SB_FAKE) || createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
