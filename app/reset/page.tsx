import { ActionForm, Password } from '@/components/forms'
import { setPassword } from '@/lib/actions'
import { currentUser } from '@/lib/api'

export const metadata = { title: 'Choose a new password' }
export default async function Reset() {
  const user = await currentUser()
  return (
    <main id="main"><div className="narrow stack" style={{ maxWidth: 440 }}>
      {user ? <>
        <div className="stack tight"><h1>Choose a new password</h1><p className="soft">For {user.email}. Other browsers will be signed out.</p></div>
        <ActionForm action={setPassword} label="Save password" hidden={{ then: 'dashboard' }}><Password fresh label="New password" /></ActionForm>
      </> : <><h1>This link has expired</h1><p>Reset links work once, for an hour.</p><div><a className="btn" href="/forgot">Send a new one</a></div></>}
    </div></main>
  )
}
