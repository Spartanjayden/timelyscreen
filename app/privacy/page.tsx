export const metadata = { title: 'Privacy' }
export default function Privacy() {
  return (
    <main id="main"><article className="narrow prose">
      <h1>Privacy</h1><p className="soft">Effective December 23, 2026</p>
      <p>We collect what we need to hold your passcode and run your account. There is no advertising, no analytics and no tracking on this site.</p>
      <h2>What we store</h2><ul>
        <li>Your email address, and a protected form of your password.</li>
        <li>For each device: the name you give it, its type and software version, which kinds of limits you chose, your dates and where you are in setup.</li>
        <li>Each passcode, encrypted. It is deleted seven days after you tell us you have finished with it, or when you remove the device after that.</li>
        <li>A record of when each commitment moved from one step to the next.</li>
        <li>Messages you send to us.</li>
        <li>Your plan and its dates, with the customer number from Stripe.</li></ul>
      <h2>What we never receive</h2><ul>
        <li>Your Apple Account email or password, or those of anyone who helps you.</li>
        <li>The websites you choose to block. That list stays in your browser and is cleared when your commitment starts.</li>
        <li>What you do on your device. We have no access to it.</li>
        <li>Your card number. Stripe handles that.</li></ul>
      <h2>Who helps us run it</h2><p>Supabase stores account data, in Canada. Vercel hosts the website. Stripe takes payments. Each handles data only to provide that service.</p>
      <h2>Cookies</h2><p>We use cookies only to keep you signed in.</p>
      <h2>Your choices</h2><p>You can change your email or delete your account from your account page. To ask for a copy of your data, <a href="/support">write to us</a>. We may need to check that the account is yours.</p>
    </article></main>
  )
}
