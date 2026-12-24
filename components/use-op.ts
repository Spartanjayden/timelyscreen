'use client'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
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
      setError('We could not reach TimelyScreen. Check your connection and try again. Nothing has been lost.')
      return null
    } finally {
      running.current = false; setBusy(false)
    }
  }
  const op = (name: Parameters<typeof deviceAction>[0], args?: object, refresh = true) => run<Device>(() => deviceAction(name, id, args), refresh)
  return { op, run, busy, error, setError, router }
}
