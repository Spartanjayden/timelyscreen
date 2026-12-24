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

export const metadata: Metadata = { title: { absolute: brand.title }, alternates: { canonical: '/' } }

const night = [
  ['11:40 PM', 'Block it', 'You turn on the filter. You mean it.'],
  ['12:52 AM', 'Urge', 'It isn’t a decision. It’s just loud.'],
  ['12:53 AM', 'Type the code', 'Four digits you picked yourself.'],
  ['1:30 AM', 'Regret', 'You know this part.'],
  ['1:31 AM', 'Block it. Again.', 'Same filter. Same four digits.'],
]
const steps = [
  ['Pick what goes', 'Adult sites, certain apps, late nights. Only what gets you.'],
  ['Pick your date', 'One day to one year. If it’s your first time, go short.'],
  ['Set it up on your iPhone', 'One screen at a time, with a picture of what to tap. It’s all in Apple’s own settings.'],
  ['Enter a code by ear', 'A voice gives you sums, letters and digits you delete again. Four digits stay. You were too busy to notice which.'],
  ['We hold the code', 'Encrypted, on a timer you can’t shorten from your phone at 1 AM.'],
  ['Your date arrives', 'Take the code back, or keep going.'],
]
const goes = [
  ['Adult sites', 'Apple’s filter, in Safari and apps that use it.'],
  ['Any site you name', 'Reddit, X, whatever yours is. The whole site, not just the bad parts.'],
  ['New apps', 'No second browser at midnight.'],
  ['Time in apps', 'A daily allowance, then they close.'],
  ['Late nights', 'Hours when only calls and the apps you allow will open.'],
  ['The back door', 'Signing out of your account to get around it.'],
]
const versus = [
  ['What you install', 'Nothing', 'An app', 'Nothing'],
  ['Who knows the code', 'You do', 'Depends on the app', 'Held until your date'],
  ['Undoing it at 1 AM', 'Type the code', 'Often: switch off its permission, or delete it', 'No code to type. How hard it is depends on the mode you choose'],
  ['Sees your browsing', 'Stays on your device', 'Depends on the app', 'No'],
  ['Can it be beaten?', 'Yes, in seconds', 'Yes', 'Yes, with effort.'],
]
export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams
  const user = await currentUser()
  const account = user ? (await requireOverview('/')).account : null
  return (
    <main id="main" className="flush home">
      <section className="poster">
        <div className="wrap">
          {deleted && <p className="note" role="status">Your account and devices were deleted.</p>}
          <div className="lock">
            <h1><span className="l1">Quit <Struck>porn</Struck>.</span> <span className="l2">Lose the</span> <span className="l3">passcode.</span></h1>
            <p className="lead">Your iPhone can already block porn. The problem is you know the code. DETOXXX walks you through setting one you’re unlikely to remember, then holds it until the date you choose.</p>
            <div className="actions"><a className="btn" href="/start">Get started</a><a className="link" href="#try">Try it with a fake code</a></div>
            <p className="small dim">Nothing to install. For your own iPhone, iPad or Mac.</p>
          </div>
          <Keys />
        </div>
      </section>

      <section className="night" aria-labelledby="again"><div className="wrap">
        <h2 id="again">You’ve blocked it before.</h2>
        <Seen as="ol" className="hours">{night.map(([t, what, note], i) => (
          <li key={t}><time>{t}</time><b>{i === 2 ? <Struck>{what}</Struck> : what}</b><span>{note}</span></li>
        ))}</Seen>
        <p className="moral">You don’t need more willpower at 1 AM. You need to have decided at 1 PM.</p>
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
        <p>You pick. Calls always work, and so does everything you mark as needed: maps, bank, health, work. All of it uses Apple’s Screen Time, so there’s no app of ours on your phone.</p>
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
        <Seen as="ul" className="cut"><li><Struck>What you watched</Struck></li><li><Struck>What you blocked</Struck></li><li><Struck>Your Apple password</Struck></li></Seen>
        <div className="two">
          <div><h3>What we keep</h3><p>Your email, a nickname for each device, the kinds of limits you chose, your dates, and the code, encrypted.</p></div>
          <div><h3>What we can’t see</h3><p>Your screen, your history, your list of sites. We have no access to your device at all.</p></div>
          <div><h3>Opening a code early</h3><p>Only you can ask, through your own account. Changing your mind takes three days, a real problem goes to a person, both go on record, and the people who answer support never see a code.</p></div>
        </div>
        <p><a href="/privacy">Read the whole privacy page</a>. It’s short.</p>
      </div></section>

      <section className="asks" aria-labelledby="faq"><div className="wrap">
        <h2 id="faq">Fair questions</h2>
        <div className="qa">{[faq.slice(0, 7), faq.slice(7)].map((half, i) => <div key={i}>{half.map((x) => (
          <details key={x.q}><summary>{x.q}</summary><p>{x.a}{x.link && <> <a href={x.link[0]}>{x.link[1]}</a>.</>}</p></details>
        ))}</div>)}</div>
      </div></section>

      <section className="cost" id="pricing" aria-labelledby="cost-h"><div className="wrap stack">
        <h2 id="cost-h">Pay for time, not features.</h2>
        <Plans account={account} signedIn={!!user} level="h3" />
      </div></section>

      <section className="poster end"><div className="wrap">
        <div><h2>Start with one day.</h2><p className="lead">If it helps, make it seven.</p><div className="actions"><a className="btn" href="/start">Get started</a></div></div>
        <Marks />
      </div></section>
    </main>
  )
}
