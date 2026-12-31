import type { Metadata } from 'next'
import './home.css'
import { Ads } from '@/components/ads'
import { Cta } from '@/components/cta'
import { listed } from '@/components/describe'
import { X } from '@/components/logo'
import { Later } from '@/components/later'
import { Peek } from '@/components/peek'
import { Plans } from '@/components/plans'
import { Questions } from '@/components/questions'
import { Reviews } from '@/components/reviews'
import { Show } from '@/components/show'
import { Sticky } from '@/components/sticky'
import { Stroke } from '@/components/strike'
import { currentUser, offers, requireOverview } from '@/lib/api'
import { brand } from '@/lib/brand'
import { homeFaq } from '@/lib/faq'
import { heroes, heroFor } from '@/lib/hero'
import { pixelId } from '@/lib/meta'
import { dollars, plans, trialDays } from '@/lib/plans'
import { page } from '@/lib/seo'
import { siteUrl } from '@/lib/site'
import { billingOpen } from '@/lib/stripe'

export const metadata: Metadata = { ...page(brand.title, brand.description, '/'), title: { absolute: brand.title } }

const annual = plans.find((p) => p.id === 'annual')!
const cost = `US${dollars(annual.cents / annual.months!)}/month`
/** *Words between stars* are struck out. They stay readable, to people and to screen readers. */
const line = (text: string) => text.split('*').map((t, i) => i % 2 ? <span className="struck" key={i}>{t}<Stroke /></span> : t)
const compare = [
  ['You know the passcode', 'It’s random. We hold it, encrypted'],
  ['You can change the restrictions any time', 'To stop early, you ask and wait 72 hours'],
  ['You have to resist the urge yourself', 'The block is on 24/7 until your date'],
]
const unseen = ['We can’t see your screen.', 'We don’t see your browsing history.', 'We don’t see which websites you try to visit.', 'We don’t need your everyday Apple password.']
export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string; utm_content?: string }> }) {
  const { deleted, utm_content } = await searchParams
  const [user, { lockdown }] = await Promise.all([currentUser(), offers()])
  const account = user ? (await requireOverview('/')).account : null
  const open = lockdown.length > 0, works = open ? listed(lockdown) : null
  return (
    <main id="main" className="flush home">
      <section className="open"><div className="wrap">
        {deleted && <p className="note" role="status">Your account and devices were deleted.</p>}
        <div className="pitch">
          <p className="what">Porn blocker for iPhone</p>
          <h1>{heroes[heroFor(utm_content)].map(([text, wide, size = 1]) => <span key={text} style={{ fontStretch: wide + '%', fontSize: size + 'em' }}>{line(text)} </span>)}</h1>
          <p className="lead">It’s easy to turn off a blocker when you know the passcode. {brand.name} holds yours for you.</p>
          <Cta at="hero" />
          {billingOpen() && open ? <p className="from"><b>Free for {trialDays} days.</b> Then from {cost}, billed annually at US{dollars(annual.cents)}.</p> : <p className="from">Not on sale yet. You can <a href="/demo">try the demo</a>.</p>}
          <ul className="ticks"><li>24/7 protection</li><li>Nothing to install</li><li>Cancel any time</li></ul>
          <p className="works">{works ? `Works on ${works}.` : 'New lockdowns aren’t open yet.'}</p>
        </div>
        <Show />
      </div></section>

      <section className="turn" id="why" aria-labelledby="why-h"><div className="wrap">
        <div className="stack"><h2 id="why-h">“Can’t I just turn it off?”</h2>
          <p className="lead">That’s the problem {brand.name} was built to solve. Your iPhone does the blocking. We hold the passcode needed to change it.</p></div>
        <table><thead><tr><th scope="col">Screen Time on your own</th><th scope="col">With {brand.name}</th></tr></thead>
          <tbody>{compare.map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody></table>
        <div className="stack"><Cta at="why" /><p>It’s harder to get around, not impossible. <a href="/guides/limits">See every way around it</a></p></div>
      </div></section>

      <section className="how" id="how" aria-labelledby="how-h"><div className="wrap">
        <h2 id="how-h">Set it up once.<br />Let it do its job.</h2>
        <ol className="steps">
          <li><h3>Choose your commitment</h3><p>Decide how long the block stays locked. We suggest 7 days to start.</p></li>
          <li><h3>Follow the setup</h3><p>We guide you through your iPhone’s settings, and a voice helps you set a random passcode.</p></li>
          <li><h3>Leave the passcode with us</h3><p>You get it back on the date you chose.</p></li>
        </ol>
        <Peek />
        <div className="stack"><h3>Before you start</h3>
          <dl className="facts">
            <dt>Time</dt><dd>About half an hour, once.</dd>
            <dt>iPhone</dt><dd>{works ? <>{works.replace('iPhone with ', '')}. <a href="/guides/version-27">Check yours</a></> : 'New lockdowns aren’t open yet.'}</dd>
            <dt>Second Apple Account</dt><dd>Free to make. Your everyday one could reset the passcode, so you use this one and we keep its password. <a href="/guides/recovery">How it works</a></dd>
            <dt>Also blocked</dt><dd>Installing new apps and signing out of your Apple Account. Both are ways around the block.</dd>
            <dt>Not covered</dt><dd>Some sites that Apple’s filter misses, and porn inside other apps.</dd>
            <dt>Stopping early</dt><dd>Ask, then wait 72 hours. If it’s urgent, a person can open it sooner. We aren’t an emergency service.</dd>
          </dl>
          <p><a href="/demo">See every step, or try the voice</a></p></div>
      </div></section>

      <Reviews />

      <section className="know" id="trust" aria-labelledby="know-h"><div className="wrap">
        <div className="stack"><h2 id="know-h">Your browsing stays private.</h2>
          <ul>{unseen.map((t, i) => <li key={t}><X n={i} />{t}</li>)}</ul></div>
        <div className="stack">
          <p>We store your passcode and the second account’s password, both encrypted. You get them on your date. Support can’t open them. The owner of {brand.name}, who runs the database, technically could.</p>
          <details><summary>What else we store</summary><p>Your email, plan, devices, dates and messages to us, and whether you also block Reddit. Stripe handles your card, and we never see its number.</p></details>
          <p>{pixelId && <>We tell Meta about visits, sign-ups and purchases to measure our ads. <a href="/privacy#ads">Ad choices</a> · </>}<a href="/security">Security</a> · <a href="/privacy">Privacy</a></p>
        </div>
      </div></section>

      <section className="cost" id="pricing" aria-labelledby="cost-h"><div className="wrap stack">
        <h2 id="cost-h">Choose your plan.</h2>
        <Plans account={account} signedIn={!!user} level="h3" short />
      </div></section>

      <section className="asks" id="questions" aria-labelledby="faq"><div className="wrap">
        <h2 id="faq">Questions</h2>
        <div className="qa"><Questions of={homeFaq} /><p><a href="/support">More answers</a></p></div>
      </div></section>

      <section className="end" id="start" aria-labelledby="end-h"><div className="wrap">
        <h2 id="end-h"><span>Decide at 1 PM.</span> <span>Stick to it</span> <span>at 1 AM.</span></h2>
        <p className="lead">Make the decision now, while you’re thinking clearly.</p>
        <Cta at="end" />
        {billingOpen() && open && <p className="small">Free for {trialDays} days, then your plan renews until you cancel.</p>}
        <Later />
      </div></section>
      <Ads page="/" />
      <Sticky clear=".home [data-cta]:not([data-cta=sticky]), .home .tier .btn, footer" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': [
        { '@type': 'Organization', '@id': siteUrl() + '/#org', name: brand.name, url: siteUrl(), logo: siteUrl() + '/apple-icon.png' },
        { '@type': 'WebSite', name: brand.name, url: siteUrl(), description: brand.description, publisher: { '@id': siteUrl() + '/#org' } },
      ] }) }} />
    </main>
  )
}
