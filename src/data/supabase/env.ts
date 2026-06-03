/** Public project URL (safe to ship; matches .env.example). */
export const DEFAULT_SUPABASE_URL = 'https://xkkwpjiabvlokrtisdmc.supabase.co'

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()

export const supabaseUrl = url || DEFAULT_SUPABASE_URL
export const supabaseAnonKey = anonKey ?? ''

/** True when the production bundle was built with a real anon key. */
export function isSupabaseConfigured(): boolean {
  return supabaseAnonKey.length > 0 && !supabaseUrl.includes('placeholder')
}

export function getSupabaseConfigError(): string | null {
  if (isSupabaseConfigured()) return null
  return (
    'Supabase not configured at build time — set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY ' +
    'in GitHub Actions / Cloudflare Pages and redeploy. See docs/DEPLOY.md.'
  )
}
