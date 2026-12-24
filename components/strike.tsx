'use client'
import { useEffect, useRef, useState } from 'react'

/** Marks its contents as struck once they are properly on screen. Without script, they simply are. */
export function Seen({ children, className = '', as: Tag = 'div' }: { children: React.ReactNode; className?: string; as?: 'div' | 'ol' | 'ul' | 'span' }) {
  const ref = useRef<HTMLElement>(null)
  const [state, setState] = useState('')
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const el = ref.current!
    if (el.getBoundingClientRect().top < innerHeight * .6) return
    setState(' wait')
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setState(' seen'); o.disconnect() } }, { rootMargin: '0px 0px -30% 0px' })
    o.observe(el)
    return () => o.disconnect()
  }, [])
  return <Tag ref={ref as never} className={className + state}>{children}</Tag>
}
/** A cut stroke through words. The words stay readable to people and to screen readers. */
export const Struck = ({ children }: { children: React.ReactNode }) => <s className="struck">{children}<svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 9 99 2 100 10 1 17Z" /></svg></s>
