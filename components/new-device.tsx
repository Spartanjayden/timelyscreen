'use client'
import { useEffect, useState } from 'react'
import { addDevice } from '@/lib/actions'
import { loadDraft } from '@/lib/assess'
import { kindName, type Kind, type Os } from '@/lib/types'
import { closedFor } from './describe'
import { ActionForm } from './forms'

/** Says at once when a version is not open, instead of after someone has filled everything in. */
export function NewDevice({ open, modes }: { open: string[]; modes: boolean }) {
  const [kind, setKind] = useState<Kind>('iphone')
  const [os, setOs] = useState<Os>('27')
  // The device chosen on the start page. The form still works without it.
  useEffect(() => { const d = loadDraft(); if (d) setKind(d.kind) }, [])
  const closed = !modes && !open.includes(`${kind}:${os}`)
  return <ActionForm action={addDevice} label="Continue" off={closed}>
    <fieldset><legend>Device</legend><div className="segment">
      {(['iphone', 'ipad', 'mac'] as const).map((k) => <label key={k}><input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} />{kindName[k]}</label>)}
    </div></fieldset>
    <fieldset><legend>Software version</legend><div className="segment">
      {([['27', '27 or later'], ['26', '26 or earlier']] as const).map(([v, l]) => <label key={v}><input type="radio" name="os" value={v} checked={os === v} onChange={() => setOs(v)} />{l}</label>)}
    </div><p className="soft small" style={{ marginTop: 10 }}>Look in Settings, General, About. On a Mac, choose the Apple menu, then About This Mac. You can change this later.</p></fieldset>
    {closed && <p className="note warn" role="status"><b>Not available yet.</b> {closedFor(kindName[kind], os)}</p>}
    {!closed && !modes && <SecondAccountNote />}
    <label className="field">Name<input name="name" required maxLength={48} placeholder="My iPhone" autoComplete="off" /><small>So you can tell your devices apart.</small></label>
  </ActionForm>
}
/** Said before anyone pays or starts, because not everyone will want to do it. */
export const SecondAccountNote = () => <div className="note stack tight">
  <p><b>You’ll create a second Apple Account.</b> Your device needs an account that can reset the passcode. If that were your everyday one, you could undo everything in a minute. So you make another, used for nothing else, and we keep its password until your date.</p>
  <p className="small">It’s free, and takes about five minutes. You need an email address that isn’t an Apple Account yet. Your everyday account stays signed in, and we never ask for its password.</p>
</div>
