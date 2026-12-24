'use client'
import { useEffect, useState } from 'react'
import { deviceAction } from '@/lib/actions'
import { join, make } from '@/lib/split'
import { Problem } from './ui'

const key = (id: string) => 'detoxxx.solo.' + id
/** This tab only, and only until the commitment starts: Apple asks for the password twice. */
const read = (id: string) => { try { return sessionStorage.getItem(key(id)) } catch { return null } }
export const forgetPassword = (id: string) => { try { sessionStorage.removeItem(key(id)) } catch {} }

/** Made here, split here. Our half is sent; the password and the owner's half never are. */
export function SplitPassword({ id, saved }: { id: string; saved: boolean }) {
  const [password, setPassword] = useState('')
  const [mine, setMine] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { setPassword(read(id) ?? '') }, [id])
  async function create() {
    setBusy(true); setError('')
    const p = make()
    const r = await deviceAction('share', id, { share: p.ours }).catch(() => null)
    setBusy(false)
    if (!r?.ok) return setError(r?.message ?? 'We could not store our half, so no password was made. Check your connection and try again.')
    try { sessionStorage.setItem(key(id), p.password) } catch {}
    setPassword(p.password); setMine(p.mine)
  }
  return <div className="stack">
    {password ? <>
      <div className="stack tight"><p><b>Password for the new Apple Account</b></p><p className="code share">{password}</p><p className="small soft">Use it now, and once more when your device asks for an Apple Account. It disappears from this page when your commitment starts. Don’t save it.</p></div>
      {mine && <div className="stack tight"><p><b>Your half. Keep this one.</b></p><p className="code share">{mine}</p><p className="small soft">Put it in your notes or a password manager. It does nothing alone. On your date we give you the other half.</p></div>}
    </> : <>
      {saved && <p className="note warn">We already hold a half from an earlier password. If you make a new one, change the password on the second account to match.</p>}
      <div><button className="btn alt" disabled={busy} onClick={create}>{busy ? 'Making it…' : 'Make a password'}</button></div>
    </>}
    <Problem>{error}</Problem>
  </div>
}
/** On the end date, both halves give the password back, again only in the browser. */
export function JoinPassword({ ours }: { ours: string }) {
  const [mine, setMine] = useState('')
  const password = join(mine, ours)
  return <details><summary>Get the password for my second Apple Account</summary><div className="stack">
    <p>Type the half you kept. You need this only if you want to use or close that account.</p>
    <label className="field">Your half<input value={mine} onChange={(e) => setMine(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} /></label>
    {password && <p className="code share">{password}</p>}
  </div></details>
}
