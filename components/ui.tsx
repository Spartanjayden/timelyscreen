import type { Screen } from '@/lib/guide'
import type { Kind } from '@/lib/types'
import { Check, ChevronRight } from 'lucide-react'

export function Track({ at }: { at: number }) {
  const names = ['Choose', 'Set up', 'Passcode', 'Start']
  return (
    <ol className="track" aria-label={`Step ${at + 1} of ${names.length}: ${names[at]}`}>
      {names.map((n, i) => <li key={n} className={i === at ? 'on' : i < at ? 'done' : ''} aria-current={i === at ? 'step' : undefined}><span>{n}</span></li>)}
    </ol>
  )
}
export const Crumbs = ({ path }: { path: string[] }) => <ol className="crumbs" aria-label="Where to go">{path.map((p) => <li key={p}>{p}</li>)}</ol>

/** Our own drawing of a settings screen, with the thing to tap outlined. */
export function DeviceScreen({ screen, kind }: { screen: Screen; kind: Kind }) {
  return (
    <div className={'phone' + (kind === 'mac' ? ' mac' : '')} role="img" aria-label={`Example of the ${screen.title} screen. Look for ${screen.rows.filter((r) => r.tap).map((r) => r.label).join(' and ') || screen.title}.`}>
      <header>{screen.back && <span>‹ {screen.back}</span>}<b>{screen.title}</b></header>
      <div className="rows">
        {screen.rows.map((r) => (
          <div key={r.label} className={`row${r.tap ? ' tap' : ''}${r.link ? ' blue' : ''}${r.head ? ' head' : ''}`}>
            <span>{r.label}</span>
            {r.value && <em>{r.value}</em>}
            {r.on ? <i className="switch" /> : r.check ? <Check size={18} color="#0a63c9" /> : !r.head && !r.value && !r.link && <ChevronRight size={16} color="#a5a5ab" />}
          </div>
        ))}
      </div>
    </div>
  )
}
export const Problem = ({ children }: { children?: React.ReactNode }) => <div role="alert">{children && <p className="note bad">{children}</p>}</div>
