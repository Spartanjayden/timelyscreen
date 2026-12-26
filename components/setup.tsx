'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { blocker, saveDraft } from '@/lib/draft'
import { dayCount } from '@/lib/format'
import { kindName, type Kind } from '@/lib/types'
import { DayPicker } from './choices'
import { closedFor } from './describe'
import { Problem } from './ui'

const Fixed = ({ title, children }: { title: string; children: React.ReactNode }) =>
  <label className="option"><input type="checkbox" checked disabled /><span><b>{title}</b><em>Always on</em><small>{children}</small></span></label>
/** What a lockdown is: the same block for everyone, all day. Only Reddit and the length are choices. */
export function Setup({ reddit, onReddit, days, max, onDays, note }: { reddit: boolean; onReddit: (v: boolean) => void; days: number; max: number; onDays: (n: number) => void; note?: React.ReactNode }) {
  return <>
    <section className="stack tight"><h2>What it blocks</h2><div className="options">
      <Fixed title="Porn and adult websites">Uses Apple’s filter, in Safari and apps that use it. It may also turn off private browsing in Safari.</Fixed>
      <label className="option"><input type="checkbox" checked={reddit} onChange={(e) => onReddit(e.target.checked)} /><span><b>Reddit</b><em>Optional</em><small>Blocks the whole site. You delete the app during setup.</small></span></label>
    </div></section>
    <section className="stack tight"><h2>What makes it harder to get around</h2><div className="options">
      <Fixed title="No new apps">Stops you adding another browser or a VPN. You can’t install any app until your date, so get what you need first.</Fixed>
      <Fixed title="No Apple Account changes">Stops you signing out to get around the block. You can’t add or remove accounts until your date.</Fixed>
    </div></section>
    <section className="stack tight"><h2>How long should it last?</h2>
      <p>The block is on 24 hours a day until your lockdown ends.</p>
      <DayPicker days={days} max={max} onChange={onDays} common={[7, 30, 60, 90]} />
      <p className="small soft">For your first lockdown, we suggest 7 days. You can’t shorten it once it starts.</p>{note}
    </section>
  </>
}
/** The only screen before signing up. Nothing is sent: the setup waits in this browser until a device is added. */
export function StartSetup({ then, open, max, planned }: { then: string; open: string[]; max: number; planned: boolean }) {
  const router = useRouter()
  const [kind, setKind] = useState<Kind>('iphone')
  const [reddit, setReddit] = useState(false)
  const [days, setDays] = useState(Math.min(7, max))
  const [error, setError] = useState('')
  const closed = (['27', '26'] as const).filter((v) => !open.includes(`${kind}:${v}`))
  function keep() {
    if (!saveDraft({ kind, restrictions: blocker(reddit), days, sites: [] })) return setError('This browser can’t save your setup. You can choose it again after you sign up.')
    router.push(then)
  }
  return <div className="narrow stack wide">
    <div className="stack tight"><h1>Set up your porn blocker</h1><p className="soft">Nothing is blocked yet. Your choices stay in this browser until you add a device.</p></div>
    <fieldset><legend>Device</legend><div className="segment">{(['iphone', 'ipad', 'mac'] as const).map((k) => <label key={k}><input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} />{kindName[k]}</label>)}</div></fieldset>
    {closed.length > 0 && <p className="note warn" role="status"><b>{closed.length === 2 ? 'Not available yet.' : 'Check your version.'}</b> {closed.length === 2 ? `We don’t support ${kindName[kind]} yet, so wait before you pay.` : closedFor(kindName[kind], closed[0])}</p>}
    <Setup reddit={reddit} onReddit={setReddit} days={days} max={max} onDays={setDays} note={planned ? max < 365 && <p className="small soft">Your plan covers up to {dayCount(max)} at a time.</p>
      : days > 30 && <p className="small soft">The monthly plan covers up to 30 days at a time, so you’d need a longer plan{days > 180 && '. Six months covers up to 180'}.</p>} />
    <div className="stack tight"><Problem>{error}</Problem><div className="actions"><button className="btn" onClick={keep}>Continue</button>{error && <a className="link" href={then}>Continue without saving</a>}</div></div>
  </div>
}
