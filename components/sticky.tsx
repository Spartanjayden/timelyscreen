'use client'
import { useEffect, useState } from 'react'
import { Cta } from './cta'

/** The main action within a thumb's reach on phones, only while none of `clear` is on screen. It stands on the ad notice, never over it. */
export function Sticky({ clear }: { clear: string }) {
  const [show, setShow] = useState(false)
  const [up, setUp] = useState(0)
  useEffect(() => {
    const seen = new Set<Element>(), notice = document.querySelector<HTMLElement>('.consent')
    const o = new IntersectionObserver((list) => { for (const e of list) seen[e.isIntersecting ? 'add' : 'delete'](e.target); setShow(!seen.size) })
    document.querySelectorAll(clear).forEach((e) => o.observe(e))
    const r = new ResizeObserver(() => setUp(notice?.offsetHeight ?? 0))
    if (notice) r.observe(notice)
    return () => { o.disconnect(); r.disconnect() }
  }, [clear])
  return <div className="sticky" hidden={!show} style={{ bottom: up }}><Cta at="sticky" /></div>
}
