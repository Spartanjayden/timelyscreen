'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { buildGuide } from '@/lib/guide'
import { dayCount } from '@/lib/format'
import { kindName, osName, type Device } from '@/lib/types'
import { SiteList, Version } from './choices'
import { SplitPassword } from './split-password'
import { Crumbs, DeviceScreen, Problem, Track } from './ui'
import { useOp, usePlace } from './use-op'

export function GuideRunner({ device, onEdit }: { device: Device; onEdit: () => void }) {
  const steps = useMemo(() => buildGuide(device), [device])
  const [at, setAt] = useState(Math.min(device.guideStep, steps.length - 1))
  const [done, setDone] = useState<number[]>([])
  const { op, busy, error } = useOp(device.id)
  const place = usePlace(device.id)
  const title = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } window.scrollTo({ top: 0, behavior: 'instant' }); title.current?.focus() }, [at])
  // Changing the version rebuilds the steps, so start again from the first one.
  const version = useRef(device.os)
  useEffect(() => { if (version.current !== device.os) { version.current = device.os; setAt(0); setDone([]) } }, [device.os])
  const s = steps[at]
  const last = at === steps.length - 1
  const parts = [...new Set(steps.map((x) => x.section))]
  const name = kindName[device.kind]
  function move(n: number) { setAt(n); place.save(n) }
  // The place has to land before the device moves on, or it would be refused as out of date.
  async function finish() { await place.flush(); await op('ready') }
  return (
    <div className="stack setup">
      <div className="narrow" style={{ width: 'min(980px, 100% - 40px)' }}><Track at={1} /></div>
      <div className="guide">
        <div className="stack">
          <div className="stack tight">
            <div className="strip"><span>{s.section} · part {parts.indexOf(s.section) + 1} of {parts.length}</span><span className="nums">Step {at + 1} of {steps.length}</span><Place state={place.state} retry={place.flush} /></div>
            <div className="bar" role="progressbar" aria-label="Settings completed" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={at + 1}><i style={{ width: `${((at + 1) / steps.length) * 100}%` }} /></div>
          </div>
          {at === 0 && <Screens device={device} count={steps.length} />}
          <h1 tabIndex={-1} ref={title}>{s.title}</h1>
          {s.path && <Crumbs path={s.path} />}
          {s.detail && <p>{s.detail}</p>}
          {s.why && <p className="why"><b>Why:</b> {s.why}</p>}
          {s.sites && <SiteList id={device.id} />}
          {s.solo && <SplitPassword id={device.id} saved={device.hasShare} />}
          <p className="note"><b>You should see:</b> {s.expect}</p>
          <details key={at}><summary>It looks different, or did not work</summary><ul>{s.help.map((h) => <li key={h}>{h}</li>)}<li>Still stuck? <a href="/support?topic=setup" target="_blank">Ask us for help</a>. This page stays open.</li></ul></details>
          {s.confirm && <label className="check"><input type="checkbox" checked={done.includes(at)} onChange={(e) => setDone(e.target.checked ? [...done, at] : done.filter((x) => x !== at))} /><span>{s.confirm}<br /><small className="soft">Only you can check this. We can’t see your {name}.</small></span></label>}
          <Problem>{error}</Problem>
          <div className="actions">
            <button className="btn" disabled={busy || (!!s.confirm && !done.includes(at))} onClick={() => (last ? finish() : move(at + 1))}>{last ? 'Continue to the passcode' : s.confirm ? 'Continue' : 'Done, next'}</button>
            <button className="link" onClick={() => (at ? move(at - 1) : onEdit())}>Back</button>
          </div>
          <details><summary>{device.name}: {osName(device.kind, device.os)}, {dayCount(device.days ?? 0)}</summary><div className="stack">
            <Version kind={device.kind} os={device.os} disabled={busy} onChange={(os) => op('version', { os })} />
            <p className="small soft">Changing the version starts these steps again.</p>
            <div><button className="link" onClick={onEdit}>Change my choices</button></div>
          </div></details>
        </div>
        {s.screen && <DeviceScreen screen={s.screen} kind={device.kind} />}
      </div>
    </div>
  )
}
const Place = ({ state, retry }: { state: string; retry: () => void }) => (
  <span className={'save' + (state === 'failed' ? ' bad' : '')} role="status">{state === 'saved' ? 'Saved' : state === 'saving' ? 'Saving…' : <>Not saved <button className="link" onClick={retry}>Try again</button></>}</span>
)

/** Two screens make this far easier, so say it first, and make the switch quick. */
function Screens({ device, count }: { device: Device; count: number }) {
  const [said, setSaid] = useState('')
  const name = kindName[device.kind]
  async function link() {
    const url = `${location.origin}/devices/${device.id}`
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ url })
      else { await navigator.clipboard.writeText(url); setSaid('Link copied. Open it on your other screen and sign in.') }
    } catch (e) { if ((e as Error).name !== 'AbortError') setSaid('Copying was not allowed. Sign in on your other screen, and choose this device from your list.') }
  }
  return <div className="note stack tight">
    <p><b>{count} short steps, then the passcode.</b> Set aside about 20 minutes. You can stop and come back.</p>
    {device.kind === 'mac' ? <p>You can do all of this on your Mac. Keep this window next to System Settings.</p> : <>
      <p>Read this on a different screen than your {name}, such as a computer, tablet or borrowed phone. You’ll be going back and forth between here and Settings.</p>
      <div><button className="link" onClick={link}>Send this page to another screen</button></div>
      <p role="status" className="small">{said}</p>
    </>}
  </div>
}
