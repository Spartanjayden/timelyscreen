import { AdButtons } from '@/components/ad-buttons'
import { adState } from '@/lib/meta'
import { page } from '@/lib/seo'
import { socialNames, socials } from '@/lib/social'

export const metadata = page('Privacy', 'What DETOXX stores, what we never receive, who can open a passcode, and your choices.', '/privacy')
export default async function Privacy() {
  const ads = await adState(), on = ads !== 'off', others = (await socials()).map((p) => socialNames[p]).join(' or ')
  return (
    <main id="main"><article className="narrow prose">
      <h1>Privacy</h1><p className="soft">Effective December 26, 2026</p>
      <p>We collect what we need to hold your passcode and run your account. {on ? <>We advertise with Meta, and tell it about visits, sign-ups and purchases unless you say no. We never tell it what you block, how you set up a device, or anything about a lockdown. <a href="#ads">What we send, and how to stop it</a>.</> : 'There is no advertising on this site. We never share what you use DETOXX for with anyone who sells ads.'}</p>
      <h2>What we store</h2><ul>
        <li>Your email address, and a protected form of your password.</li>
        {others && <li>If you sign in with {others}: the email address, name and account number they send us, and a link to your picture if they include one. We only use the email address and number. We never receive that password.</li>}
        <li>For each device: the name you give it, its type and software version, which kinds of limits you chose, your dates and where you are in setup.</li>
        <li>Each passcode, encrypted.</li>
        <li>The password we make for your second Apple Account, encrypted. You use that account only to protect your Screen Time passcode. We store its password so that we can keep it from you until your date, and give it back then. We don’t ask for the account’s email address.</li>
        <li>A sealed copy of that passcode and password, which nobody can open until two weeks after your date.</li>
        <li>A record of when each lockdown moved from one step to the next.</li>
        <li>Messages you send to us, and requests to open a passcode early. What you write in a request is deleted after 30 days.</li>
        <li>A log of when a passcode was opened, and of anything our support team did on your account.</li>
        <li>Your plan and its dates, with the customer number from Stripe.</li></ul>
      <h2>What we never receive</h2><ul>
        <li>The email or password of your everyday Apple Account, or of anyone who helps you. Never send us those.</li>
        <li>The websites you choose to block. That list stays in your browser and is cleared when your lockdown starts.</li>
        <li>Your answers to the setup questions. They stay on the page. Only the setup you choose is saved, and only once you add a device.</li>
        <li>What you do on your device. We have no access to it.</li>
        <li>Your card number. Stripe handles that.</li></ul>
      <h2>Who can open a passcode or password</h2><p>You can, on your date, or early in the ways the terms describe. The people who answer support cannot see either, and every step they take is logged. Because we have to be able to give them back, they are encrypted with a key our systems hold. That means whoever administers the database could technically decrypt them. We limit that access to the owner of the service, and use it only to restore a customer’s own code. If someone broke into our systems, these passwords could be exposed. That is one reason the account should be used for nothing else. <a href="/security">More about security and recovery</a>.</p>
      <h2>How long we keep things</h2><p>A passcode, its sealed copy and the second account’s password are deleted seven days after you tell us you have finished, or when you remove the device. If you start again on the same device before then, we keep the last password until the next lockdown ends, because your account may still use it. Your lockdown history stays until you delete your account. Emails we have sent are removed from our queue after 30 days. Support messages stay while your account exists. Deleting your account deletes your devices, history and messages.</p>
      <h2>Who helps us run it</h2><p>Supabase stores account data, in Canada. Vercel hosts the website. Stripe takes payments. Resend delivers our emails, so it handles your address and what we write to you. Each handles data only to provide that service.{others && ` If you sign in with ${others}, they know that you use DETOXX.`}</p>
      {on && <><h2 id="ads">Ads and Meta</h2>
        <p>We use Meta’s pixel and its Conversions API to learn which ads on Facebook and Instagram bring people here. Meta can connect this to your account there, and may use it for its own purposes, such as choosing the ads you see. That means Meta can learn that you visited, joined or paid for DETOXX.</p>
        <p><b>What we send:</b> that you opened the home, demo, pricing, setup or sign-up page, created an account, started a checkout or paid, with the plan and the amount. Also your IP address, browser type and Meta’s cookie or ad click number. When you join or pay, we add your email address, our number for your account and your country in a scrambled form that Meta can match with its own records.</p>
        <p><b>What we never send:</b> your setup answers, what you block, your devices, anything about a lockdown, early requests or messages to us. Meta’s script never loads on the setup or sign-up pages, or on any page you see after signing in, apart from the home, demo and pricing pages.</p>
        <p><b>Your choice:</b> where the law asks for it, we do nothing until you allow it. Elsewhere it is on until you say no here, and we follow your browser’s Global Privacy Control signal. Saying no stops it in this browser from now on, and removes Meta’s cookies.{ads === 'ask' ? ' You have not chosen yet.' : <> For this browser it is now <b>{ads === 'yes' ? 'on' : 'off'}</b>.</>}</p>
        <AdButtons now={ads === 'yes' || ads === 'no' ? ads : undefined} /></>}
      <h2 id="visits">Counting visits</h2><p>We use Vercel Web Analytics to count visits to our public pages. It records the page, the site or public page you came from, your country, and your type of device, system and browser. It uses no cookies. Vercel tells visits apart with a code made from the request, which it discards within 24 hours, so we can’t recognise you from one day to the next. It doesn’t run on the sign-in, help, account or device pages.</p>
      <h2>Cookies</h2><p>{on ? 'We use cookies to keep you signed in, to remember a plan you chose while you confirm your email, and to remember your choice about ads. If ads measurement is on, Meta’s script also sets two, called _fbp and _fbc, which last 90 days.' : 'We use cookies only to keep you signed in, and to remember a plan you chose while you confirm your email.'}</p>
      <h2>Your choices</h2><p>You can change your email or delete your account from your account page. To ask for a copy of your data, <a href="/support">write to us</a>. We may need to check that the account is yours.</p>
    </article></main>
  )
}
