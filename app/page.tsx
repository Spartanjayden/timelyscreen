import { Ads } from '@/components/ads'
import type { Metadata } from 'next'
import './home.css'
import { Keys } from '@/components/keys'
import { Marks, X } from '@/components/logo'
import { Plans } from '@/components/plans'
import { Practice } from '@/components/practice'
import { Seen, Struck } from '@/components/strike'
import { currentUser, requireOverview } from '@/lib/api'
import { brand } from '@/lib/brand'
import { faq } from '@/lib/faq'
import { page } from '@/lib/seo'
import { siteUrl } from '@/lib/site'
import { billingOpen } from '@/lib/stripe'

export const metadata: Metadata = { ...page(brand.title, brand.description, '/'), title: { absolute: brand.title } }

const night = [
  ['11:40 PM', 'Set a limit', 'The phone goes down for the night.'],
  ['12:52 AM', 'One quick look', 'The screen lights up again.'],
  ['12:53 AM', 'Enter the code', 'Four familiar digits undo the limit.'],
  ['1:30 AM', 'Still scrolling', 'Half an hour, gone.'],
  ['1:31 AM', 'Set it. Again.', 'Same limit. Same four digits.'],
]
const steps = [
  ['Pick what goes', 'Adult content, social media, certain sites, late nights. Your time, your rules.'],
  ['Pick your date', 'Your first lockdown is a week at most. After that, up to a year.'],
  ['Set it up on your iPhone', 'One screen at a time, with a picture of what to tap. It’s all in Apple’s own settings. You also make a second Apple Account, so that your everyday one can’t reset the lock.'],
  ['Enter a code by ear', 'A voice gives you sums, letters and digits you delete again. Four digits stay. You were too busy to notice which.'],
  ['We hold the code', 'Encrypted, with the second account’s password, on a timer you can’t shorten from your phone at 1 AM.'],
  ['Your date arrives', 'Take the code back, or keep going.'],
]
const goes = [
  ['Social media', 'Block the site and delete the app, or cap it at a few minutes a day.'],
  ['Any site you name', 'The whole site, not just parts of it.'],
  ['Adult content', 'Apple’s built-in web filter limits access to adult websites.'],
  ['Time in apps', 'A daily allowance, then they close.'],
  ['New apps', 'No second browser at midnight.'],
  ['Late nights', 'Hours when only calls and the apps you allow will open.'],
  ['The back door', 'Signing out of your account to get around it.'],
]
const versus = [
  ['What you install', 'Nothing', 'An app', 'Nothing'],
  ['Who knows the code', 'You do', 'Depends on the app', 'Held until your date'],
  ['Undoing it at 1 AM', 'Type the code', 'Often: switch off its permission, or delete it', 'No code to type. Ask us, and wait three days'],
  ['Sees your browsing', 'Stays on your device', 'Depends on the app', 'No'],
  ['Can it be beaten?', 'Yes, in seconds', 'Yes', 'Yes, with effort.'],
]
export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams
  const user = await currentUser()
  const account = user ? (await requireOverview('/')).account : null
  return (
    <main id="main" className="flush home"><Ads page="/" />
      <section className="poster">
        <div className="wrap">
          {deleted && <p className="note" role="status">Your account and devices were deleted.</p>}
          <div className="lock">
            <h1><span className="l1">Set the limit.</span> <span className="l2">Lose the</span> <span className="l3"><Struck>passcode</Struck>.</span></h1>
            <p className="lead">Block distracting websites, limit apps and make it harder to undo your decisions. {brand.name} guides you through setting a Screen Time passcode you’re unlikely to remember, then holds it until your date.</p>
            <div className="actions"><a className="btn" href="/start">Start your detox</a><a className="link" href="#try">Try the interactive demo</a></div>
            <p className="small dim">Nothing to install. Private by design. Built for iPhone, iPad and Mac.{!billingOpen() && ' Not on sale yet: you can build a setup and try the demo.'}</p>
          </div>
          <Keys />
        </div>
      </section>

      <section className="night" aria-labelledby="again"><div className="wrap">
        <h2 id="again">Easy to set. Easy to undo.</h2>
        <Seen as="ol" className="hours">{night.map(([t, what, note], i) => (
          <li key={t}><time>{t}</time><b>{i === 2 ? <Struck>{what}</Struck> : what}</b><span>{note}</span></li>
        ))}</Seen>
        <p className="moral">Decide at 1 PM. Stick to it at 1 AM.</p>
      </div></section>

      <section className="decide" id="how" aria-labelledby="how-h"><div className="wrap">
        <div className="pin">
          <h2 id="how-h">Decide once.</h2>
          <Seen as="ol" className="month">{Array.from({ length: 30 }, (_, i) => <li key={i} style={{ '--i': i } as React.CSSProperties} aria-hidden="true">{i + 1}<X n={i} /></li>)}</Seen>
          <p className="small soft">Thirty days, crossed off. They count time, not what happened in it.</p>
        </div>
        <ol className="steps">{steps.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
      </div></section>

      <section className="goes" id="features" aria-labelledby="goes-h"><div className="wrap">
        <h2 id="goes-h">What goes</h2>
        <Seen as="ul">{goes.map(([t, d], i) => <li key={t} style={{ '--i': i } as React.CSSProperties}><b><Struck>{t}</Struck></b><span>{d}</span></li>)}</Seen>
        <p>You pick. Calls always work, and so does everything you mark as needed: maps, bank, health, work. All of it uses Apple’s Screen Time, so there’s no app of ours on your phone. Each device you add gets its own code.</p>
      </div></section>

      <section className="try" id="try" aria-labelledby="try-h"><div className="wrap">
        <div className="stack">
          <h2 id="try-h">Try to remember it.</h2>
          <p className="lead">Tap what you hear. At the end, tell us the code.</p>
          <p>Turn your sound on. Here you’ll see the words too, but the real one is spoken only, and you tap on your own device. It takes about two minutes.</p>
        </div>
        <div className="panel"><Practice quiz /></div>
      </div></section>

      <section className="versus" aria-labelledby="vs"><div className="wrap">
        <h2 id="vs">Why not just use Screen Time?</h2>
        <div className="scroll" tabIndex={0} role="region" aria-label="Comparison table"><table>
          <thead><tr><td /><th scope="col">Screen Time alone</th><th scope="col">A blocker app</th><th scope="col">{brand.name}</th></tr></thead>
          <tbody>{versus.map(([t, ...cells]) => <tr key={t}><th scope="row">{t}</th>{cells.map((c, i) => <td key={i} data-l={['Screen Time', 'Blocker app', brand.name][i]}><span>{c}{t.startsWith('Can it') && i === 2 && <> <a href="/guides/limits">We list every way</a></>}</span></td>)}</tr>)}</tbody>
        </table></div>
      </div></section>

      <section className="know" aria-labelledby="know-h"><div className="wrap">
        <h2 id="know-h">We don’t want to know.</h2>
        <Seen as="ul" className="cut"><li><Struck>What you browse</Struck></li><li><Struck>Which sites you block</Struck></li><li><Struck>Your main Apple login</Struck></li></Seen>
        <div className="two">
          <div><h3>What we keep</h3><p>Your email, a nickname for each device, the kinds of limits you chose, your dates, and two things encrypted: the code, and the password we made for your second Apple Account.</p></div>
          <div><h3>What we can’t see</h3><p>Your screen, your history, your list of sites. We have no access to your device at all.</p></div>
          <div><h3>Opening a code early</h3><p>Only you can ask, through your own account. It takes three days, unless something is wrong and a person agrees to open it sooner. Every request goes on record, and the people who answer support never see a code.</p></div>
        </div>
        <p><a href="/privacy">Read the whole privacy page</a>. It’s short.</p>
      </div></section>

      <section className="asks" aria-labelledby="faq"><div className="wrap">
        <h2 id="faq">Fair questions</h2>
        <div className="qa">{[faq.slice(0, 8), faq.slice(8)].map((half, i) => <div key={i}>{half.map((x) => (
          <details key={x.q}><summary>{x.q}</summary><p>{x.a}{x.link && <> <a href={x.link[0]}>{x.link[1]}</a>.</>}</p></details>
        ))}</div>)}</div>
      </div></section>

      <section className="cost" id="pricing" aria-labelledby="cost-h"><div className="wrap stack">
        <h2 id="cost-h">Pay for time, not features.</h2>
        <Plans account={account} signedIn={!!user} level="h3" />
      </div></section>

      <section className="poster end"><div className="wrap">
        <div><h2>Start with one day.</h2><p className="lead">If it helps, make it seven.</p><div className="actions"><a className="btn" href="/start">Start your detox</a></div></div>
        <Marks />
      </div></section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': [
        { '@type': 'Organization', '@id': siteUrl() + '/#org', name: brand.name, url: siteUrl(), logo: siteUrl() + '/apple-icon.png' },
        { '@type': 'WebSite', name: brand.name, url: siteUrl(), description: brand.description, publisher: { '@id': siteUrl() + '/#org' } },
      ] }) }} />
    </main>
  )
}
