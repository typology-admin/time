import type { Json } from '../supabase/database.types'
import { getSupabase } from '../supabase/bootstrap'

export type SuggestionKind = 'segment' | 'detail' | 'edit'

export async function submitSegmentSuggestion(input: {
  kind: SuggestionKind
  title: string
  payload: Record<string, unknown>
}) {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Supabase not configured')

  const { data: userData, error: userError } = await supabase.auth.getUser()
  if (userError || !userData.user) throw new Error('Sign in to submit suggestions')

  const { error } = await supabase.from('segment_suggestions').insert({
    submitted_by: userData.user.id,
    kind: input.kind,
    title: input.title,
    payload: input.payload as Json,
    status: 'pending',
  })
  if (error) throw error
}

export interface PendingSuggestion {
  id: string
  title: string
  kind: SuggestionKind
  payload: Record<string, unknown>
  created_at: string
  submitted_by: string
}

export async function fetchPendingSuggestions(): Promise<PendingSuggestion[]> {
  const supabase = getSupabase()
  if (!supabase) return []
  const { data, error } = await supabase
    .from('segment_suggestions')
    .select('id, title, kind, payload, created_at, submitted_by')
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(40)
  if (error) throw error
  return (data ?? []) as PendingSuggestion[]
}

export async function reviewSuggestion(
  id: string,
  status: 'approved' | 'rejected',
  reviewNote?: string,
) {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Supabase not configured')
  const { data: userData } = await supabase.auth.getUser()
  const { error } = await supabase
    .from('segment_suggestions')
    .update({
      status,
      reviewer_id: userData.user?.id ?? null,
      review_note: reviewNote ?? null,
    })
    .eq('id', id)
  if (error) throw error
}
