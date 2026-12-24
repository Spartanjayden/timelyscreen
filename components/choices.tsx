'use client'
import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { dayCount, hostname, longDate } from '@/lib/format'
import { kindName, type Device, type Recovery, type Restrictions } from '@/lib/types'
import { Problem, Track } from './ui'
import { useOp } from './use-op'

export const siteKey = (id: string) => 'timelyscreen.sites.' + id
export const loadSites = (id: string): string[] => {
  try { const v = JSON.parse(localStorage.getItem(siteKey(id)) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [] } catch { return [] }
}
const saveSites = (id: string, v: string[]) => { try { v.length ? localStorage.setItem(siteKey(id), JSON.stringify(v)) : localStorage.removeItem(siteKey(id)) } catch {} }

export function SiteList({ id, onChange }: { id: string; onChange?: (n: number) => void }) {
  const [list, setList] = useState<string[]>([])
  const [text, setText] = useState('')
  const [problem, setProblem] = useState('')
  useEffect(() => setList(loadSites(id)), [id])
  const save = (next: string[]) => { setList(next); saveSites(id, next); onChange?.(next.length) }
  function add() {
    const found = text.split(/[\s,]+/).filter(Boolean).map(hostname)
    if (!found.length || found.includes(null)) return setProblem('Enter an address such as example.org.')
    save([...new Set([...list, ...(found as string[])])]); setText(''); setProblem('')
  }
  return (
    <div className="stack tight">
      <div className="field"><label htmlFor={'sites' + id}>Websites to block</label>
        <span style={{ display: 'flex', gap: 8 }}>
          <input id={'sites' + id} aria-describedby={'hint' + id} value={text} inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="reddit.com" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} />
          <button type="button" className="btn alt" onClick={add}>Add</button>
        </span>
        <small id={'hint' + id}>Kept in this browser only. We never receive this list.</small>
      </div>
      {problem && <p role="alert" className="small" style={{ color: 'var(--bad)' }}>{problem}</p>}
      {list.length > 0 && <div className="segment">{list.map((s) => (
        <button key={s} type="button" className="btn alt small" aria-label={`Remove ${s}`} onClick={() => save(list.filter((x) => x !== s))}>{s}<X size={15} /></button>
      ))}</div>}
    </div>
  )
}

const presets = [1, 7, 14, 30, 90, 180, 365]
export function DayPicker({ days, max, onChange }: { days: number; max: number; onChange: (n: number) => void }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t) }, [])
  return (
    <div className="stack tight">
      <p className="bigdays nums" aria-live="polite">{dayCount(days)}</p>
      <input type="range" min={1} max={max} value={days} aria-label="Number of days" aria-valuetext={dayCount(days)} onChange={(e) => onChange(+e.target.value)} />
      <div className="segment" role="group" aria-label="Common lengths">
        {presets.filter((p) => p <= max).map((p) => <button key={p} type="button" className="btn alt small" aria-pressed={p === days} onClick={() => onChange(p)}>{dayCount(p)}</button>)}
      </div>
      <p className="soft">{now ? <>If you start now, you can get the passcode on <b>{longDate(now + days * 864e5)}</b>.</> : ' '}</p>
    </div>
  )
}

