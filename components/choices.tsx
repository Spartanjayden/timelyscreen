'use client'
import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { clearDraft, loadDraft } from '@/lib/draft'
import { dayCount, hostname, longDate } from '@/lib/format'
import { kindName, type Device, type Os, type Recovery, type Restrictions } from '@/lib/types'
import { listOf, recoveries, strictClosed } from './describe'
import { Problem, Track } from './ui'
import { useOp } from './use-op'

const siteKey = (id: string) => 'detoxxx.sites.' + id
const oldKey = (id: string) => 'timelyscreen.sites.' + id
export function loadSites(id: string): string[] {
  try {
    // Lists made before the name changed move across once.
    const old = localStorage.getItem(oldKey(id))
    if (old) { if (!localStorage.getItem(siteKey(id))) localStorage.setItem(siteKey(id), old); localStorage.removeItem(oldKey(id)) }
    const v = JSON.parse(localStorage.getItem(siteKey(id)) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
  } catch { return [] }
}
export const saveSites = (id: string, v: string[]) => { try { v.length ? localStorage.setItem(siteKey(id), JSON.stringify(v)) : localStorage.removeItem(siteKey(id)); return true } catch { return false } }
export const forgetSites = (id: string) => { try { localStorage.removeItem(siteKey(id)); localStorage.removeItem(oldKey(id)) } catch {} }

/**
 * The list never reaches us, which also means that we cannot restore it. It can travel to another
 * screen in the part of a link after "#", which browsers do not send to any server.
 */
export function SiteList({ id }: { id: string }) {
  const [list, setList] = useState<string[]>([])
  const [text, setText] = useState('')
  const [problem, setProblem] = useState('')
  const [said, setSaid] = useState('')
  const save = (next: string[]) => { setList(next); setProblem(saveSites(id, next) ? '' : 'This browser can’t save the list. Copy it before you leave this page.') }
  useEffect(() => {
    const here = loadSites(id)
    const carried = new URLSearchParams(location.hash.slice(1)).get('sites')
    if (!carried) return setList(here)
    save([...new Set([...here, ...carried.split(',').map(hostname).filter((x): x is string => !!x)])])
    history.replaceState(null, '', location.pathname + location.search)
    setSaid('Your list was copied from your other screen.')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])
  function add() {
    const found = text.split(/[\s,]+/).filter(Boolean).map(hostname)
    if (!found.length || found.includes(null)) return setProblem('Enter an address such as example.org.')
    save([...new Set([...list, ...(found as string[])])]); setText('')
  }
  async function copy(what: string, done: string) {
    try { await navigator.clipboard.writeText(what); setSaid(done) } catch { setSaid('Your browser didn’t allow copying. Select the addresses and copy them yourself.') }
  }
  return (
    <div className="stack tight">
      <p className="small" id={'hint' + id}><b>This list stays in this browser.</b> We never receive it, so we can’t restore it or show it on another device.</p>
      <div className="field"><label htmlFor={'sites' + id}>Websites to block</label>
        <span style={{ display: 'flex', gap: 8 }}>
          <input id={'sites' + id} aria-describedby={'hint' + id} value={text} inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="reddit.com" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} />
          <button type="button" className="btn alt" onClick={add}>Add</button>
        </span>
      </div>
      {problem && <p role="alert" className="small" style={{ color: 'var(--bad)' }}>{problem}</p>}
      {list.length > 0 && <>
        <div className="segment">{list.map((s) => (
          <button key={s} type="button" className="btn alt small" aria-label={`Remove ${s}`} onClick={() => save(list.filter((x) => x !== s))}>{s}<X size={15} /></button>
        ))}</div>
        <div className="actions"><button type="button" className="link small" onClick={() => copy(list.join('\n'), 'List copied.')}>Copy the list</button><button type="button" className="link small" onClick={() => copy(`${location.origin}/devices/${id}#sites=${encodeURIComponent(list.join(','))}`, 'Link copied. Open it on your other screen. The list is inside the link, so don’t share it.')}>Copy a link for my other screen</button></div>
      </>}
      <p role="status" className="small">{said}</p>
    </div>
  )
}

