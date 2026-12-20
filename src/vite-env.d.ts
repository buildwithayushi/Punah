/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** Dev-only: "true" lets allowlisted personal Gmail accounts sign in. */
  readonly VITE_DEV_ALLOW_ANY_GOOGLE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
