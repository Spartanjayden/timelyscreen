import { page } from '@/lib/seo'

export const metadata = page('Privacy', 'What DETOXX stores, what we never receive, and who can open a passcode. No advertising and no tracking.', '/privacy')
export default function Privacy() {
  return (
    <main id="main"><article className="narrow prose">
      <h1>Privacy</h1><p className="soft">Effective December 24, 2026</p>
      <p>We collect what we need to hold your passcode and run your account. There is no advertising, no analytics and no tracking on this site. We never share what you use DETOXX for with anyone who sells ads.</p>
      <h2>What we store</h2><ul>
        <li>Your email address, and a protected form of your password.</li>
        <li>For each device: the name you give it, its type and software version, which kinds of limits you chose, your dates and where you are in setup.</li>
        <li>Each passcode, encrypted. It is deleted seven days after you tell us you have finished with it, or when you remove the device after that.</li>
        <li>A record of when each commitment moved from one step to the next.</li>
        <li>Messages you send to us, and requests to open a passcode early. What you write in a request is deleted after 30 days.</li>
        <li>A log of when a passcode was opened, and of anything our support team did on your account.</li>
        <li>Your plan and its dates, with the customer number from Stripe.</li></ul>
      <h2>What we never receive</h2><ul>
        <li>Your Apple Account email or password, or those of anyone who helps you.</li>
        <li>The websites you choose to block. That list stays in your browser and is cleared when your commitment starts.</li>
        <li>Your answers to the setup questions. They stay on the page. Only the setup you choose is saved, and only once you add a device.</li>
        <li>What you do on your device. We have no access to it.</li>
        <li>Your card number. Stripe handles that.</li></ul>
      <h2>Who can open a passcode</h2><p>You can, on your date, or early in the ways the terms describe. The people who answer support cannot see passcodes, and every step they take is logged. Because we have to be able to give your code back, it is encrypted with a key our systems hold. That means whoever administers the database could technically decrypt one. We limit that access to the owner of the service, and use it only to restore a customer’s own code.</p>
      <h2>How long we keep things</h2><p>A passcode is deleted seven days after you finish with it. Your commitment history stays until you delete your account. Emails we have sent are removed from our queue after 30 days. Support messages stay while your account exists. Deleting your account deletes your devices, history and messages.</p>
      <h2>Who helps us run it</h2><p>Supabase stores account data, in Canada. Vercel hosts the website. Stripe takes payments. Each handles data only to provide that service.</p>
      <h2>Cookies</h2><p>We use cookies only to keep you signed in.</p>
      <h2>Your choices</h2><p>You can change your email or delete your account from your account page. To ask for a copy of your data, <a href="/support">write to us</a>. We may need to check that the account is yours.</p>
    </article></main>
  )
}