const lengths = [1, 7, 14, 30, 60, 90]
/** The slider stops at 90 days, where single days are still easy to hit. Any length the plan allows can be typed. */
export function DayPicker({ days, max, onChange, verb = 'start', common = lengths }: { days: number; max: number; onChange: (n: number) => void; verb?: string; common?: number[] }) {
  const [typed, setTyped] = useState<string | null>(null)
  const fits = (v: string) => Math.min(max, Math.max(1, Math.round(+v) || 1))
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t) }, [])
  return (
    <div className="stack tight">
      <p className="bigdays nums" aria-live="polite">{dayCount(days)}</p>
      <input type="range" min={1} max={Math.min(max, 90)} value={Math.min(days, 90)} aria-label="Number of days" aria-valuetext={dayCount(days)} onChange={(e) => onChange(+e.target.value)} />
      <div className="segment" role="group" aria-label="Common lengths">
        {common.filter((p) => p <= max).map((p) => <button key={p} type="button" className="btn alt small" aria-pressed={p === days} onClick={() => onChange(p)}>{dayCount(p)}</button>)}
      </div>
      <label className="field">Or type the number of days<input type="number" inputMode="numeric" min={1} max={max} step={1} style={{ maxWidth: 140 }} value={typed ?? days}
        onChange={(e) => { const v = e.target.value; setTyped(v); if (v && fits(v) === +v) onChange(+v) }}
        onBlur={() => { if (typed) onChange(fits(typed)); setTyped(null) }} /><small>From 1 to {max}.</small></label>
      <p className="soft">{now ? <>If you {verb} now, you can get the passcode on <b>{longDate(now + days * 864e5)}</b>.</> : ' '}</p>
    </div>
  )
}

export const presets: { id: string; name: string; note: string; r: Restrictions }[] = [
  { id: 'adult', name: 'Adult content', note: 'The website filter, and no new apps.', r: { web: true, install: true } },
  { id: 'social', name: 'Social media', note: '30 minutes a day, and no new apps.', r: { limits: 30, install: true } },
  { id: 'night', name: 'Late nights', note: 'Only calls and the apps you allow, 11 PM to 7 AM.', r: { schedule: ['23:00', '07:00'] } },
]
const same = (a: Restrictions, b: Restrictions) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort())