export function Choices({ device, maxDays, onDone }: { device: Device; maxDays: number; onDone?: () => void }) {
  const { op, busy, error, setError } = useOp(device.id)
  const fresh = device.status === 'draft' && !Object.keys(device.restrictions).length
  const [page, setPage] = useState(0)
  const [r, setR] = useState<Restrictions>(fresh ? { web: true, install: true } : device.restrictions)
  const [days, setDays] = useState(Math.min(device.days ?? 7, maxDays || 1))
  const [recovery, setRecovery] = useState<Recovery>(device.recovery ?? 'own')
  const [terms, setTerms] = useState(false)
  const set = (k: keyof Restrictions, v: unknown) => { setError(''); setR(({ [k]: _, ...rest }) => (v ? { ...rest, [k]: v } : rest)) }
  const go = (n: number) => { setPage(n); window.scrollTo({ top: 0 }); setTimeout(() => document.querySelector('h1')?.focus(), 0) }
  const name = kindName[device.kind]
  const box = (k: 'web' | 'install' | 'remove' | 'account', title: string, note: string) => (
    <label className="option"><input type="checkbox" checked={!!r[k]} onChange={(e) => set(k, e.target.checked)} /><span><b>{title}</b><small>{note}</small></span></label>
  )
  const quiet = r.schedule
  function next() {
    if (page === 0 && !Object.keys(r).some((k) => k !== 'sites')) return setError('Choose at least one thing to restrict.')
    if (page === 0 && quiet && quiet[0] === quiet[1]) return setError('Choose two different times for your schedule.')
    go(page + 1)
  }
  return (
    <div className="narrow setup stack">
      <Track at={0} />
      {page === 0 && <>
        <h1 tabIndex={-1}>What do you want to restrict on {device.name}?</h1>
        <p className="soft">We will show you only the settings you need. Your {name} applies them, using Apple’s own Screen Time.</p>
        <div className="options">
          {box('web', 'Adult websites', 'Turns on Apple’s filter in Safari. You can add other sites too.')}
          {r.web && <div className="nested">
            <label className="check"><input type="checkbox" checked={!!r.sites} onChange={(e) => set('sites', e.target.checked)} /><span>Also block specific websites</span></label>
            {r.sites && <SiteList id={device.id} />}
          </div>}
          {box('install', 'Installing apps', 'Stops new apps, including other browsers that avoid the filter.')}
          {box('remove', 'Deleting apps', 'Keeps apps you rely on, such as an accountability app.')}
          <label className="option"><input type="checkbox" checked={!!r.limits} onChange={(e) => set('limits', e.target.checked && 30)} /><span><b>Time in certain apps</b><small>A daily allowance for apps such as social media.</small></span></label>
          {r.limits && <div className="nested"><label className="field">Daily allowance: {r.limits} minutes<input type="range" min={5} max={180} step={5} value={r.limits} onChange={(e) => set('limits', +e.target.value)} /></label></div>}
          <label className="option"><input type="checkbox" checked={!!quiet} onChange={(e) => set('schedule', e.target.checked && ['22:00', '07:00'])} /><span><b>Hours of the day</b><small>Only calls and the apps you allow work during these hours.</small></span></label>
          {quiet && <div className="nested"><div className="pair">
            {(['From', 'Until'] as const).map((l, i) => <label className="field" key={l}>{l}<input type="time" required value={quiet[i]} onChange={(e) => e.target.value && set('schedule', i ? [quiet[0], e.target.value] : [e.target.value, quiet[1]])} /></label>)}
          </div></div>}
          {box('account', 'Changes to your Apple Account', 'Stops signing out of your account to get around limits.')}
        </div>
      </>}
      {page === 1 && <>
        <h1 tabIndex={-1}>How long do you want to commit?</h1>
        <p className="soft">We hold your passcode for this long. If this is your first time, a short commitment is a good way to learn how it feels.</p>
        <DayPicker days={days} max={maxDays} onChange={setDays} />
        {maxDays < 365 && <p className="small soft">Your plan covers up to {maxDays} days at a time. You can extend when it ends.</p>}
      </>}
      {page === 2 && <>
        <h1 tabIndex={-1}>Who should be able to reset the passcode?</h1>
        <p className="soft">After you set the passcode, Apple asks for an Apple Account that can reset it. This decides how firm your commitment is, and what happens in an emergency.</p>
        <div className="options" role="radiogroup" aria-label="Recovery">
          <label className="option"><input type="radio" name="recovery" checked={recovery === 'own'} onChange={() => setRecovery('own')} /><span><b>Me</b><small>You use your own Apple Account. You can always get back in by yourself, which also means that you could reset the passcode early.</small></span></label>
          <label className="option"><input type="radio" name="recovery" checked={recovery === 'partner'} onChange={() => setRecovery('partner')} /><span><b>Someone I trust</b><small>A partner, friend or relative types their own Apple Account into your {name}. A reset then needs them. They must be with you during setup.</small></span></label>
        </div>
        <p className="note small">Whichever you choose, the account details go only into your {name}. Never send them to us, or to anyone who asks.</p>
      </>}
      {page === 3 && <>
        <h1 tabIndex={-1}>Check your commitment</h1>
        <dl className="facts">
          <dt>Device</dt><dd>{device.name}</dd>
          <dt>Restrict</dt><dd>{[r.web && 'Adult websites', r.sites && 'Specific websites', r.install && 'Installing apps', r.remove && 'Deleting apps', r.limits && `Apps (${r.limits} minutes a day)`, quiet && `Hours (${quiet[0]} to ${quiet[1]})`, r.account && 'Account changes'].filter(Boolean).join(', ')}</dd>
          <dt>Length</dt><dd>{dayCount(days)}, starting when you finish setup</dd>
          <dt>Reset by</dt><dd>{recovery === 'own' ? 'Me, with my Apple Account' : 'Someone I trust, with theirs'}</dd>
        </dl>
        <div className="note stack tight">
          <p><b>What you are agreeing to</b></p>
          <ul>
            <li>Once started, the commitment cannot be shortened. We will not give you the passcode early.</li>
            <li>Your restrictions stay on after it ends, until you turn them off.</li>
            <li>This makes changing your mind slow, not impossible. Someone who remembers the code, or can reset it with Apple, can still get in.</li>
          </ul>
        </div>
        <label className="check"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} /><span>This is my own device, I manage it, and I agree to this commitment and the <a href="/terms" target="_blank">terms</a>.</span></label>
      </>}
      <Problem>{error}</Problem>
      <div className="actions">
        {page < 3 ? <button className="btn" onClick={next}>Continue</button>
          : <button className="btn" disabled={!terms || busy} onClick={async () => { const x = await op('configure', { days, recovery, restrictions: r, terms }); if (x?.ok) { onDone?.(); window.scrollTo({ top: 0 }) } }}>{busy ? 'Saving…' : 'Start setting up'}</button>}
        {page > 0 ? <button className="link" onClick={() => go(page - 1)}>Back</button> : <a className="link" href="/dashboard">Finish later</a>}
      </div>
    </div>
  )
}
