'use client'
import { useEffect, useState } from 'react'

/** The main action within a thumb's reach on phones, only while none of `clear` is on screen. */
export function Sticky({ clear }: { clear: string }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const seen = new Set<Element>()
    const o = new IntersectionObserver((list) => { for (const e of list) seen[e.isIntersecting ? 'add' : 'delete'](e.target); setShow(!seen.size) })
    document.querySelectorAll(clear).forEach((e) => o.observe(e))
    return () => o.disconnect()
  }, [clear])
  return <div className="sticky" hidden={!show}><a className="btn" href="/start">Set up my lockdown</a></div>
}
