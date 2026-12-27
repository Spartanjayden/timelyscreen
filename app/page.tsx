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
import { billed, dollars, plans } from '@/lib/plans'
import { page } from '@/lib/seo'
import { siteUrl } from '@/lib/site'
import { billingOpen } from '@/lib/stripe'

export const metadata: Metadata = { ...page(brand.title, brand.description, '/'), title: { absolute: brand.title } }

const annual = plans.find((p) => p.id === 'annual')!
const blocks = [
  ['Porn sites', 'Always blocked, with Apple’s filter for adult websites.'],
  ['Reddit', 'Optional. Blocks the whole site.'],
  ['New apps', 'Always blocked, so you can’t add another browser or a VPN.'],
  ['Account changes', 'Always blocked, so you can’t sign out to get around it.'],
]
const back = [
  ['Your lockdown ends', 'Get your passcode, or extend.', 'No wait'],
  ['You want to stop early', 'Ask on your device page.', '72 hours'],
  ['You need it urgently', 'For safety, health, essential access or a fault, a person can open it sooner.', 'Up to 72 hours'],
  ['DETOXX closes', 'A sealed file you save during setup opens without us.', '2 weeks after your date'],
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
            <p className="what">Porn blocker for iPhone</p>
            <h1><span className="l1">Decide at 1 PM.</span> <span className="l2">Stick to it</span> <span className="l3">at 1 AM.</span></h1>
            <p className="lead">{brand.name} blocks porn sites with Apple’s Screen Time, and keeps the passcode until the date you choose.</p>
            <div className="actions"><a className="btn" href="/start">Get started</a><a className="link" href="#how">See how it works</a></div>
            {billingOpen() && lockdown.length > 0 && <p className="from"><b>From US{dollars(annual.cents / annual.months!)} a month.</b> {billed(annual)}. Full refund within 7 days.</p>}
            <ul className="ticks">
              <li>{lockdown.length ? `For ${listed(lockdown)}` : 'New lockdowns aren’t open yet'}</li><li>On 24 hours a day</li><li>Nothing to install</li>
            </ul>
            {!billingOpen() && <p className="small dim">Not on sale yet. You can build a setup and try the demo.</p>}
          </div>
          <Keys />
        </div>
      </section>

      <section className="how" id="how" aria-labelledby="how-h"><div className="wrap">
        <h2 id="how-h">How it works</h2>
        <ol className="steps">
          <li><h3>Turn on the block</h3><p>Choose how long it lasts. We show you which Screen Time settings to change.</p></li>
          <li><h3>Set a random passcode</h3><p>A voice guides you through it, so it’s hard to remember.</p></li>
          <li><h3>Get it back on your date</h3><p>We store it, encrypted, until your lockdown ends.</p></li>
        </ol>
        <p>Setup takes about half an hour and needs a second Apple Account, which is free. <a href="/guides/recovery">Learn why</a></p>
      </div></section>

      <section className="see" id="see" aria-labelledby="see-h"><div className="wrap">
        <div className="stack">
          <h2 id="see-h">See it in action</h2>
          <p className="small dim">An illustration. Your screens may look a little different.</p>
        </div>
        <Walkthrough />
      </div></section>

      <section id="features" aria-labelledby="features-h"><div className="wrap goes">
        <h2 id="features-h">What it blocks</h2>
        <Seen as="ul">{blocks.map(([t, d], i) => <li key={t} style={{ '--i': i } as React.CSSProperties}><b><Struck>{t}</Struck></b><span>{d}</span></li>)}</Seen>
        <p>The block is on 24 hours a day until your date. Calls and your other apps keep working. Apple’s filter misses some sites, and can’t change what apps show inside. <a href="/guides/limits">See every way around it</a></p>
      </div></section>

      <section className="try" id="try" aria-labelledby="try-h"><div className="wrap">
        <div className="stack">
          <h2 id="try-h">Try it yourself</h2>
          <p className="lead">Follow the voice to enter a made-up passcode, then see if you remember it.</p>
        </div>
        <div className="panel"><Practice quiz quick /></div>
      </div></section>

      <section className="know" id="trust" aria-labelledby="know-h"><div className="wrap">
        <div className="stack"><h2 id="know-h">Privacy</h2><p className="lead">We never see:</p></div>
        <Seen as="ul" className="cut"><li><Struck>Your screen</Struck></li><li><Struck>Your browsing history</Struck></li><li><Struck>The sites you try to open</Struck></li><li><Struck>Your everyday Apple password</Struck></li></Seen>
        <div className="two">
          <div><h3>What we store</h3><p>Your email, devices, dates and messages, and whether you also block Reddit. Your passcode and your second Apple Account’s password are encrypted.</p></div>
          <div><h3>Who can open them</h3><p>You can, on your date. Support can’t. The owner of {brand.name}, who runs the database, technically could.</p></div>
        </div>
        <p>{pixelId && <>We tell Meta about visits, sign-ups and purchases to measure our ads. <a href="/privacy#ads">Ad choices</a> · </>}<a href="/security">Security and recovery</a></p>
      </div></section>

      <section className="back" id="recovery" aria-labelledby="back-h"><div className="wrap">
        <h2 id="back-h">Getting your passcode back</h2>
        <dl>{back.map(([t, d, w]) => <div key={t}><dt>{t}</dt><dd>{d}</dd><dd className="wait-for">{w}</dd></div>)}</dl>
        <p>{brand.name} isn’t an emergency service.</p>
      </div></section>

      <section className="cost" id="pricing" aria-labelledby="cost-h"><div className="wrap stack">
        <h2 id="cost-h">Pricing</h2>
        <Plans account={account} signedIn={!!user} level="h3" />
      </div></section>

      <section className="asks" aria-labelledby="faq"><div className="wrap">
        <h2 id="faq">Frequently asked questions</h2>
        <div className="qa"><Questions of={faq.filter((x) => x.home)} /><p><a href="/support">More answers</a></p></div>
      </div></section>

      <section className="poster end"><div className="wrap">
        <div><h2>Set it up today</h2><div className="actions"><a className="btn" href="/start">Get started</a></div></div>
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
