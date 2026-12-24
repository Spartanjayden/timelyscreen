'use client'
import { useState } from 'react'
import { X } from './logo'

/** The poster keypad. Four digits are already gone; the rest go when pressed. */
export function Keys() {
  const [gone, setGone] = useState(['5', '1', '8', '0'])
  return <div className="keys">
    <p>Enter Screen Time Passcode</p>
    <div className="four" role="img" aria-label="Four digits, all crossed out">{[0, 1, 2, 3].map((n) => <X key={n} n={n} />)}</div>
    <div className="grid" role="group" aria-label="A keypad you can cross out">{[...'123456789', '', '0', ''].map((k, i) => k ? (
      <button key={i} type="button" aria-pressed={gone.includes(k)} aria-label={`Cross out ${k}`} style={{ '--i': gone.indexOf(k) } as React.CSSProperties} onClick={() => setGone(gone.includes(k) ? gone.filter((x) => x !== k) : [...gone, k])}>
        <span>{k}</span>{gone.includes(k) && <X n={+k} />}
      </button>) : <i key={i} />)}</div>
  </div>
}
