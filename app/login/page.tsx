import { redirect } from 'next/navigation'
import { ActionForm, Password } from '@/components/forms'
import { resend, signIn } from '@/lib/actions'
import { currentUser } from '@/lib/api'
import { safePath } from '@/lib/format'
import { page } from '@/lib/seo'

export const metadata = page('Sign in', 'Sign in to see your devices and commitments.', '/login')
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; link?: string }> }) {
  const { next, link } = await searchParams
  if (await currentUser()) redirect(safePath(next))
  return (
    <main id="main"><div className="narrow stack" style={{ maxWidth: 440 }}>
      <h1>Sign in</h1>
      {link === 'browser' && <p className="note">Your email is confirmed. You opened the link in a different browser, so please sign in here.</p>}
      {link && link !== 'browser' && <p className="note warn">That link has expired or was already used. If you were confirming your account, try signing in. Otherwise request a new link below.</p>}
      <ActionForm action={signIn} label="Sign in" email hidden={{ next: safePath(next) }}><Password /></ActionForm>
      <p><a href="/forgot">Forgot your password?</a></p>
      <details open={!!link && link !== 'browser'}><summary>I need a new confirmation email</summary><ActionForm action={resend} label="Send a new link" email alt /></details>
      <p>New here? <a href={'/signup' + (next ? '?next=' + encodeURIComponent(safePath(next)) : '')}>Create an account</a></p>
    </div></main>
  )
}
