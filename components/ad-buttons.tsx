'use client'
import { chooseAds } from '@/lib/actions'

/** Meta's script sets its cookies on the widest address it can, so try each one. */
function forget() {
  const parts = location.hostname.split('.')
  for (const name of ['_fbp', '_fbc']) for (let i = 0; i <= parts.length; i++)
    document.cookie = `${name}=; path=/; max-age=0${i < parts.length ? '; domain=' + parts.slice(i).join('.') : ''}`
}
export function AdButtons({ now }: { now?: 'yes' | 'no' }) {
  return <form action={chooseAds} className="actions">
    <button className="btn alt small" name="ads" value="yes" aria-pressed={now && now === 'yes'}>Allow</button>
    <button className="btn alt small" name="ads" value="no" aria-pressed={now && now === 'no'} onClick={forget}>Don’t allow</button>
  </form>
}
