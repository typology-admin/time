const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()

export const supabaseUrl = url ?? ''
export const supabaseAnonKey = anonKey ?? ''

/** True when url looks like a real Supabase project endpoint. */
export function looksLikeSupabaseUrl(value: string): boolean {
  const u = value.trim()
  return u.length > 0 && u.includes('.supabase.co') && !u.includes('your-project-ref')
}

/** True when the production bundle was built with a real anon key. */
export function isSupabaseConfigured(): boolean {
  return supabaseAnonKey.length >= 20 && looksLikeSupabaseUrl(supabaseUrl)
}

export function getSupabaseConfigError(): string | null {
  if (isSupabaseConfigured()) return null
  return (
    'Supabase not configured at build time — set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY ' +
    'in your deployment environment and redeploy. See docs/DEPLOY.md.'
  )
}
