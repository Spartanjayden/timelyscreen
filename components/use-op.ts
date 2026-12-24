'use client'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { deviceAction } from '@/lib/actions'
import type { Device, Result } from '@/lib/types'

/** Runs one device action at a time and explains failures in place. */
export function useOp(id: string) {
  const router = useRouter()
  const running = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function run<T>(fn: () => Promise<Result<T>>, refresh = true): Promise<Result<T> | null> {
    if (running.current) return null
    running.current = true; setBusy(true); setError('')
    try {
      const r = await fn()
      if (!r.ok) {
        if (r.code === 'signed_out') router.push('/login?next=' + encodeURIComponent(location.pathname))
        setError(r.message)
        // Another tab may have moved this device on. Show where it really is.
        if (['wrong_state', 'already_issued', 'not_found'].includes(r.code)) router.refresh()
      } else if (refresh) router.refresh()
      return r
    } catch {
      setError('We could not reach the server. Check your connection and try again. Nothing has been lost.')
      return null
    } finally {
      running.current = false; setBusy(false)
    }
  }
  const op = (name: Parameters<typeof deviceAction>[0], args?: object, refresh = true) => run<Device>(() => deviceAction(name, id, args), refresh)
  return { op, run, busy, error, setError, router }
}

export type Saving = 'saved' | 'saving' | 'failed'
/**
 * Saves the latest place in the guide, one request at a time. Fast taps are never dropped: whatever
 * is newest when a request finishes goes next. "Saved" is shown only after the server says so.
 */
export function usePlace(id: string) {
  const want = useRef<number | null>(null)
  const active = useRef<Promise<boolean> | null>(null)
  const [state, setState] = useState<Saving>('saved')
  const flush = useCallback((): Promise<boolean> => {
    if (active.current) return active.current
    if (want.current === null) return Promise.resolve(true)
    setState('saving')
    active.current = (async () => {
      while (want.current !== null) {
        const step = want.current
        const r = await deviceAction('progress', id, { step }).catch(() => null)
        if (!r?.ok || r.data.guideStep !== step) { setState('failed'); return false }
        if (want.current === step) want.current = null
      }
      setState('saved')
      return true
    })().finally(() => { active.current = null })
    return active.current
  }, [id])
  const save = useCallback((step: number) => { want.current = step; void flush() }, [flush])
  useEffect(() => { const again = () => void flush(); addEventListener('online', again); return () => removeEventListener('online', again) }, [flush])
  return { state, save, flush }
}
