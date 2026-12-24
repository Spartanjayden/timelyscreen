'use client'
import { useEffect, useState } from 'react'
import type { Device } from '@/lib/types'

export function SaveSpare({ device, done }: { device: Device; done: () => void }) {
  // The server notes the download. Look again shortly after, so that the page never claims it first.
  const [asked, setAsked] = useState(false)
  useEffect(() => {
    if (!asked || device.spareSaved) return
    const t = setInterval(done, 1500), stop = setTimeout(() => clearInterval(t), 20000)
    return () => { clearInterval(t); clearTimeout(stop) }
  }, [asked, device.spareSaved, done])
  return <div className="actions"><a className="btn alt" href={`/api/devices/${device.id}/sealed`} download onClick={() => setAsked(true)}>{device.spareSaved ? 'Download it again' : 'Download the sealed file'}</a>{device.spareSaved && <span role="status"><b>Downloaded.</b> Check that you can find it.</span>}</div>
}
