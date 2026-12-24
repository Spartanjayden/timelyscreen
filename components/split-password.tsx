'use client'
import { useState } from 'react'
import { join } from '@/lib/split'

/** For the split recovery password, which is no longer offered. On the end date, both halves give the password back, again only in the browser. */
export function JoinPassword({ ours }: { ours: string }) {
  const [mine, setMine] = useState('')
  const password = join(mine, ours)
  return <details><summary>Get the password for my second Apple Account</summary><div className="stack">
    <p>Type the half you kept. You need this only if you want to use or close that account.</p>
    <label className="field">Your half<input value={mine} onChange={(e) => setMine(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} /></label>
    {password && <p className="code share">{password}</p>}
  </div></details>
}
