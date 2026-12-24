import { ActionForm } from '@/components/forms'
import { forgot } from '@/lib/actions'

export const metadata = { title: 'Reset your password' }
export default function Forgot() {
  return (
    <main id="main"><div className="narrow stack" style={{ maxWidth: 440 }}>
      <div className="stack tight"><h1>Reset your password</h1><p className="soft">This is for your TimelyScreen account. It does not change your Screen Time passcode or your commitment.</p></div>
      <ActionForm action={forgot} label="Send reset link" email />
      <p><a href="/login">Back to sign in</a></p>
    </div></main>
  )
}
