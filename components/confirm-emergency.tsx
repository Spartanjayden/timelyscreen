'use client'
import type { Device } from '@/lib/types'
import { Problem } from './ui'
import { useOp } from './use-op'

export function ConfirmEmergency({ device, token }: { device: Device; token: string }) {
  const { op, busy, error, router } = useOp(device.id)
  const act = async (name: 'emergency_confirm' | 'emergency_cancel', args = {}) => { if ((await op(name, args, false))?.ok) router.replace('/devices/' + device.id) }
  const alone = device.exits?.helpOpensAlone !== false
  return <div className="narrow stack">
    <h1>Was this you?</h1>
    <p>Someone signed in to your account asked for early access to <b>{device.name}</b>. {alone ? 'If you confirm, you can open its passcode in 24 hours, or sooner if we agree it’s urgent.' : 'If you confirm, a person will read the request and reply.'} You can cancel at any time.</p>
    <Problem>{error}</Problem>
    <div className="actions"><button className="btn" disabled={busy} onClick={() => act('emergency_confirm', { token })}>{alone ? 'Yes, start the 24 hours' : 'Yes, send it'}</button><button className="btn alt" disabled={busy} onClick={() => act('emergency_cancel')}>Cancel the request</button></div>
    <p className="small soft">Not you? Cancel it, then <a href="/account">change your password</a>.</p>
  </div>
}
