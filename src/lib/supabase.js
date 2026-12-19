// ---------------------------------------------------------------------------
// Single Supabase client for the whole app.
//
// Config comes from Vite environment variables (see .env / .env.example):
//   VITE_SUPABASE_URL       -> your project URL
//   VITE_SUPABASE_ANON_KEY  -> the public "anon" key
//
// Only the public anon key is used here. It is safe to ship to the browser
// because every table is protected by Row Level Security (RLS). The
// service_role key must never appear in front-end code.
// ---------------------------------------------------------------------------
import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// True only when both env vars are present. The UI uses this to show a clear
// "not configured" message instead of crashing with a cryptic error.
export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        // Keep the login session across page refreshes (stored in the browser).
        persistSession: true,
        // Refresh the access token automatically before it expires.
        autoRefreshToken: true,
        // Read the OAuth redirect (tokens in the URL) after Google sign-in.
        detectSessionInUrl: true,
        // PKCE is the recommended, safest flow for browser apps.
        flowType: "pkce",
      },
    })
  : null;
