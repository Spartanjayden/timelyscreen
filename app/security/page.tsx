import { page } from '@/lib/seo'

export const metadata = page('Security and recovery', 'What DETOXX holds, who could open it, and every way to get your Screen Time passcode back.', '/security')
export default function Security() {
  return (
    <main id="main"><article className="narrow prose">
      <h1>Security and recovery</h1>
      <p>You’re trusting us with a passcode for your own phone. Here is what that means, including the parts that aren’t perfect.</p>
      <ul>
        <li><a href="#hold">What we hold</a></li><li><a href="#open">Who could open it</a></li><li><a href="#account">The second Apple Account</a></li><li><a href="#recovery">Getting your code back</a></li><li><a href="#wrong">If something goes wrong with us</a></li><li><a href="#limits">What the lock can’t do</a></li>
      </ul>
      <h2 id="hold">What we hold</h2>
      <p>Two secrets for each lockdown: your Screen Time passcode, and the password we make for your second Apple Account. Both are encrypted in our database, and neither appears in emails, web addresses or logs.</p>
      <p>Both are made at random. You hear the passcode as spoken instructions while you enter it. You see the account password at two setup steps. Once a lockdown starts, our site shows neither until it ends.</p>
      <p>We have no software on your phone. We can’t see your screen, your browsing, the sites you block or whether your limits are on. The <a href="/privacy">privacy page</a> lists everything else we store.</p>
      <h2 id="open">Who could open it</h2>
      <ul>
        <li><b>You:</b> on your date, or early in the ways below.</li>
        <li><b>Support:</b> no. They can agree to open an urgent request for you sooner, but they never see the passcode or password. Each step they take is logged.</li>
        <li><b>The owner of DETOXX:</b> technically, yes. We have to be able to give your secrets back, so our systems hold the key, and whoever administers the database could use it. They use that access only to restore a customer’s own code. Supabase stores the database for us.</li>
        <li><b>Someone who broke into our systems:</b> possibly. Your passcode is no use without your phone. The second account should hold nothing, which is why you use it for nothing else.</li>
      </ul>
      <p>We have no outside security certification or audit, so we don’t claim one.</p>
      <h2 id="account">The second Apple Account</h2>
      <p>When you set a Screen Time passcode, your phone asks which Apple Account can reset it. If that’s your everyday one, you can undo everything in minutes. So you create another, with your own real details, and we keep its password until your date.</p>
      <p>We never ask for your everyday Apple password, for you to sign out, or for you to turn off Find My. If anyone does so in our name, don’t. <a href="/guides/recovery">How the second account works</a>.</p>
      <h2 id="recovery">Getting your code back</h2>
      <ul>
        <li><b>Before you activate:</b> stop at once.</li>
        <li><b>On your date:</b> open your device page and take the passcode and the account password. You can also keep going.</li>
        <li><b>You change your mind:</b> ask on your device page. After 72 hours you have 12 hours to open the passcode. If you cancel or miss it, you can ask again 72 hours later.</li>
        <li><b>Something is wrong:</b> say so in the same request, for safety, health, essential access or a fault. A person reads it and can open the passcode sooner. We can’t promise how quickly. If nobody has, it opens after the same 72 hours.</li>
        <li><b>You cancel, or we refund you:</b> the lockdown keeps its date, and you still get your code. No plan or payment is needed.</li>
      </ul>
      <p>Phone calls, emergency calls and the apps you allowed work throughout. In an emergency, call your local emergency number. Don’t rely on us.</p>
      <h2 id="wrong">If something goes wrong with us</h2>
      <p><b>If our site is down,</b> nothing changes on your phone. Your limits and passcode stay as they are, and you can’t open the code until we’re back.</p>
      <p><b>If we were gone for good,</b> you have the sealed file you saved before the lockdown started. It holds both secrets, and opens two weeks after your date without us. It relies on a public time service called drand, so keep the file somewhere safe. Nobody can open it sooner, including us.</p>
      <p><b>If all of that failed,</b> Apple can help you recover the second account, because it’s in your name. If that failed too, you would have to erase the phone and restore your own backup.</p>
      <h2 id="limits">What the lock can’t do</h2>
      <p>It makes undoing your limits slow. It doesn’t make it impossible. You could remember the code, reset the second account with Apple, use another device or erase this one. We keep the <a href="/guides/limits">whole list</a>, and we update it.</p>
      <p>Found a problem? <a href="/support#contact">Write to us</a>. Please don’t send passcodes or passwords.</p>
    </article></main>
  )
}
