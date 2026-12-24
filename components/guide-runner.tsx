'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { buildGuide } from '@/lib/guide'
import type { Device } from '@/lib/types'
import { SiteList } from './choices'
import { Crumbs, DeviceScreen, Problem, Track } from './ui'
import { useOp } from './use-op'

export function GuideRunner({ device, onEdit }: { device: Device; onEdit: () => void }) {
  const steps = useMemo(() => buildGuide(device), [device])
  const [at, setAt] = useState(Math.min(device.guideStep, steps.length - 1))
  const [done, setDone] = useState<number[]>([])
  const { op, busy, error } = useOp(device.id)
  const title = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } window.scrollTo({ top: 0 }); title.current?.focus() }, [at])
  const s = steps[at]
  const last = at === steps.length - 1
  const parts = [...new Set(steps.map((x) => x.section))]
  function move(n: number) {
    setAt(n)
    // Saving the place is a convenience. If it fails, setup carries on.
    void op('progress', { step: n }, false)
  }
  return (
    <div className="stack setup">
      <div className="narrow" style={{ width: 'min(960px, 100% - 40px)' }}><Track at={1} /></div>
      <div className="guide">
        <div className="stack">
          <div className="stack tight">
            <p className="soft small">{s.section} · part {parts.indexOf(s.section) + 1} of {parts.length}</p>
            <div className="bar" role="progressbar" aria-label="Settings completed" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={at + 1}><i style={{ width: `${((at + 1) / steps.length) * 100}%` }} /></div>
          </div>
          <h1 tabIndex={-1} ref={title}>{s.title}</h1>
          {s.path && <Crumbs path={s.path} />}
          {s.detail && <p>{s.detail}</p>}
          {s.sites && <SiteList id={device.id} />}
          <p className="note"><b>You should see:</b> {s.expect}</p>
          <details key={at}><summary>It looks different, or did not work</summary><ul>{s.help.map((h) => <li key={h}>{h}</li>)}<li>Still stuck? <a href="/support" target="_blank">Ask us for help</a>. Your place is saved.</li></ul></details>
          {s.confirm && <label className="check"><input type="checkbox" checked={done.includes(at)} onChange={(e) => setDone(e.target.checked ? [...done, at] : done.filter((x) => x !== at))} /><span>{s.confirm}<br /><small className="soft">Only you can check this. TimelyScreen cannot see your {device.kind === 'mac' ? 'Mac' : 'device'}.</small></span></label>}
          <Problem>{last && error}</Problem>
          <div className="actions">
            <button className="btn" disabled={busy && last || (!!s.confirm && !done.includes(at))} onClick={() => (last ? op('ready') : move(at + 1))}>{last ? 'Continue to the passcode' : s.confirm ? 'Continue' : 'Done, next'}</button>
            <button className="link" onClick={() => (at ? move(at - 1) : onEdit())}>Back</button>
            <button className="link" onClick={onEdit} hidden={!at}>Change my choices</button>
          </div>
        </div>
        {s.screen && <DeviceScreen screen={s.screen} kind={device.kind} />}
      </div>
    </div>
  )
}
