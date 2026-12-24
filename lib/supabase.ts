import 'server-only'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'

// The publishable key only identifies the project. Access is decided by the signed-in session.
/** Preview builds never fall back to the live project. Without a test project they run with no accounts at all. */
export const accountsOff = process.env.VERCEL_ENV === 'preview' && !process.env.NEXT_PUBLIC_SUPABASE_URL
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || (accountsOff ? 'https://preview.invalid' : 'https://bfsgeruojmvzxnmqbkpd.supabase.co')
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_o8VY2Zuk0czNHj-PCQAiNQ_fdvuF9uh'
// No script on the page needs the session, so none can read it.
export const cookieOptions: CookieOptions = { httpOnly: true, sameSite: 'lax', secure: process.env.VERCEL === '1', path: '/' }

export async function supabase() {
  const jar = await cookies()
  return createServerClient(supabaseUrl, supabaseKey, {
    cookieOptions,
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (all) => {
        try {
          for (const { name, value, options } of all) jar.set(name, value, options)
        } catch {
          // Pages cannot set cookies while rendering. proxy.ts has already refreshed the session.
        }
      },
    },
  })
}
