import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { supabase } from './supabase'
import type { Overview, Result } from './types'

export async function api<T = unknown>(op: string, args: object = {}): Promise<Result<T>> {
  const db = await supabase()
  const { data, error } = await db.rpc('ts_api', { op, args })
  if (!error) return { ok: true, data: data as T }
  if (error.code === 'P0001') return { ok: false, code: error.hint || 'error', message: error.message }
  if (error.code === '42501' || error.code?.startsWith('PGRST3')) return { ok: false, code: 'signed_out', message: 'Your session ended. Please sign in again.' }
  // Never log arguments or results: only what failed.
  console.error('ts_api failed', op, error.code)
  return { ok: false, code: 'unavailable', message: 'We could not reach TimelyScreen. Check your connection and try again.' }
}

export const currentUser = cache(async () => {
  const db = await supabase()
  const { data } = await db.auth.getUser()
  return data.user
})

export async function requireOverview(next: string) {
  if (!(await currentUser())) redirect('/login?next=' + encodeURIComponent(next))
  const r = await api<Overview>('overview')
  if (r.ok) return r.data
  if (r.code === 'signed_out') redirect('/login?next=' + encodeURIComponent(next))
  throw new Error(r.message)
}
