import { ActionForm } from '@/components/forms'
import { forgot } from '@/lib/actions'
import { page } from '@/lib/seo'

export const metadata = page('Reset your password', 'Get a link to choose a new password for your account.', '/forgot')
export default async function Forgot({ searchParams }: { searchParams: Promise<{ link?: string }> }) {
  const { link } = await searchParams
  return (
    <main id="main"><div className="narrow stack" style={{ maxWidth: 440 }}>
      <div className="stack tight"><h1>Reset your password</h1><p className="soft">This is for your account. It does not change your Screen Time passcode or your commitment.</p></div>
      {link && <p className="note warn">That link has to be opened in the browser where you asked for it. Send a new one from here, then open it in this same browser.</p>}
      <ActionForm action={forgot} label="Send reset link" email />
      <p><a href="/login">Back to sign in</a></p>
    </div></main>
  )
}
