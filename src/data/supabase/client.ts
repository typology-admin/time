import { AuthClient, type GoTrueClient } from '@supabase/auth-js'
import { PostgrestClient } from '@supabase/postgrest-js'
import type { Database } from './database.types'

export type { Session, User } from '@supabase/auth-js'

export type TimelineClient = {
  from: PostgrestClient<Database>['from']
  rpc: PostgrestClient<Database>['rpc']
  auth: GoTrueClient
}

function storageKeyFor(url: string): string {
  try {
    return `sb-${new URL(url).hostname.split('.')[0]}-auth-token`
  } catch {
    return 'sb-auth-token'
  }
}

function fetchWithAccessToken(anonKey: string, getAccessToken: () => Promise<string>): typeof fetch {
  return async (input, init) => {
    const accessToken = await getAccessToken()
    const headers = new Headers(init?.headers)
    if (!headers.has('apikey')) headers.set('apikey', anonKey)
    if (!headers.has('Authorization')) headers.set('Authorization', `Bearer ${accessToken}`)
    return fetch(input, { ...init, headers })
  }
}

/** Auth + PostgREST only — no realtime, storage, or functions clients. */
export function createTimelineClient(url: string, anonKey: string): TimelineClient {
  const base = new URL(url.endsWith('/') ? url : `${url}/`)
  const auth = new AuthClient({
    url: new URL('auth/v1', base).href,
    headers: {
      Authorization: `Bearer ${anonKey}`,
      apikey: anonKey,
    },
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    storageKey: storageKeyFor(url),
    flowType: 'implicit',
  })

  const getAccessToken = async () => {
    const { data } = await auth.getSession()
    return data.session?.access_token ?? anonKey
  }

  const rest = new PostgrestClient<Database>(new URL('rest/v1', base).href, {
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
    },
    schema: 'public',
    fetch: fetchWithAccessToken(anonKey, getAccessToken),
  })

  return {
    from: rest.from.bind(rest) as TimelineClient['from'],
    rpc: rest.rpc.bind(rest) as TimelineClient['rpc'],
    auth,
  }
}
