import { createClient } from '@supabase/supabase-js'

export type Device = {
  id: string
  device: string
  days: number
  unlock: string | null
  issued: boolean
  seen: boolean
}
export const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://bfsgeruojmvzxnmqbkpd.supabase.co',
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_o8VY2Zuk0czNHj-PCQAiNQ_fdvuF9uh',
)
export async function manage(op: string, target?: string, label?: string, duration?: number) {
  const { data, error } = await db.rpc('timelyscreen', { op, target, label, duration })
  if (error) throw new Error(error.message || 'Unable to reach TimelyScreen. Check your connection.')
  return data
}
