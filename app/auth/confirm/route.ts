import type { EmailOtpType } from '@supabase/supabase-js'
import { NextResponse, type NextRequest } from 'next/server'
import { safePath } from '@/lib/format'
import { siteUrl } from '@/lib/site'
import { supabase } from '@/lib/supabase'

/** Email links land here. A token hash works on any device; a code only in the original browser. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams
  const type = q.get('type') as EmailOtpType | null
  const db = await supabase()
  const hash = q.get('token_hash'), code = q.get('code')
  let error: unknown = 'missing'
  if (hash && type) ({ error } = await db.auth.verifyOtp({ token_hash: hash, type }))
  else if (code) ({ error } = await db.auth.exchangeCodeForSession(code))
  const next = type === 'recovery' ? '/reset' : type === 'email_change' ? '/account' : safePath(q.get('next'))
  if (!error) return NextResponse.redirect(siteUrl() + next)
  // Supabase's own emails confirm the address first, then send a code that only the browser that
  // asked can use. A code we cannot use therefore means the link worked, but somewhere else.
  if (code) return NextResponse.redirect(siteUrl() + (next === '/reset' ? '/forgot?link=browser' : '/login?link=browser'))
  return NextResponse.redirect(siteUrl() + '/login?link=expired')
}
