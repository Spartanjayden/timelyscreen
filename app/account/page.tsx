import { ActionForm, Password } from '@/components/forms'
import { When } from '@/components/when'
import { deleteAccount, portal, setEmail, setPassword, signOut } from '@/lib/actions'
import { currentUser, requireOverview } from '@/lib/api'
import { planName } from '@/lib/plans'
import { signsInWith } from '@/lib/social'
import { billingOpen } from '@/lib/stripe'

export const metadata = { title: { absolute: 'Account' } }
export default async function Account({ searchParams }: { searchParams: Promise<{ billing?: string }> }) {
  const { billing } = await searchParams
  const { account: a, devices } = await requireOverview('/account')
  const user = await currentUser(), ways = signsInWith(user)
  const held = devices.filter((d) => !['draft', 'configuring', 'ready_for_passcode', 'completed'].includes(d.status))
  const manage = a.customer && billingOpen()
  return (
    <main id="main"><div className="narrow stack wide">
      <div className="actions split"><h1>Account</h1><form action={signOut}><button className="btn alt small">Sign out</button></form></div>

      <section className="stack"><h2>Plan</h2>
        {billing && <p className="note warn" role="alert">Billing didn’t open. Please try again in a moment.</p>}
        <div className="stack tight">
          <p><b>{a.entitled ? planName(a.plan) : 'No active plan'}</b></p>
          {a.entitled && a.plan === 'lifetime' && !a.periodEnd && <p className="soft">Paid once. It does not renew.</p>}
          {a.periodEnd && <p className="soft">{a.status === 'past_due' ? 'Your last payment failed. Update your card to keep your plan.' : !a.entitled ? <>Ended <When at={a.periodEnd} day />.</> : a.cancelAtPeriodEnd || !a.customer ? <>Ends on <When at={a.periodEnd} day />.</> : a.status === 'trialing' ? <>Free trial until <When at={a.periodEnd} day />. Your first payment is then, unless you cancel before it.</> : <>Renews on <When at={a.periodEnd} day />.</>}</p>}
          <p className="soft small">If you cancel, you still get your passcode on its date.</p>
        </div>
        <div className="actions">{manage && <form action={portal}><button className="btn alt">Manage or cancel billing</button></form>}{(!a.entitled || a.plan !== 'lifetime') && <a className={manage ? 'link' : 'btn alt'} href="/pricing">See plans</a>}</div>
      </section>

      <section className="stack"><h2>Email</h2><p>You need this address to sign in and get your passcodes back. Keep it up to date.</p>
        <ActionForm action={setEmail} label="Change email" email={user?.email} alt /></section>
      <section className="stack"><h2>Password</h2>{ways.length > 0 && <p>You can sign in with {ways.join(' or ')}. Set a password too, in case you lose access to {ways.length > 1 ? 'them' : 'it'}.</p>}<ActionForm action={setPassword} label={ways.length ? 'Set password' : 'Change password'} alt><Password fresh label="New password" /></ActionForm></section>

      <section className="stack"><h2>Delete account</h2>
        {held.length ? <p className="note warn">We still hold a passcode for {held.map((d) => d.name).join(', ')}. Deleting your account now could lock you out of your own settings. Finish with {held.length === 1 ? 'that device' : 'those devices'} first.</p> : <>
          <p>This cancels any subscription and permanently deletes your account, devices and choices. Stripe keeps a record of your payments.</p>
          <ActionForm action={deleteAccount} label="Delete my account" danger><label className="field">Type your email address to confirm<input name="confirm" autoComplete="off" autoCapitalize="none" required /></label></ActionForm></>}
      </section>
    </div></main>
  )
}
