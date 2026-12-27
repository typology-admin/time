import { useCallback, useEffect, useState } from 'react'
import type { Session, User } from '../../data/supabase/client'
import { getSupabase, initSupabase, tryGetSupabase } from '../../data/supabase/bootstrap'

export type UserRole = 'viewer' | 'editor' | 'admin'

export interface UserProfile {
  id: string
  email: string | null
  displayName: string | null
  role: UserRole
}

interface AuthState {
  session: Session | null
  user: User | null
  profile: UserProfile | null
  loading: boolean
}

export function useAuth() {
  const [state, setState] = useState<AuthState>(() => ({
    session: null,
    user: null,
    profile: null,
    loading: true,
  }))

  const loadProfile = useCallback(async (userId: string) => {
    const supabase = tryGetSupabase()
    if (!supabase) return null

    const { data: timelineProfile, error: timelineError } = await supabase
      .from('profiles')
      .select('id, email, display_name, role')
      .eq('id', userId)
      .maybeSingle()

    if (!timelineError && timelineProfile) {
      return {
        id: timelineProfile.id,
        email: timelineProfile.email,
        displayName: timelineProfile.display_name,
        role: timelineProfile.role as UserRole,
      }
    }

    const { data: webshopProfile } = await supabase
      .from('profiles')
      .select('id, email')
      .eq('id', userId)
      .maybeSingle()

    const { data: adminFlag } = await supabase.rpc('is_admin')
    const role: UserRole = adminFlag ? 'admin' : 'viewer'

    if (!webshopProfile) {
      if (!adminFlag) return null
      return {
        id: userId,
        email: null,
        displayName: null,
        role,
      }
    }

    return {
      id: webshopProfile.id,
      email: webshopProfile.email,
      displayName: null,
      role,
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    const start = async () => {
      await initSupabase()
      const supabase = tryGetSupabase()
      if (!supabase) {
        if (!cancelled) setState({ session: null, user: null, profile: null, loading: false })
        return
      }

      const applySession = async (session: Session | null) => {
        if (cancelled) return
        if (!session?.user) {
          setState({ session: null, user: null, profile: null, loading: false })
          return
        }
        const profile = await loadProfile(session.user.id)
        if (cancelled) return
        setState({
          session,
          user: session.user,
          profile,
          loading: false,
        })
      }

      void supabase.auth.getSession().then(({ data }) => applySession(data.session))

      const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
        void applySession(session)
      })

      return () => {
        sub.subscription.unsubscribe()
      }
    }

    let unsubscribe: (() => void) | undefined
    void start().then((cleanup) => {
      if (cancelled) {
        cleanup?.()
        return
      }
      unsubscribe = cleanup
    })

    return () => {
      cancelled = true
      unsubscribe?.()
    }
  }, [loadProfile])

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    const supabase = getSupabase()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }, [])

  const signUpWithPassword = useCallback(async (email: string, password: string) => {
    const supabase = getSupabase()
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin },
    })
    if (error) throw error
    return { needsConfirmation: !data.session }
  }, [])

  const signOut = useCallback(async () => {
    const supabase = tryGetSupabase()
    if (!supabase) return
    await supabase.auth.signOut()
  }, [])

  const canEditGlobal = state.profile?.role === 'editor' || state.profile?.role === 'admin'
  const canReview = canEditGlobal
  const isAdmin = state.profile?.role === 'admin'

  return {
    ...state,
    signInWithPassword,
    signUpWithPassword,
    signOut,
    canEditGlobal,
    canReview,
    isAdmin,
    isAuthenticated: !!state.user,
  }
}
