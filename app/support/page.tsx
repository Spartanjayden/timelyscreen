import { ActionForm } from '@/components/forms'
import { When } from '@/components/when'
import { replyToTicket, support } from '@/lib/actions'
import { api, currentUser } from '@/lib/api'
import { Questions } from '@/components/questions'
import { faq, topics as about, type Topic } from '@/lib/faq'
import type { Ticket } from '@/lib/types'
import { page } from '@/lib/seo'

export const metadata = page('Help', 'Answers about the lock, setting up, getting your code back and paying, and a way to write to us.', '/support')
const topics = [['setup', 'Setting up'], ['passcode', 'My passcode'], ['emergency', 'An emergency request'], ['billing', 'Payment'], ['account', 'My account'], ['other', 'Something else']]
export default async function Support({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams
  const user = await currentUser()
  const r = user ? await api<Ticket[]>('tickets') : null
  const tickets = r?.ok && Array.isArray(r.data) ? r.data : []
  return (
    <main id="main"><div className="narrow stack wide">
      <div className="stack tight"><h1>Help</h1><p><a href="#problems">Fix a problem</a>, <a href="/guides">read a guide</a> or <a href="#contact">write to us</a>.</p></div>
      {tickets.length > 0 && <section className="stack tight"><h2>Your messages</h2><div>{tickets.map((t, i) => (
        <details key={t.id} open={i === 0 && t.status === 'answered'}><summary>{t.reference}: {t.status === 'open' ? 'waiting for us' : t.status === 'answered' ? 'we replied' : 'closed'}</summary><div className="stack">
          <div className="thread">{t.events.map((e, n) => <div key={n} className={e.author}><p className="small soft">{e.author === 'team' ? 'DETOXX' : 'You'}, <When at={e.at} /></p>{e.body}</div>)}</div>
          <ActionForm action={replyToTicket} label="Send" hidden={{ ticket: t.id }} alt><label className="field">Reply<textarea name="message" required maxLength={4000} style={{ minHeight: 90 }} /></label></ActionForm>
        </div></details>
      ))}</div></section>}
      {(Object.keys(about) as Topic[]).map((k) => <section className="stack tight" key={k}><h2>{about[k]}</h2><Questions of={faq.filter((x) => x.topic === k)} /></section>)}
      <section className="stack tight" id="problems"><h2>Common problems</h2><div>
        <details><summary>My device does not accept the passcode</summary><p>Open the device from your list and choose “It does not work” under the code. If you restarted setup, your device may have kept an earlier code, and we show those too. After several wrong tries, your device makes you wait. Let that time pass first.</p></details>
        <details><summary>Something stopped halfway through the voice instructions</summary><p>Your passcode is saved. Open your device from your list, and tell us what your device shows. We will either carry on or start again with a new code.</p></details>
        <details><summary>A setting is not where the guide says</summary><p>Apple moves settings between versions. Check the software version at the bottom of the guide step first. Then use the search field at the top of Settings and type the name of the setting.</p></details>
        <details><summary>I need to get in before my date</summary><p>Calls and the apps you allowed always work. Open your device from your list and choose “Get help or stop early”. You can open your passcode three days later. If something is wrong, say so there, and a person can open it sooner. If you started before lockdowns existed, your device page shows the ways out you agreed to.</p></details>
        <details><summary>Apple won’t let me create a second account</summary><p>Apple limits how many accounts one person or phone number can have, and doesn’t publish the number. Try again tomorrow, or write to us below. Nothing is locked until you activate it.</p></details>
        <details><summary>I cannot sign in</summary><p><a href="/forgot">Reset your password</a> first. If you no longer have the email address, write to us below from an address you do have. We will need to check that the account is yours.</p></details>
      </div><p><a href="/guides">Browse all guides</a></p></section>
      <section className="stack" id="contact"><div className="stack tight"><h2>Write to us</h2><p className="soft">Tell us which device you have, its software version and what you see. You don’t need to explain anything personal. Never send a passcode, any Apple Account password or a card number.</p></div>
        <ActionForm action={support} label="Send message" email={user ? undefined : true}>
          <label className="field">About<select name="topic" defaultValue={topics.some(([v]) => v === topic) ? topic : 'setup'}>{topics.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label className="field">Your message<textarea name="message" required minLength={10} maxLength={4000} /></label>
        </ActionForm></section>
    </div></main>
  )
}
