import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { cookieOptions, supabaseKey, supabaseUrl } from './lib/supabase'

/** Refreshes the session before a page renders. Access is still checked on every page and call. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  if (!request.cookies.getAll().some((c) => c.name.startsWith('sb-'))) return response
  const db = createServerClient(supabaseUrl, supabaseKey, {
    cookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (all) => {
        for (const { name, value } of all) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of all) response.cookies.set(name, value, options)
      },
    },
  })
  await db.auth.getUser()
  return response
}
export const config = { matcher: ['/((?!_next/|api/webhooks|.*\\.(?:svg|mp3|png|ico|txt|xml)$).*)'] }
