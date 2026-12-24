import { notFound } from 'next/navigation'
import { recoveries } from '@/components/describe'
import { ActionForm } from '@/components/forms'
import { When } from '@/components/when'
import { operate } from '@/lib/actions'
import { currentUser } from '@/lib/api'
import { supabase } from '@/lib/supabase'
import { kindName, type Kind, type Recovery, type Ticket } from '@/lib/types'

export const metadata = { title: { absolute: 'Support desk' }, robots: { index: false } }
type Data = { mail: boolean; unsent: number; tickets: (Ticket & { email: string; member: boolean })[]; emergencies: { id: string; email: string; kind: Kind; reason: string; note?: string | null; recovery?: Recovery; requestedAt: string; releaseAt: string | null; state: string }[] }
/** For the people who answer support. The database decides who may see it, and never includes a code. */
export default async function Operator() {
  if (!(await currentUser())) notFound()
  const { data, error } = await (await supabase()).rpc('ts_operator', { op: 'overview', args: {} })
  if (error) { if (error.hint === 'not_found') notFound(); throw new Error('Support desk unavailable') }
  const d = data as Data
  return (
    <main id="main"><div className="wrap stack wide">
      <h1>Support desk</h1>
      {!d.mail && <p className="note warn">Email is not connected, so customers see replies only on their help page.</p>}
      {d.unsent > 0 && <p className="note bad">{d.unsent} {d.unsent === 1 ? 'email was' : 'emails were'} not delivered in the last week. See OPERATIONS.md.</p>}
      <section className="stack tight"><h2>Emergency requests</h2>
        {!d.emergencies.length && <p className="soft">None waiting.</p>}
        <div>{d.emergencies.map((e) => <details key={e.id}><summary>{e.reason}: {e.email}, {kindName[e.kind]}, {{ confirm: 'not confirmed yet', waiting: 'opens by itself', review: 'needs an answer', open: 'open' }[e.state]}</summary><div className="stack">
          <p>Asked <When at={e.requestedAt} />.{e.releaseAt && <> Opens <When at={e.releaseAt} />.</>}</p>
          {e.note && <p className="note">{e.note}</p>}
          {e.recovery && <p className="soft small">{e.recovery === 'second' ? 'Lockdown. Nobody else can let them in sooner than you.' : `Mode: ${recoveries[e.recovery].name}. How they could undo it: ${recoveries[e.recovery].undo}`}</p>}
          {(e.state === 'waiting' || e.state === 'review') && <ActionForm action={operate} label="Open it now" hidden={{ op: 'release', id: e.id }} danger><label className="field">Why it should open now<textarea name="body" required minLength={10} maxLength={500} style={{ minHeight: 80 }} /><small>Kept on record. The customer is told. You will not see the passcode.</small></label></ActionForm>}
        </div></details>)}</div></section>
      <section className="stack tight"><h2>Messages</h2>
        {!d.tickets.length && <p className="soft">Nothing here yet.</p>}
        <div>{d.tickets.map((t) => <details key={t.id}><summary>{t.status === 'open' ? 'Waiting' : t.status}: {t.reference}, {t.topic}, {t.email}{t.member ? '' : ' (not signed in)'}</summary><div className="stack">
          <div className="thread">{t.events.map((e, n) => <div key={n} className={e.author}><p className="small soft">{e.author}, <When at={e.at} /></p>{e.body}</div>)}</div>
          <ActionForm action={operate} label="Send reply" hidden={{ op: 'reply', id: t.id }}><label className="field">Reply<textarea name="body" required maxLength={4000} /></label></ActionForm>
          {t.status !== 'closed' && <ActionForm action={operate} label="Close" hidden={{ op: 'close', id: t.id }} alt />}
        </div></details>)}</div></section>
    </div></main>
  )
}
