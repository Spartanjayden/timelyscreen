import { page } from '@/lib/seo'

export const metadata = page('Terms', 'What you ask us to do, what we do not promise, how to get out early, and how payment and cancelling work.', '/terms')
export default function Terms() {
  return (
    <main id="main"><article className="narrow prose">
      <h1>Terms of use</h1><p className="soft">Effective December 24, 2026</p>
      <h2>Who this is for</h2><p>DETOXX is for adults who set limits on devices they own and manage. You may not use it to restrict someone else’s device, or a device managed by an employer or school.</p>
      <h2>What you are asking us to do</h2><p>You ask us to create a Screen Time passcode, keep it, and not show it to you until the date you choose. We will hold to that even if you change your mind, except in the ways listed under “Getting out early”. You can extend a commitment when it ends.</p>
      <h2>What we do not promise</h2><p>Your limits are applied by Apple’s software, and by you. We cannot see or control your device. No filter blocks everything, and limits can be bypassed. DETOXX is not medical care or an emergency service.</p>
      <h2>Your part</h2><ul><li>In Standard and Accountability, set a recovery account when your device asks, and do not skip it. Only Strict skips that step.</li><li>Keep access to the email address on your account.</li><li>Keep a way to make calls and reach anything you need for safety, health and work.</li><li>Keep your own backups.</li></ul>
      <h2>Strict</h2><p>In Strict, no Apple Account is set to reset the passcode, and we hold the only copy. You check the lock and save a sealed file before it starts. If the passcode were lost before that file opens, you would have to erase the device to change its settings.</p>
      <h2>Getting out early</h2><ul><li>In the first hour, you can undo a setup mistake straight away.</li><li>If you change your mind, you can open the passcode after 72 hours, for 12 hours. If you cancel or miss it, you can ask again 72 hours later.</li><li>If something is wrong, such as safety, health, essential access or a fault, tell us what happened. We check that the request is yours and a person reviews it. The first one in a commitment opens after 24 hours if we have not answered. Later ones need our agreement.</li></ul><p>We record these requests and tell you by email when we can. Commitments you agreed to under earlier terms keep those terms. In an emergency, call your local emergency number. Do not rely on us.</p>
      <h2>Payment</h2><p>Subscriptions renew at the price shown until you cancel. You can cancel at any time from your account, and you keep access until the end of the period you paid for. Lifetime access is a single payment, for as long as DETOXX operates.</p>
      <h2 id="refunds">Refunds</h2><p>Not for you? <a href="/support?topic=billing">Write to us</a> within 7 days of your first payment and we’ll refund it in full. You don’t need to give a reason. This covers the first plan you buy, Lifetime included. Renewals and later purchases aren’t refunded, unless the law where you live says otherwise.</p><p>Your plan ends when we refund it. A commitment that is already running carries on: we keep the passcode, and you get it on your date or in the ways listed under “Getting out early”.</p>
      <h2>If your plan ends</h2><p>We keep holding any passcode you gave us to keep, and you can get it on its date without paying. If we ever close DETOXX, we will email you first and give you a way to get every passcode back.</p>
      <h2>Ending your account</h2><p>You can delete your account once we no longer hold a passcode that your device may still be using.</p>
      <h2>Liability</h2><p>To the extent the law allows, we are not liable for indirect losses, or for lost access to a device or its data. Nothing here limits rights that the law does not let us limit.</p>
      <p>Questions? <a href="/support">Write to us</a>.</p>
    </article></main>
  )
}
