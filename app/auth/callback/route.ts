import { NextResponse, type NextRequest } from 'next/server'
import { safePath } from '@/lib/format'
import { siteUrl } from '@/lib/site'
import { mustAgree } from '@/lib/social'
import { supabase } from '@/lib/supabase'

/** Google and Apple send people back here, through Supabase. The code only works in the browser that asked. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams, next = safePath(q.get('next')), code = q.get('code')
  const back = (why: string) => NextResponse.redirect(`${siteUrl()}/login?link=${why}&next=${encodeURIComponent(next)}`)
  if (!code) return back(q.get('error') === 'access_denied' ? 'cancelled' : 'failed')
  const { data, error } = await (await supabase()).auth.exchangeCodeForSession(code)
  if (error) return back('failed')
  return NextResponse.redirect(siteUrl() + (mustAgree(data.user) ? '/welcome?next=' + encodeURIComponent(next) : next))
}
