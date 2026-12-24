'use client'
import { useEffect, useRef } from 'react'
import { loadDraft } from '@/lib/assess'

/** Picks the device chosen on the start page. The form still works without it. */
export function Prefill() {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const d = loadDraft()
    if (d) ref.current?.closest('form')?.querySelector<HTMLInputElement>(`input[name=kind][value=${CSS.escape(d.kind)}]`)?.click()
  }, [])
  return <span ref={ref} hidden />
}
