'use client'
import { useActionState, useEffect, useId, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { FormState } from '@/lib/actions'

type Props = { action: (s: FormState, f: FormData) => Promise<FormState>; label: string; hidden?: Record<string, string>; email?: string | true; danger?: boolean; alt?: boolean; off?: boolean; children?: React.ReactNode }
export function ActionForm({ action, label, hidden = {}, email, danger, alt, off, children }: Props) {
  const [s, run, pending] = useActionState(action, {})
  return (
    <form action={run} className="stack">
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {email && <label className="field">Email<input key={s.email} name="email" type="email" autoComplete="email" required maxLength={254} defaultValue={s.email ?? (email === true ? '' : email)} /></label>}
      {children}
      <div role="alert">{s.error && <p className="note bad">{s.error}</p>}</div>
      <div role="status">{s.notice && <p className="note">{s.notice}</p>}</div>
      <div><button className={'btn' + (danger ? ' danger' : alt ? ' alt' : '')} disabled={pending || off}>{pending ? 'One moment…' : label}</button></div>
    </form>
  )
}
export function Password({ label = 'Password', fresh }: { label?: string; fresh?: boolean }) {
  const [show, setShow] = useState(false)
  const id = useId()
  return (
    <div className="field"><label htmlFor={id}>{label}</label>
      <span style={{ display: 'flex', gap: 8 }}>
        <input id={id} aria-describedby={fresh ? id + 'h' : undefined} name="password" type={show ? 'text' : 'password'} autoComplete={fresh ? 'new-password' : 'current-password'} required minLength={fresh ? 10 : undefined} maxLength={72} />
        <button type="button" className="btn alt" aria-pressed={show} aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
      </span>
      {fresh && <small id={id + 'h'}>At least 10 characters. A few unrelated words work well.</small>}
    </div>
  )
}
/** Payment confirmation arrives from Stripe a moment after the customer does. */
export function PaymentPending() {
  const router = useRouter()
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 2500), s = setTimeout(() => setSlow(true), 45000)
    return () => { clearInterval(t); clearTimeout(s) }
  }, [router])
  return <div className="note" role="status"><p><b>{slow ? 'This is taking longer than usual' : 'Confirming your payment…'}</b></p><p>{slow ? <>Your payment may still be on its way. Please do not pay again. If nothing changes in ten minutes, <a href="/support">contact us</a>.</> : 'This usually takes a few seconds. The page updates by itself.'}</p></div>
}
