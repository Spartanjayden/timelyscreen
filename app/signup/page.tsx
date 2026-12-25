import { Ads } from '@/components/ads'
import { redirect } from 'next/navigation'
import { ActionForm, Password } from '@/components/forms'
import { resend, signUp } from '@/lib/actions'
import { currentUser } from '@/lib/api'
import { safePath } from '@/lib/format'
import { emailReady } from '@/lib/site'
import { page } from '@/lib/seo'

export const metadata = page('Create an account', 'Your account is how you get your passcode back.', '/signup')
export default async function Signup({ searchParams }: { searchParams: Promise<{ next?: string; sent?: string }> }) {
  const { next, sent } = await searchParams
  if (await currentUser()) redirect(safePath(next))
  if (sent) return (
    <main id="main"><div className="narrow stack" style={{ maxWidth: 440 }}>
      <h1>Check your email</h1>
      <p>We sent a link to <b>{sent}</b>. Open it to confirm your account. It is fine to open it on another device.</p>
      <p className="soft">If you already have an account with this address, <a href="/login">sign in</a> or <a href="/forgot">reset your password</a> instead.</p>
      <details><summary>It has not arrived</summary><div className="stack"><p>Look in your spam folder, and check the address above. Then ask for a new link.</p><ActionForm action={resend} label="Send a new link" hidden={{ email: sent }} alt /><p><a href="/signup">Use a different address</a></p></div></details>
    </div></main>
  )
  return (
    <main id="main"><div className="narrow stack" style={{ maxWidth: 440 }}>
      <div className="stack tight"><h1>Create your account</h1><p className="soft">Your account is how you get your passcode back, so use an email address you will keep.</p><p className="small">Next: confirm your email, choose a plan, then set up your phone. Creating an account is free.</p></div>
      {!emailReady() && <p className="note warn">We’re not open to everyone yet, and your confirmation email may not arrive. You can <a href="/demo">try the practice</a> in the meantime.</p>}
      <ActionForm action={signUp} label="Create account" email hidden={{ next: safePath(next) }}>
        <Password fresh />
        <label className="check"><input type="checkbox" name="adult" required /><span>I am an adult setting up my own device, and I accept the <a href="/terms" target="_blank">terms</a> and <a href="/privacy" target="_blank">privacy policy</a>.</span></label>
      </ActionForm>
      <p>Already have an account? <a href={'/login' + (next ? '?next=' + encodeURIComponent(safePath(next)) : '')}>Sign in</a></p>
    </div><Ads page="/signup" /></main>
  )
}
