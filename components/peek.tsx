import { DeviceScreen } from '@/components/ui'
import { blocker } from '@/lib/draft'
import { buildGuide } from '@/lib/guide'

const guide = buildGuide({ kind: 'iphone', os: '27', restrictions: blocker(false), rules: 3 })
const picked = ['Open Restrictions for websites', 'Choose Limit Adult Websites', 'Check that it works'].map((t) => guide.find((s) => s.title === t)!)
/** Three real steps from the guide, drawn by the same code that draws them during setup. */
export const Peek = () => <div className="stack peek"><h3>What the guide looks like</h3>
  <p>One step at a time, with a drawing of the screen and what to tap outlined in red. These are three of the steps for iOS 27.</p>
  <ol tabIndex={0} aria-label="Three steps from the guide">{picked.map((s) => <li key={s.title}><b>{s.title}</b><DeviceScreen kind="iphone" screen={s.screen!} /></li>)}</ol></div>
