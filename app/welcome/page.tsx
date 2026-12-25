import { redirect } from 'next/navigation'
import { ActionForm } from '@/components/forms'
import { agree, signOut } from '@/lib/actions'
import { currentUser } from '@/lib/api'
import { safePath } from '@/lib/format'
import { mustAgree } from '@/lib/social'

export const metadata = { title: 'Finish creating your account', robots: { index: false } }
export default async function Welcome({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safePath((await searchParams).next), user = await currentUser()
  if (!user) redirect('/login?next=' + encodeURIComponent(next))
  if (!mustAgree(user)) redirect(next)
  return (
    <main id="main"><div className="narrow stack" style={{ maxWidth: 440 }}>
      <div className="stack tight"><h1>Finish creating your account</h1><p className="soft">This is a new account for <b>{user.email}</b>.</p></div>
      <ActionForm action={agree} label="Create account" hidden={{ next }}>
        <label className="check"><input type="checkbox" name="adult" required /><span>I am an adult setting up my own device, and I accept the <a href="/terms" target="_blank">terms</a> and <a href="/privacy" target="_blank">privacy policy</a>.</span></label>
      </ActionForm>
      <div className="note stack tight"><p><b>Already have an account?</b> Your devices and passcodes are in that one. Sign out, then sign in the way you did before.</p><form action={signOut}><button className="btn alt small">Sign out</button></form></div>
    </div></main>
  )
}
