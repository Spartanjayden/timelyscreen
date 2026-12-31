'use client'
import { useState } from 'react'

/** For someone who can't set up now. The phone's own share sheet does the sending, so we never see an address. */
export function Later() {
  const [done, setDone] = useState('')
  async function save() {
    const url = location.origin + '/'
    try {
      if (navigator.share) return await navigator.share({ url })
      await navigator.clipboard.writeText(url)
      setDone('Link copied. Paste it into a note or a message to yourself.')
    } catch (e) { if ((e as Error).name !== 'AbortError') setDone(`Save this address: ${url.replace(/^https?:\/\/|\/$/g, '')}`) }
  }
  return <div className="later"><button type="button" className="link" onClick={save}>No time now? Send yourself the link</button><p role="status">{done}</p></div>
}
