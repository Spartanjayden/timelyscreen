import { page } from '@/lib/seo'

export const metadata = page('Security and recovery', 'What DETOXX stores, who can open it, and every way to get your Screen Time passcode back.', '/security')
export default function Security() {
  return (
    <main id="main"><article className="narrow prose">
      <h1>Security and recovery</h1>
      <ul>
        <li><a href="#hold">What we store</a></li><li><a href="#open">Who can open it</a></li><li><a href="#account">The second Apple Account</a></li><li><a href="#recovery">Getting your passcode back</a></li><li><a href="#wrong">If DETOXX is unavailable</a></li><li><a href="#limits">Limitations</a></li>
      </ul>
      <h2 id="hold">What we store</h2>
      <p>For each lockdown, we store your Screen Time passcode and the password for your second Apple Account. Both are random and encrypted. They never appear in emails, web addresses or logs.</p>
      <p>You hear the passcode as spoken instructions while you enter it, and see the account password at two setup steps. After that, we don’t show either one until the lockdown ends.</p>
      <p>We have no software on your phone. We can’t see your screen, your browsing, the sites you try to open or whether the block is on. Our <a href="/privacy">privacy page</a> lists everything else we store.</p>
      <h2 id="open">Who can open it</h2>
      <ul>
        <li><b>You:</b> on your date, or early as described below.</li>
        <li><b>Support:</b> no. They can approve an urgent request, but they never see the passcode or password. Everything they do is logged.</li>
        <li><b>The owner of DETOXX:</b> technically, yes. Our systems hold the encryption key so that we can return your passcode, and whoever runs the database could use it. The owner uses that access only to restore a customer’s own passcode. Supabase stores the database for us.</li>
        <li><b>Someone who broke into our systems:</b> possibly. The passcode is no use without your phone, and the second account should hold nothing else.</li>
      </ul>
      <p>We don’t have an outside security certification or audit.</p>
      <h2 id="account">The second Apple Account</h2>
      <p>A Screen Time passcode can be reset with an Apple Account. With your everyday one, that takes minutes. So you create a second account in your own name, and we keep its password until your date.</p>
      <p>We never ask for your everyday Apple password, or ask you to sign out or turn off Find My. Don’t do this for anyone who claims to be us. <a href="/guides/recovery">How the second account works</a></p>
      <h2 id="recovery">Getting your passcode back</h2>
      <ul>
        <li><b>Before you activate:</b> you can stop at once.</li>
        <li><b>On your date:</b> open your device page to get the passcode and the account password, or to extend.</li>
        <li><b>If you change your mind:</b> ask on your device page. After 72 hours, you have 12 hours to open the passcode. If you cancel or miss it, you can ask again 72 hours later.</li>
        <li><b>If it’s urgent:</b> say so in the same request, for safety, health, essential access or a fault. A person reads it and can open the passcode sooner, but we can’t promise how quickly. If nobody has, you can open it after the same 72 hours.</li>
        <li><b>If you cancel or get a refund:</b> your lockdown keeps its date, and you still get your passcode. You don’t need a plan or a payment.</li>
      </ul>
      <p>Phone calls, emergency calls and your other apps keep working. In an emergency, call your local emergency number.</p>
      <h2 id="wrong">If DETOXX is unavailable</h2>
      <p><b>If our site is down,</b> the block and your passcode stay as they are. You can’t open the passcode until we’re back.</p>
      <p><b>If we close,</b> use the sealed file you saved during setup. It holds the passcode and the account password, and opens two weeks after your date without us. Nobody can open it sooner, including us. It relies on a public time service called drand.</p>
      <p><b>If both of those fail,</b> Apple can help you recover the second account, because it’s in your name. As a last resort, you would have to erase the phone and restore your own backup.</p>
      <h2 id="limits">Limitations</h2>
      <p>DETOXX makes the block slow to undo. It can’t make that impossible. You could remember the passcode, reset the second account with Apple, erase the device or use another one. See <a href="/guides/limits">every way around it</a>.</p>
      <p>Found a security problem? <a href="/support#contact">Contact us</a>. Never send us a passcode or password.</p>
    </article></main>
  )
}
