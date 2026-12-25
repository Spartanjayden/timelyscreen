import type { Metadata } from 'next'
import './home.css'
import { Ads } from '@/components/ads'
import { listed } from '@/components/describe'
import { Keys } from '@/components/keys'
import { Marks } from '@/components/logo'
import { Plans } from '@/components/plans'
import { Practice } from '@/components/practice'
import { Questions } from '@/components/questions'
import { Sticky } from '@/components/sticky'
import { Seen, Struck } from '@/components/strike'
import { Walkthrough } from '@/components/walkthrough'
import { currentUser, offers, requireOverview } from '@/lib/api'
import { brand } from '@/lib/brand'
import { faq } from '@/lib/faq'
import { pixelId } from '@/lib/meta'
import { page } from '@/lib/seo'
import { siteUrl } from '@/lib/site'
import { billingOpen } from '@/lib/stripe'

export const metadata: Metadata = { ...page(brand.title, brand.description, '/'), title: { absolute: brand.title } }

// Answers, in order: what is it, is it for me, why would it work, can I see it, can I trust you, what if it goes wrong, what does it cost, how do I start.
const night = [
  ['11:00 PM', 'Tonight, I’m going to bed early.'],
  ['11:47 PM', 'Just five more minutes.'],
  ['11:48 PM', 'Ignore limit.'],
  ['1:36 AM', 'How did this happen again?'],
  ['8:00 AM', 'Tonight will be different.'],
]
const versus = [
  ['Who knows the passcode?', 'You do', 'Not you. We hold it until your date'],
  ['Undoing it at 1 AM', 'Tap “Ignore Limit”, or type the code', 'Ask us, then wait 72 hours'],
  ['“Forgot Passcode?”', 'Your Apple login resets it', 'Your everyday Apple login can’t'],
  ['Can it be beaten?', 'Yes, in seconds', 'Yes, with effort'],
]
const goes = [
  ['Social media', 'Block the site and delete the app, or cap it at a few minutes a day.'],
  ['Late nights', 'Hours when only calls and the apps you allow will open.'],
  ['Time in apps', 'A daily allowance, then they close.'],
  ['Any site you name', 'The whole site, not just parts of it.'],
  ['Adult content', 'Apple’s built-in web filter limits access to adult websites.'],
  ['New apps', 'No second browser at midnight.'],
]
const back = [
  ['Your date arrives', 'Open your device page and take the code, or keep going.', 'No wait'],
  ['You change your mind', 'Ask us. After the wait you have 12 hours to open the code. You can cancel at any time.', '72 hours'],
  ['Something is wrong', 'Safety, health, essential access or a fault: say so when you ask. A person reads it and can open the code sooner. We can’t promise how fast.', '72 hours at most'],
  ['You cancel, or get a refund', 'The lockdown keeps its date, and you still get the code. We never hold it back over a payment.', 'Same date'],
  ['We’re offline, or gone', 'You save a sealed file before you start. It holds the code and opens without us.', '2 weeks after your date'],
]
export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams
  const [user, { lockdown }] = await Promise.all([currentUser(), offers()])
  const account = user ? (await requireOverview('/')).account : null
  return (
    <main id="main" className="flush home">
      <section className="poster">
        <div className="wrap">
          {deleted && <p className="note" role="status">Your account and devices were deleted.</p>}
          <div className="lock">
            <h1><span className="l1">Decide at 1 PM.</span> <span className="l2">Stick to it</span> <span className="l3">at 1 AM.</span></h1>
            <p className="lead">Lock your Screen Time limits with a random passcode you’re unlikely to remember. {brand.name} holds it until the date you choose.</p>
            <div className="actions"><a className="btn" href="/start">Set up my lockdown</a><a className="link" href="#see">See how it works</a></div>
            <ul className="ticks">
              <li>Nothing to install</li><li>We never see your screen</li><li>7-day refund on your first purchase</li>
              <li>{lockdown.length ? `For ${listed(lockdown)}` : 'New lockdowns aren’t open yet'}</li>
            </ul>
            {!billingOpen() && <p className="small dim">Not on sale yet: you can build a setup and try the demo.</p>}
          </div>
          <Keys />
        </div>
      </section>

      <section className="night" aria-labelledby="again"><div className="wrap">
        <h2 id="again">Easy to set. Easier to ignore.</h2>
        <Seen as="ol" className="hours">{night.map(([t, what], i) => (
          <li key={t}><time>{t}</time><b>{i === 2 ? <Struck>{what}</Struck> : what}</b></li>
        ))}</Seen>
        <p className="moral">The loop runs on one button. Put a passcode you don’t know behind it, and tonight can be different.</p>
      </div></section>

      <section className="versus" aria-labelledby="vs"><div className="wrap">
        <h2 id="vs">Screen Time works. But you know the code.</h2>
        <table>
          <thead><tr><td /><th scope="col">On its own</th><th scope="col">With {brand.name}</th></tr></thead>
          <tbody>{versus.map(([t, alone, ours], i) => <tr key={t}><th scope="row">{t}</th><td>{alone}</td><td>{ours}{i === 3 && <>. <a href="/guides/limits">We list every way</a></>}</td></tr>)}</tbody>
        </table>
      </div></section>

      <section className="see" id="see" aria-labelledby="see-h"><div className="wrap">
        <div className="stack">
          <h2 id="see-h">It’s 1:36 AM. Try to undo it.</h2>
          <p className="small dim">An illustration with example dates. We redrew Apple’s screens, and yours may look a little different. The {brand.name} screens show what customers get.</p>
        </div>
        <Walkthrough />
      </div></section>

      <section className="try" id="try" aria-labelledby="try-h"><div className="wrap">
        <div className="stack">
          <h2 id="try-h">Think you’d remember it?</h2>
          <p className="lead">A voice gives you a made-up code, mixed in with digits you delete again. Tap along. Then tell us the four that stayed.</p>
          <p>About a minute. Best with sound, but you can read along here too.</p>
        </div>
        <div className="panel"><Practice quiz quick /></div>
      </div></section>

      <section className="how" id="how" aria-labelledby="how-h"><div className="wrap">
        <h2 id="how-h">Set the limit. Lose the <Struck>passcode</Struck>.</h2>
        <ol className="steps">
          <li><h3>Choose your limits</h3><p>Pick what goes and what stays. It all runs on Apple’s own Screen Time, and we show you what to tap.</p></li>
          <li><h3>Lock them in</h3><p>A voice walks you through setting a random passcode. We hold it, encrypted, until your date.</p></li>
          <li><h3>Give yourself time</h3><p>Your first lockdown lasts 1 to 7 days. On your date, take the code back or keep going.</p></li>
        </ol>
        <div className="goes" id="features"><h3>What can go</h3>
          <Seen as="ul">{goes.map(([t, d], i) => <li key={t} style={{ '--i': i } as React.CSSProperties}><b><Struck>{t}</Struck></b><span>{d}</span></li>)}</Seen>
          <p>Calls always work. So does everything you mark as needed: maps, bank, health, work.</p>
        </div>
      </div></section>

      <section className="know" id="trust" aria-labelledby="know-h"><div className="wrap">
        <h2 id="know-h">Your business. <span>Stays your business.</span></h2>
        <Seen as="ul" className="cut"><li><Struck>Your browsing history</Struck></li><li><Struck>Software watching your phone</Struck></li><li><Struck>An accountability partner</Struck></li><li><Struck>Your everyday Apple password</Struck></li></Seen>
        <div className="two">
          <div><h3>What we store</h3><p>Your email, a name for each device, the kinds of limits you chose, your dates, and any messages you send us. Also two secrets, encrypted: your code, and the password we make for your second Apple Account. Never the sites you block.</p></div>
          <div><h3>Who could open them</h3><p>You, on your date. Support can’t see either secret. Because we have to give them back, the owner of {brand.name}, who runs our database, technically could.</p></div>
          <div><h3>Why a second Apple Account</h3><p>Whoever can sign in to the recovery account can reset the code. So you create one that’s used for nothing else, and we keep its password until your date. You never sign in to it on your phone.</p></div>
        </div>
        <div className="stack tight">{pixelId && <p>We measure our ads with Meta. It can learn that you visited, joined or paid, never what you block or set up. <a href="/privacy#ads">Say no here</a>.</p>}
        <p><a href="/security">Read how security and recovery work</a></p></div>
      </div></section>

      <section className="back" id="recovery" aria-labelledby="back-h"><div className="wrap">
        <h2 id="back-h">What if I need my code back?</h2>
        <dl>{back.map(([t, d, w]) => <div key={t}><dt>{t}</dt><dd>{d}</dd><dd className="wait-for">{w}</dd></div>)}</dl>
        <p>Calls, emergency calls and the apps you allowed work throughout. Until you activate a lockdown, you can stop at once. {brand.name} isn’t an emergency service.</p>
      </div></section>

      <section className="cost" id="pricing" aria-labelledby="cost-h"><div className="wrap stack">
        <h2 id="cost-h">Pay for time, not features.</h2>
        <Plans account={account} signedIn={!!user} level="h3" />
      </div></section>

      <section className="asks" aria-labelledby="faq"><div className="wrap">
        <h2 id="faq">Fair questions</h2>
        <div className="qa"><Questions of={faq.filter((x) => x.home)} /><p><a href="/support">More answers in the help centre</a></p></div>
      </div></section>

      <section className="poster end"><div className="wrap">
        <div><h2>Make tonight’s decision now.</h2><p className="lead">Try one day. If it helps, make it seven.</p><div className="actions"><a className="btn" href="/start">Set up my lockdown</a></div></div>
        <Marks />
      </div></section>
      <Ads page="/" />
      <Sticky clear=".poster, #see, .panel, #pricing, footer, .consent" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': [
        { '@type': 'Organization', '@id': siteUrl() + '/#org', name: brand.name, url: siteUrl(), logo: siteUrl() + '/apple-icon.png' },
        { '@type': 'WebSite', name: brand.name, url: siteUrl(), description: brand.description, publisher: { '@id': siteUrl() + '/#org' } },
      ] }) }} />
    </main>
  )
}
