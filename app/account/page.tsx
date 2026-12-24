import { ActionForm, Password } from '@/components/forms'
import { When } from '@/components/when'
import { deleteAccount, portal, setEmail, setPassword, signOut } from '@/lib/actions'
import { currentUser, requireOverview } from '@/lib/api'
import { planName } from '@/lib/plans'
import { billingOpen } from '@/lib/stripe'

export const metadata = { title: { absolute: 'Account' } }
export default async function Account({ searchParams }: { searchParams: Promise<{ billing?: string }> }) {
  const { billing } = await searchParams
  const { account: a, devices } = await requireOverview('/account')
  const user = await currentUser()
  const held = devices.filter((d) => !['draft', 'configuring', 'ready_for_passcode', 'completed'].includes(d.status))
  const manage = a.customer && billingOpen()
  return (
    <main id="main"><div className="narrow stack wide">
      <div className="actions split"><h1>Account</h1><form action={signOut}><button className="btn alt small">Sign out</button></form></div>

      <section className="stack"><h2>Plan</h2>
        {billing && <p className="note warn" role="alert">Billing could not be opened just now. Please try again in a moment.</p>}
        <div className="stack tight">
          <p><b>{a.entitled ? planName(a.plan) : 'No active plan'}</b></p>
          {a.entitled && a.plan === 'lifetime' && !a.periodEnd && <p className="soft">Paid once. It does not renew.</p>}
          {a.periodEnd && <p className="soft">{a.status === 'past_due' ? 'Your last payment failed. We are trying again. Update your card to keep your plan.' : !a.entitled ? <>Ended <When at={a.periodEnd} day />.</> : a.cancelAtPeriodEnd || !a.customer ? <>Ends on <When at={a.periodEnd} day />.</> : <>Renews on <When at={a.periodEnd} day />.</>}</p>}
          <p className="soft small">Cancelling never affects a passcode we hold. You can still get it on its date.</p>
        </div>
        <div className="actions">{manage && <form action={portal}><button className="btn alt">Manage or cancel billing</button></form>}{(!a.entitled || a.plan !== 'lifetime') && <a className={manage ? 'link' : 'btn alt'} href="/pricing">See plans</a>}</div>
      </section>

      <section className="stack"><h2>Email</h2><p>Your passcodes are tied to this account. Keep the address up to date, so that you never lose access.</p>
        <ActionForm action={setEmail} label="Change email" email={user?.email} alt /></section>
      <section className="stack"><h2>Password</h2><ActionForm action={setPassword} label="Change password" alt><Password fresh label="New password" /></ActionForm></section>

      <section className="stack"><h2>Delete account</h2>
        {held.length ? <p className="note warn">We still hold a passcode for {held.map((d) => d.name).join(', ')}. If we deleted your account now, you could be locked out of your own settings. Finish with {held.length === 1 ? 'that device' : 'those devices'} first.</p> : <>
          <p>This cancels any subscription and permanently deletes your account, devices and saved choices. We keep only a record of payments, through Stripe.</p>
          <ActionForm action={deleteAccount} label="Delete my account" danger><label className="field">Type your email address to confirm<input name="confirm" autoComplete="off" autoCapitalize="none" required /></label></ActionForm></>}
      </section>
    </div></main>
  )
}
