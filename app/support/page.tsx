import { ActionForm } from '@/components/forms'
import { When } from '@/components/when'
import { replyToTicket, support } from '@/lib/actions'
import { api, currentUser } from '@/lib/api'
import { Questions } from '@/components/questions'
import { faq, topics as about, type Topic } from '@/lib/faq'
import type { Ticket } from '@/lib/types'
import { page } from '@/lib/seo'

export const metadata = page('Help', 'Answers about blocking porn, setup, recovery and payment, and how to contact us.', '/support')
const topics = [['setup', 'Setting up'], ['passcode', 'My passcode'], ['emergency', 'An emergency request'], ['billing', 'Payment'], ['account', 'My account'], ['other', 'Something else']]
export default async function Support({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams
  const user = await currentUser()
  const r = user ? await api<Ticket[]>('tickets') : null
  const tickets = r?.ok && Array.isArray(r.data) ? r.data : []
  return (
    <main id="main"><div className="narrow stack wide">
      <div className="stack tight"><h1>Help</h1><p><a href="#problems">Troubleshooting</a> · <a href="/guides">Guides</a> · <a href="#contact">Contact us</a></p></div>
      {tickets.length > 0 && <section className="stack tight"><h2>Your messages</h2><div>{tickets.map((t, i) => (
        <details key={t.id} open={i === 0 && t.status === 'answered'}><summary>{t.reference}: {t.status === 'open' ? 'waiting for a reply' : t.status === 'answered' ? 'we replied' : 'closed'}</summary><div className="stack">
          <div className="thread">{t.events.map((e, n) => <div key={n} className={e.author}><p className="small soft">{e.author === 'team' ? 'DETOXX' : 'You'}, <When at={e.at} /></p>{e.body}</div>)}</div>
          <ActionForm action={replyToTicket} label="Send" hidden={{ ticket: t.id }} alt><label className="field">Reply<textarea name="message" required maxLength={4000} style={{ minHeight: 90 }} /></label></ActionForm>
        </div></details>
      ))}</div></section>}
      {(Object.keys(about) as Topic[]).map((k) => <section className="stack tight" key={k}><h2>{about[k]}</h2><Questions of={faq.filter((x) => x.topic === k)} /></section>)}
      <section className="stack tight" id="problems"><h2>Troubleshooting</h2><div>
        <details><summary>My device doesn’t accept the passcode</summary><p>Open your device page and choose “It doesn’t work” under the passcode. If you restarted setup, your device may have kept an earlier one, which we show there. After several wrong tries, your device makes you wait before the next.</p></details>
        <details><summary>The voice instructions stopped partway</summary><p>Your passcode is saved. Open your device page and tell us what your device shows. You can then continue, or start again with a new passcode.</p></details>
        <details><summary>A setting isn’t where the guide says</summary><p>Check that the software version at the bottom of the guide step matches yours. Then search for the setting’s name at the top of Settings.</p></details>
        <details><summary>I need my passcode before my date</summary><p>Open your device page and choose “Get help or stop early”. You can open your passcode 72 hours later. If something is wrong, say so there, and a person can open it sooner. Older commitments show the options you agreed to.</p></details>
        <details><summary>Apple won’t let me create a second account</summary><p>Apple limits how many accounts a person or phone number can have. Try again tomorrow, or contact us below. Nothing is locked until you activate it.</p></details>
        <details><summary>I can’t sign in</summary><p>Sign in the same way you did when you joined. If you used a password, you can <a href="/forgot">reset it</a>. If you no longer have that email address, contact us below. We’ll need to check that the account is yours.</p></details>
      </div></section>
      <section className="stack" id="contact"><div className="stack tight"><h2>Contact us</h2><p className="soft">Tell us your device, its software version and what you see. Never send a passcode, an Apple Account password or a card number.</p></div>
        <ActionForm action={support} label="Send message" email={user ? undefined : true}>
          <label className="field">About<select name="topic" defaultValue={topics.some(([v]) => v === topic) ? topic : 'setup'}>{topics.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label className="field">Your message<textarea name="message" required minLength={10} maxLength={4000} /></label>
        </ActionForm></section>
    </div></main>
  )
}
