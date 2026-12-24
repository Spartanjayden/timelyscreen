'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { questions, recommend, saveDraft, type Answers, type Plan } from '@/lib/assess'
import { kindName, type Kind } from '@/lib/types'
import { DayPicker, Limits, Modes, problemWith } from './choices'
import { Problem } from './ui'

/** Nine optional questions. Answers live in this component and are gone when it closes. */
export function Assessment({ then, strict }: { then: string; strict: string[] }) {
  const router = useRouter()
  const [at, setAt] = useState(-1)
  const [a, setA] = useState<Answers>({})
  const [plan, setPlan] = useState<Plan | null>(null)
  const [error, setError] = useState('')
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (at >= 0) { window.scrollTo({ top: 0, behavior: 'instant' }); title.current?.focus() } }, [at])
  const q = questions[at]
  function go(n: number, answers = a) {
    if (n === questions.length) setPlan(recommend(answers, strict))
    setAt(n)
  }
  if (at < 0) return <div className="narrow stack">
    <h1 className="big">Let’s build your lock.</h1>
    <p>Nine quick questions, about 90 seconds. You get a setup made for how it goes for you, and you can change all of it.</p>
    <p className="note"><b>Your answers never leave this page.</b> No score, no diagnosis, nothing sent to us or to anyone else. Only the setup you end up with is kept in this browser, so it’s here after you sign up.</p>
    <div className="actions"><button className="btn" onClick={() => go(0)}>Start</button><a className="link" href={then}>Skip this, I know what I want</a></div>
  </div>
  if (q) {
    const v = a[q.key], picked = (o: string) => (Array.isArray(v) ? v.includes(o) : v === o)
    const toggle = (o: string) => setA({ ...a, [q.key]: q.many ? (picked(o) ? (v as string[]).filter((x) => x !== o) : [...((v as string[]) ?? []), o]) : o })
    const skip = () => { const { [q.key]: _, ...rest } = a; setA(rest); go(at + 1, rest) }
    return <div className="narrow stack">
      <div className="stack tight"><p className="soft small nums">Question {at + 1} of {questions.length}</p><div className="bar"><i style={{ width: `${((at + 1) / questions.length) * 100}%` }} /></div></div>
      <div className="stack tight"><h1 id="q" tabIndex={-1} ref={title}>{q.ask}</h1>{q.note && <p className="soft">{q.note}</p>}</div>
      <div className="options" role={q.many ? 'group' : 'radiogroup'} aria-labelledby="q">{q.options.map(([o, l]) => (
        <label className="option" key={o}><input type={q.many ? 'checkbox' : 'radio'} name={q.key} checked={picked(o)} onChange={() => toggle(o)} /><span><b>{l}</b></span></label>
      ))}</div>
      <div className="actions"><button className="btn" disabled={!v?.length} onClick={() => go(at + 1)}>Continue</button><button className="link" onClick={skip}>Skip</button><button className="link" onClick={() => go(at - 1)}>Back</button></div>
    </div>
  }
  if (!plan) return null
  const open = strict.some((s) => s.startsWith(plan.kind + ':'))
  const set = (p: Partial<Plan>) => { setError(''); setPlan({ ...plan, ...p }) }
  function keep() {
    const p = problemWith(plan!.restrictions)
    if (p) return setError(p)
    if (!plan!.recovery || plan!.recovery === 'skip' && !open) return setError('Choose how hard it should be to undo.')
    const { kind, restrictions, days, recovery, sites } = plan!
    if (!saveDraft({ kind, restrictions, days, recovery, sites: restrictions.sites ? sites : [] })) return setError('This browser is not letting us keep your setup, so note it down before you carry on. You can choose it all again after you sign up.')
    router.push(then)
  }
  return <div className="wrap stack wide">
    <div className="stack tight"><h1 className="big" tabIndex={-1} ref={title}>Here’s your setup.</h1><p>A starting point, not a prescription. Change anything.</p></div>
    <div className="split2">
      <div className="stack">
        <fieldset><legend>Start with</legend><div className="segment">{(['iphone', 'ipad', 'mac'] as Kind[]).map((k) => <label key={k}><input type="radio" name="kind" checked={plan.kind === k} onChange={() => set({ kind: k })} />{kindName[k]}</label>)}</div></fieldset>
        <Limits r={plan.restrictions} name={kindName[plan.kind]} onChange={(restrictions) => set({ restrictions })} sites={<p className="small">{plan.sites.length ? <>Starting with <b>{plan.sites.join(', ')}</b>. </> : null}You can add more during setup.</p>} />
        <div className="stack tight"><h2>For how long?</h2><DayPicker days={plan.days} max={365} onChange={(days) => set({ days })} />{plan.days > 30 && <p className="small soft">The monthly plan covers 30 days at a time. Longer plans cover more.</p>}</div>
        <div className="stack tight"><h2>How hard should it be to undo?</h2>
          {plan.strictClosed && !plan.recovery && <p className="note"><b>You asked for properly hard, on your own. We can’t offer that yet.</b> The two below are what we have today, so pick with that in mind. If only the hard one will do, wait for it before you pay.</p>}
          <Modes value={plan.recovery} strict={open} device={kindName[plan.kind]} onChange={(recovery) => set({ recovery })} /></div>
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