/** Changes one choice. A website list means nothing without the filter, so it goes with it. */
export function change(r: Restrictions, k: keyof Restrictions, v: unknown): Restrictions {
  const rest: Restrictions = { ...r }
  delete rest[k]
  if (k === 'web' && !v) delete rest.sites
  return v ? { ...rest, [k]: v } : rest
}
export function Limits({ r, onChange, name, sites, locked }: { /** In a lockdown, account changes are always blocked. */ locked?: boolean; r: Restrictions; onChange: (r: Restrictions) => void; name: string; sites?: React.ReactNode }) {
  const set = (k: keyof Restrictions, v: unknown) => onChange(change(r, k, v))
  const quiet = r.schedule
  const box = (k: 'web' | 'install' | 'remove' | 'account', title: string, note: string) => (
    <label className="option"><input type="checkbox" checked={!!r[k]} onChange={(e) => set(k, e.target.checked)} /><span><b>{title}</b><small>{note}</small></span></label>
  )
  return (
    <div className="options">
      {box('web', 'Adult websites', 'Uses Apple’s filter, in Safari and apps that use it.')}
      {r.web && <div className="nested">
        <label className="check"><input type="checkbox" checked={!!r.sites} onChange={(e) => set('sites', e.target.checked)} /><span>Also block specific websites, such as social media or news<br /><small className="soft">This blocks the whole site.</small></span></label>
        {r.sites && sites}
      </div>}
      {box('install', 'Installing apps', 'Includes other browsers, which could get around the filter.')}
      {box('remove', 'Deleting apps', 'Keeps the apps you rely on.')}
      <label className="option"><input type="checkbox" checked={!!r.limits} onChange={(e) => set('limits', e.target.checked && 30)} /><span><b>Time in certain apps</b><small>A daily limit for apps such as social media.</small></span></label>
      {r.limits && <div className="nested"><label className="field">Daily limit: {r.limits} minutes<input type="range" min={5} max={180} step={5} value={r.limits} onChange={(e) => set('limits', +e.target.value)} /></label></div>}
      <label className="option"><input type="checkbox" checked={!!quiet} onChange={(e) => set('schedule', e.target.checked && ['22:00', '07:00'])} /><span><b>Hours of the day</b><small>Only calls and the apps you allow work during these hours.</small></span></label>
      {quiet && <div className="nested"><div className="pair">
        {(['From', 'Until'] as const).map((l, i) => <label className="field" key={l}>{l}<input type="time" required value={quiet[i]} onChange={(e) => e.target.value && set('schedule', i ? [quiet[0], e.target.value] : [e.target.value, quiet[1]])} /></label>)}
      </div></div>}
      {locked ? <label className="option"><input type="checkbox" checked disabled /><span><b>Changes to your Apple Account</b><em>Always on</em><small>Signing out is a way around the lock, so every lockdown blocks it.</small></span></label>
        : box('account', 'Changes to your Apple Account', `Stops signing out on this ${name} to get around limits.`)}
    </div>
  )
}
export function problemWith(r: Restrictions) {
  if (!Object.keys(r).some((k) => k !== 'sites')) return 'Choose at least one thing to restrict.'
  if (r.schedule && r.schedule[0] === r.schedule[1]) return 'Choose two different times for your schedule.'
}
/** The three modes, each with how it could be undone. Strict is shown even while it is closed, with the reason. */
export function Modes({ value, onChange, strict, device }: { value: Recovery | null; onChange: (v: Recovery) => void; strict: boolean; device: string }) {
  return <div className="options" role="radiogroup" aria-label="Mode">{(['skip', 'partner', 'own'] as const).map((k) => {
    const m = recoveries[k], closed = k === 'skip' && !strict
    return <label className="option" key={k}><input type="radio" name="recovery" disabled={closed} checked={value === k} onChange={() => onChange(k)} /><span><b>{m.name}</b><em>{closed ? 'Not available yet' : m.strength}</em>
      {closed ? <small>{strictClosed(device)}</small> : <><small>{m.note}</small><small><b>How you’d undo it:</b> {m.undo}</small></>}</span></label>
  })}</div>
}
type Props = { device: Device; maxDays: number; strict?: string[]; strictFirst?: boolean; onDone?: () => void }
export function Choices({ device, maxDays, strict = [], strictFirst = true, onDone }: Props) {
  const { op, busy, error, setError } = useOp(device.id)
  const fresh = device.status === 'draft' && !Object.keys(device.restrictions).length
  const [page, setPage] = useState(0)
  const [picked, setR] = useState<Restrictions>(fresh ? presets[0].r : device.restrictions)
  const [os, setOs] = useState<Os>(device.os)
  const [wanted, setDays] = useState(Math.min(device.days ?? 7, maxDays || 1))
  const [recovery, setRecovery] = useState<Recovery | null>(device.recovery === 'solo' || device.recovery === 'second' ? null : device.recovery)
  const [terms, setTerms] = useState(false)
  const [drafted, setDrafted] = useState(false)
  useEffect(() => {
    const d = fresh ? loadDraft() : null
    if (!d) return
    setR(d.restrictions); setDays(Math.min(d.days, maxDays || 1)); setDrafted(true)
    if (d.restrictions.sites && !loadSites(device.id).length) saveSites(device.id, d.sites)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const go = (n: number) => { setError(''); setPage(n); window.scrollTo({ top: 0, behavior: 'instant' }); setTimeout(() => document.querySelector('h1')?.focus(), 0) }
  const name = kindName[device.kind]
  const open = strict.includes(`${device.kind}:${os}`), hard = recovery === 'skip'
  // What Strict needs is added on top, so choosing another mode brings the person's own choices back.
  const r: Restrictions = hard ? { ...picked, install: true, account: true } : picked
  const days = hard && strictFirst ? Math.min(wanted, 7) : wanted
  const added = [!picked.install && 'installing apps', !picked.account && 'changes to your Apple Account'].filter(Boolean).join(' and ')
  const preset = presets.find((p) => same(p.r, r))
  function next() {
    const p = page === 0 ? problemWith(r) : page === 2 && (!recovery ? 'Choose one to continue.' : hard && !open && strictClosed(name))
    if (p) return setError(p)
    go(page + 1)
  }
  async function save() {
    const x = await op('configure', { days, recovery, restrictions: r, terms, os, rules: '2' })
    if (!x?.ok) return
    if (!r.sites) forgetSites(device.id)
    clearDraft(); onDone?.(); window.scrollTo({ top: 0, behavior: 'instant' })
  }
  return (
    <div className="narrow setup stack">
      <Track at={0} />
      {page === 0 && <>
        <h1 tabIndex={-1}>What do you want to restrict on {device.name}?</h1>
        <p className="soft">{drafted ? 'We filled in the setup you built. Change anything you like.' : 'Start from one of these, or choose your own.'} We’ll show you only the settings you need. Your {name} applies them, using Apple’s own Screen Time.</p>
        <fieldset><legend>Start from</legend><div className="segment">
          {presets.map((p) => <label key={p.id}><input type="radio" name="preset" checked={preset?.id === p.id} onChange={() => { setError(''); setR(p.r) }} />{p.name}</label>)}
          <label><input type="radio" name="preset" checked={!preset} onChange={() => { setError(''); setR({}) }} />Custom</label>
        </div><p className="soft small" style={{ marginTop: 10 }}>{preset?.note ?? 'Tick what you want below.'}</p></fieldset>
        <Limits r={r} name={name} onChange={(v) => { setError(''); setR(v) }} sites={<SiteList id={device.id} />} />
        <Version kind={device.kind} os={os} onChange={setOs} />
      </>}
      {page === 1 && <>
        <h1 tabIndex={-1}>How long do you want to commit?</h1>
        <p className="soft">We hold your passcode for this long. If it’s your first time, go short. You can always extend.</p>
        <DayPicker days={days} max={maxDays} onChange={setDays} />
        {maxDays < 365 && <p className="small soft">Your plan covers up to {maxDays} days at a time. You can extend when it ends.</p>}
      </>}
      {page === 2 && <>
        <h1 tabIndex={-1}>How hard should it be to undo?</h1>
        <p className="soft">After you set the passcode, Apple asks for an Apple Account that can reset it. What you do there decides how firm your commitment is.</p>
        <Modes value={recovery} onChange={(v) => { setError(''); setRecovery(v) }} strict={open} device={name} />
        {hard && open && (added || days < wanted) && <div className="note stack tight">
          {added && <p>Strict also blocks {added}. Without that, there’s a quick way around it.</p>}
          {days < wanted && <p>Your first Strict commitment can be up to 7 days, so yours is now {dayCount(days)} instead of {dayCount(wanted)}. After one full run, you can choose any length.</p>}
        </div>}
        <p className="note small">Apple passwords only ever go into your {name}. Never send one to us, or to anyone who asks.</p>
      </>}
      {page === 3 && recovery && <>
        <h1 tabIndex={-1}>Check your commitment</h1>
        <dl className="facts">
          <dt>Device</dt><dd>{device.name}</dd>
          <dt>Restrict</dt><dd>{listOf(r)}</dd>
          <dt>Length</dt><dd>{dayCount(days)}, starting when you finish setup</dd>
          <dt>Mode</dt><dd>{recoveries[recovery].name}<br /><span className="soft">How you’d undo it: {recoveries[recovery].undo}</span></dd>
        </dl>
        <div className="note stack tight">
          <p><b>What you are agreeing to</b></p>
          <ul>
            <li>If you set something up wrong, you can undo it in the first hour.</li>
            <li>After that, if you change your mind, you wait three days for the passcode. You can cancel at any time.</li>
            <li>If something is wrong, such as safety, health or a fault, tell us. That is a separate request.</li>
            <li>Your restrictions stay on after it ends, until you turn them off.</li>
            <li>This makes changing your mind slow, not impossible. You could remember the code, erase the device or use another one.</li>
          </ul>
        </div>
        <label className="check"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} /><span>This is my own device, I manage it, and I agree to this commitment and the <a href="/terms" target="_blank">terms</a>.</span></label>
      </>}
      <Problem>{error}</Problem>
      <div className="actions">
        {page < 3 ? <button className="btn" onClick={next}>Continue</button>
          : <button className="btn" disabled={!terms || busy} onClick={save}>{busy ? 'Saving…' : 'Start setting up'}</button>}
        {page > 0 ? <button className="link" onClick={() => go(page - 1)}>Back</button> : <a className="link" href="/dashboard">Finish later</a>}
      </div>
    </div>
  )
}
export function Version({ kind, os, onChange, disabled }: { kind: Device['kind']; os: Os; onChange: (os: Os) => void; disabled?: boolean }) {
  return <fieldset disabled={disabled}><legend>Software version</legend><div className="segment">
    {([['27', '27 or later'], ['26', '26']] as const).map(([v, l]) => <label key={v}><input type="radio" name="version" checked={os === v} onChange={() => onChange(v)} />{l}</label>)}
  </div><p className="soft small" style={{ marginTop: 10 }}>{kind === 'mac' ? 'Choose the Apple menu, then About This Mac.' : 'Look in Settings, General, About.'} The setup steps depend on this.</p></fieldset>
}
