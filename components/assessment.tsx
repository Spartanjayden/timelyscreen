'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { questions, recommend, saveDraft, type Answers, type Plan } from '@/lib/assess'
import { kindName, type Kind } from '@/lib/types'
import { DayPicker, Limits, problemWith } from './choices'
import { closedFor } from './describe'
import { Problem } from './ui'

/** Six optional questions, the first of them at once. Answers live in this component and are gone when it closes. */
export function Assessment({ then, open }: { then: string; open: string[] }) {
  const router = useRouter()
  const [at, setAt] = useState(0)
  const [a, setA] = useState<Answers>({})
  const [plan, setPlan] = useState<Plan | null>(null)
  const [error, setError] = useState('')
  const title = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  useEffect(() => { if (moved.current) { window.scrollTo({ top: 0, behavior: 'instant' }); title.current?.focus() } }, [at])
  const q = questions[at]
  function go(n: number, answers = a) {
    if (n === questions.length) setPlan(recommend(answers))
    moved.current = true; setAt(n)
  }
  if (q) {
    const v = a[q.key], picked = (o: string) => (Array.isArray(v) ? v.includes(o) : v === o)
    const toggle = (o: string) => setA({ ...a, [q.key]: q.many ? (picked(o) ? (v as string[]).filter((x) => x !== o) : [...((v as string[]) ?? []), o]) : o })
    const skip = () => { const { [q.key]: _, ...rest } = a; setA(rest); go(at + 1, rest) }
    return <div className="narrow stack">
      <div className="stack tight"><p className="soft small nums">Question {at + 1} of {questions.length}</p><div className="bar"><i style={{ width: `${((at + 1) / questions.length) * 100}%` }} /></div></div>
      <div className="stack tight"><h1 id="q" tabIndex={-1} ref={title}>{q.ask}</h1>{q.note && <p className="soft">{q.note}{at === 0 && ' We’ll build a setup from it.'}</p>}</div>
      <div className="options" role={q.many ? 'group' : 'radiogroup'} aria-labelledby="q">{q.options.map(([o, l]) => (
        <label className="option" key={o}><input type={q.many ? 'checkbox' : 'radio'} name={q.key} checked={picked(o)} onChange={() => toggle(o)} /><span><b>{l}</b>{q.key === 'devices' && o !== 'other' && !open.some((v) => v.startsWith(o + ':')) && <small>Not open yet</small>}</span></label>
      ))}</div>
      <div className="actions"><button className="btn" disabled={!v?.length} onClick={() => go(at + 1)}>Continue</button>{at > 0 && <button className="link" onClick={skip}>Skip</button>}{at > 0 && <button className="link" onClick={() => go(at - 1)}>Back</button>}</div>
      {at === 0 && <div className="stack tight small"><p className="soft"><b>Your answers never leave this page.</b> Only the setup you end up with is kept, in this browser, so it’s here after you sign up.</p><p><a href={then}>Skip this, I know what I want</a></p></div>}
    </div>
  }
  if (!plan) return null
  const versions = (['27', '26'] as const).filter((v) => !open.includes(`${plan.kind}:${v}`))
  const set = (p: Partial<Plan>) => { setError(''); setPlan({ ...plan, ...p }) }
  function keep() {
    const p = problemWith(plan!.restrictions)
    if (p) return setError(p)
    const { kind, restrictions, days, sites } = plan!
    if (!saveDraft({ kind, restrictions, days, sites: restrictions.sites ? sites : [] })) return setError('This browser is not letting us keep your setup, so note it down before you carry on. You can choose it all again after you sign up.')
    router.push(then)
  }
  return <div className="wrap stack wide">
    <div className="stack tight"><h1 className="big" tabIndex={-1} ref={title}>Here’s your setup.</h1><p>A starting point. Change anything.</p></div>
    <div className="split2">
      <div className="stack">
        {versions.length > 0 && <p className="note warn" role="status"><b>{versions.length === 2 ? 'Not available yet.' : 'Check your version first.'}</b> {versions.length === 2 ? `We can’t lock the ${kindName[plan.kind]} yet. We only open a version once we’ve tested the lock on a real device. You can still build a setup, but wait before you pay.` : closedFor(kindName[plan.kind], versions[0])}</p>}
        <fieldset><legend>Start with</legend><div className="segment">{(['iphone', 'ipad', 'mac'] as Kind[]).map((k) => <label key={k}><input type="radio" name="kind" checked={plan.kind === k} onChange={() => set({ kind: k })} />{kindName[k]}</label>)}</div></fieldset>
        <Limits locked r={plan.restrictions} name={kindName[plan.kind]} onChange={(restrictions) => set({ restrictions })} sites={<p className="small">{plan.sites.length ? <>Starting with <b>{plan.sites.join(', ')}</b>. </> : null}You can add more during setup.</p>} />
        <div className="stack tight"><h2>For how long?</h2><DayPicker days={plan.days} max={365} onChange={(days) => set({ days })} />{plan.days > 30 && <p className="small soft">The monthly plan covers 30 days at a time. Longer plans cover more.</p>}{plan.days > 7 && <p className="small soft">Your first lockdown can be up to 7 days. After one full run, choose any length.</p>}</div>
      </div>
      <aside className="stack">
        <h2>Why we suggested this</h2>
        <dl className="reasons">{plan.reasons.map((x) => <div key={x.title}><dt>{x.title}</dt><dd>{x.why}</dd></div>)}</dl>
        {plan.notes.map((n) => <p key={n} className="note small">{n}</p>)}
      </aside>
    </div>
    <div className="stack tight"><Problem>{error}</Problem><div className="actions"><button className="btn" onClick={keep}>Use this setup</button><button className="link" onClick={() => go(0)}>Change my answers</button></div></div>
  </div>
}
