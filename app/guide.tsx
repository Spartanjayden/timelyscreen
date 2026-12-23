import { useState } from 'react'
import {
  ChevronRight,
  ChevronDown,
  Check,
  Globe2,
  Clock,
  ShoppingBag,
  Moon,
  UserRound,
  Smartphone,
  ShieldCheck,
  Settings2,
  Copy,
  X,
} from 'lucide-react'

const controls = [
  ['web', 'Filter adult websites', 'Add specific websites to Never Allow.', Globe2],
  ['apps', 'App limits', 'Give selected apps a daily allowance.', Clock],
  ['night', 'Downtime', 'Schedule quiet hours and keep essentials.', Moon],
  ['store', 'App installation and deletion', 'Restrict downloads and removals.', ShoppingBag],
  ['account', 'Account changes', 'Restrict changes to your Apple Account.', UserRound],
] as const
type Key = (typeof controls)[number][0]
type Row = [string, string, string?]
type Lesson = { title: string; body: string; steps: Row[]; check: string; extra?: string }
const privacy: Row = [
  'Content & Privacy Restrictions',
  'Open this section in Screen Time. If it is off, turn it on.',
  'On',
]
const sites: Record<string, string[]> = {
  Reddit: ['reddit.com', 'www.reddit.com', 'old.reddit.com', 'redd.it'],
  X: ['x.com', 'twitter.com', 'mobile.twitter.com'],
  Instagram: ['instagram.com', 'www.instagram.com'],
  TikTok: ['tiktok.com', 'www.tiktok.com'],
  YouTube: ['youtube.com', 'm.youtube.com', 'youtu.be'],
}

function SiteList({ urls, change }: { urls: string[]; change: (next: string[]) => void }) {
  const [input, set] = useState(''),
    [feedback, say] = useState('')
  function add() {
    try {
      const u = new URL(/^https?:\/\//i.test(input.trim()) ? input.trim() : 'https://' + input.trim())
      if (!u.hostname.includes('.') || u.username || u.password || !/^https?:$/.test(u.protocol))
        throw Error()
      change([...new Set([...urls, u.hostname])])
      set('')
      say('')
    } catch {
      say('Enter a domain such as example.org.')
    }
  }
  return (
    <div className="sites">
      <b>Sites to block completely</b>
      <p>
        Choose shortcuts or enter a domain. This list stays in this tab. Add each address in Settings
        yourself.
      </p>
      <div className="chips">
        {Object.entries(sites).map(([name, group]) => {
          const active = group.every((d) => urls.includes(d))
          return (
            <button
              aria-pressed={active}
              key={name}
              onClick={() =>
                change(
                  active ? urls.filter((d) => !group.includes(d)) : [...new Set([...urls, ...group])],
                )
              }
            >
              {active ? '✓ ' : '+ '}
              {name}
            </button>
          )
        })}
      </div>
      <form
        className="add"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <input
          aria-label="Domain name"
          placeholder="example.org"
          value={input}
          onChange={(e) => set(e.target.value)}
        />
        <button className="secondary">Add</button>
      </form>
      {urls.map((d) => (
        <div className="domain" key={d}>
          <span>{d}</span>
          <button
            aria-label={'Copy ' + d}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText('https://' + d)
                say('Copied ' + d)
              } catch {
                say('Copy this address manually in Settings.')
              }
            }}
          >
            <Copy size={16} />
          </button>
          <button aria-label={'Remove ' + d} onClick={() => change(urls.filter((x) => x !== d))}>
            <X size={17} />
          </button>
        </div>
      ))}
      <small role="status">{feedback}</small>
    </div>
  )
}

export function Guide({ demo, back, done }: { demo: boolean; back: () => void; done: () => void }) {
  const [selected, pick] = useState<Key[]>(['web', 'store'])
  const [urls, change] = useState<string[]>([])
  const [page, move] = useState(-1),
    [step, setStep] = useState(0),
    [checked, mark] = useState(false)
  const [minutes, limit] = useState(30),
    [start, from] = useState('22:00'),
    [end, to] = useState('07:00')
  const has = (k: Key) => selected.includes(k)
  function jump(i: number) {
    move(i)
    setStep(0)
    mark(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const lessons: Lesson[] = [
    {
      title: 'Prepare your device',
      body: 'Use a device you own and manage. Stop if a family organizer, school or employer manages Screen Time.',
      steps: [
        [
          'Settings',
          'Keep this guide open on a second screen if possible. Confirm you can reach your email and TimelyScreen while limited.',
        ],
        [
          'Screen Time',
          'Check Share Across Devices. If enabled, your limits may affect other devices signed into the same Apple Account. Decide whether to keep sharing.',
        ],
        [
          'Passcode & Management',
          'If Change Screen Time Passcode appears, resolve your existing code first. Turn it off using your own current code or recover it with Apple. Older versions show this directly under Screen Time.',
        ],
        [
          'App & Website Activity',
          'Turn on App & Website Activity and confirm when asked. If you already see your activity charts, it’s enabled.',
          'On',
        ],
        [
          'Always Allowed',
          'Keep calls, maps, authentication, health tools and other essentials accessible. Make sure you can still open this site.',
        ],
      ],
      check: 'I can manage Screen Time and access my essentials.',
    },
  ]
  if (has('web') || has('store'))
    lessons.push({
      title: 'Remove unwanted apps',
      body: 'Website filters may miss content inside apps. Remove apps you want to block before you restrict deletion.',
      steps: [
        [
          'Home Screen',
          'Check for apps that could defeat your plan, including social apps and alternate browsers. Keep apps you need for work and safety.',
        ],
        [
          'Remove App',
          'Touch and hold an unwanted app. Choose Remove App, then Delete App. Removing only the Home Screen icon leaves it installed. Back up anything you need first.',
        ],
        [
          'App Library',
          'Search for each app to check that it is gone. If you want to keep an app, consider adding a daily limit instead.',
        ],
      ],
      check: 'I reviewed my apps and kept what I need.',
    })
  if (has('apps'))
    lessons.push({
      title: 'Set daily app limits',
      body: 'A group of apps shares one allowance. For separate budgets, repeat these steps for each app.',
      steps: [
        ['App Limits', 'Return to Settings → Screen Time. Tap App Limits.'],
        ['Add Limit', 'Select categories or expand one to choose individual apps. Tap Next.'],
        [
          'Time',
          'Set ' +
            minutes +
            ' minutes per day. Use Customize Days if you need a different weekend schedule.',
          minutes + ' min',
        ],
        [
          'Block at End of Limit',
          'Turn this on if available and tap Add. If the switch is missing, check again once a Screen Time passcode is set. A reminder alone may be ignored.',
          'On',
        ],
      ],
      check: 'My limits appear under App Limits.',
    })
  if (has('night'))
    lessons.push({
      title: 'Schedule downtime',
      body: 'Only allowed apps and calls should be available during this window.',
      steps: [
        ['Downtime', 'In Settings → Screen Time, select Downtime.'],
        ['Scheduled', 'Turn on the schedule. Pick Every Day or Customize Days.', 'On'],
        [
          'From / To',
          'Set your start and end times in Settings. Check Always Allowed for essentials.',
          start + ' – ' + end,
        ],
        [
          'Block at Downtime',
          'Enable blocking if shown. Check again after setting the passcode if you only see a reminder.',
          'On',
        ],
      ],
      check: 'I checked my scheduled hours and allowed apps.',
    })
  if (has('web'))
    lessons.push({
      title: 'Enable the web blocker',
      body: 'Start in Settings → Screen Time. Follow each highlighted row on your device.',
      steps: [
        privacy,
        ['App Store, Media, Web & Games', 'Older versions call this Content Restrictions.'],
        ['Web Content', 'Open Web Content and review the selected filter.'],
        [
          'Limit Adult Websites',
          'Select this option. Automatic filtering can miss sites, so add specific addresses below.',
          '✓',
        ],
        [
          'Never Allow',
          'Under Never Allow, tap Add Website for each address. Include example.org as a harmless test. Avoid blocking your email or this site.',
          'Add Website',
        ],
        [
          'Safari',
          'Visit example.org in a fresh Safari tab. Look for a restricted page. If it opens, check the filter, spelling and Never Allow list. Leave it on the list for a second test after locking.',
        ],
      ],
      check: 'Safari blocked my test website.',
      extra:
        'A domain block covers the site you add. Check alternate hostnames and browsers separately. Blocking Reddit or X here affects the entire site, including ordinary posts.',
    })
  if (has('store'))
    lessons.push({
      title: 'Restrict app changes',
      body: 'Finish all essential downloads first. These switches can also prevent you from reinstalling apps you need.',
      steps: [
        privacy,
        [
          'iTunes & App Store Purchases',
          'Open purchase settings. Some versions use App Installations & Purchases.',
        ],
        ['Installing Apps', 'Tap Installing Apps, select Don’t Allow, then go back.', 'Don’t Allow'],
        [
          'Deleting Apps',
          'Tap Deleting Apps and select Don’t Allow. Return and check both rows.',
          'Don’t Allow',
        ],
      ],
      check: 'Installing and deleting apps both show Don’t Allow.',
    })
  if (has('account'))
    lessons.push({
      title: 'Restrict account changes',
      body: 'This can prevent signing out and changing account information. Check access to your own recovery account first.',
      steps: [
        privacy,
        ['Allow Changes To', 'Scroll down to the section listing settings you can change.'],
        [
          'Accounts',
          'Tap Accounts or Account Changes and choose Don’t Allow. Keep your own Apple Account available for recovery.',
          'Don’t Allow',
        ],
      ],
      check: 'I checked my account restrictions and recovery access.',
    })
  if (page < 0)
    return (
      <>
        <h2>Build your block list</h2>
        <p>Choose what to restrict. We’ll walk you through the matching settings on your device.</p>
        <div className="chips">
          {[
            ['Standard', ['web', 'store']],
            ['Focus', ['apps', 'night']],
            ['All controls', controls.map((c) => c[0])],
          ].map(([title, keys]) => (
            <button
              key={String(title)}
              onClick={() => pick(keys as Key[])}
              aria-pressed={keys.length === selected.length && selected.every((k) => keys.includes(k))}
            >
              {String(title)}
            </button>
          ))}
        </div>
        {controls.map(([k, title, desc, Icon]) => (
          <button
            key={k}
            aria-pressed={has(k)}
            className="choice"
            onClick={() => pick(has(k) ? selected.filter((x) => x !== k) : [...selected, k])}
          >
            <Icon size={21} />
            <span>
              <b>{title}</b>
              <small>{desc}</small>
            </span>
            <i>{has(k) && <Check size={16} />}</i>
          </button>
        ))}
        {has('apps') && (
          <label>
            Daily allowance <strong>{minutes} min</strong>
            <input
              type="range"
              min={1}
              max={180}
              value={minutes}
              onChange={(e) => limit(+e.target.value)}
            />
          </label>
        )}
        {has('night') && (
          <div className="times">
            <label>
              From
              <input type="time" value={start} onChange={(e) => from(e.target.value)} />
            </label>
            <label>
              Until
              <input type="time" value={end} onChange={(e) => to(e.target.value)} />
            </label>
          </div>
        )}
        {has('night') && (!start || !end || start === end) && (
          <p role="alert">Choose two different times.</p>
        )}
        {has('web') && <SiteList urls={urls} change={change} />}
        <button
          className="primary full"
          disabled={!selected.length || (has('night') && (!start || !end || start === end))}
          onClick={() => jump(0)}
        >
          Open setup guide <ChevronRight size={18} />
        </button>
        <button className="link" onClick={back}>
          Back
        </button>
      </>
    )
  const lesson = lessons[page],
    last = step === lesson.steps.length - 1
  return (
    <>
      <div className="eyebrow">
        <Settings2 size={16} /> Settings guide · {page + 1} of {lessons.length}
      </div>
      <h2>{lesson.title}</h2>
      <p>{lesson.body}</p>
      <div className="screen">
        <div>
          <Smartphone size={16} /> {page === 0 ? 'Settings' : 'Screen Time'}
        </div>
        {lesson.steps.map(([title, , value], i) => (
          <button key={i} onClick={() => setStep(i)} aria-current={step === i ? 'step' : undefined}>
            <span>{title}</span>
            {value === 'On' ? (
              <i className="switch" />
            ) : value ? (
              <b>{value}</b>
            ) : (
              <ChevronRight size={17} />
            )}
          </button>
        ))}
      </div>
      <div className="directions" aria-live="polite">
        <b>
          {step + 1} / {lesson.steps.length} · {lesson.steps[step][0]}
        </b>
        <p>{lesson.steps[step][1]}</p>
      </div>
      {lesson.title === 'Enable the web blocker' && step >= 4 && (
        <SiteList urls={urls} change={change} />
      )}
      {lesson.extra && (
        <details>
          <summary>
            What does this filter cover?
            <ChevronDown />
          </summary>
          <p>{lesson.extra}</p>
        </details>
      )}
      {last && (
        <label className="agree">
          <input type="checkbox" checked={checked} onChange={(e) => mark(e.target.checked)} />
          {demo ? 'I reviewed this example.' : lesson.check}
        </label>
      )}
      <div className="pair">
        <button onClick={() => (step ? setStep(step - 1) : jump(page - 1))}>Back</button>
        <button
          className="primary"
          disabled={last && !checked}
          onClick={() =>
            !last ? setStep(step + 1) : page + 1 < lessons.length ? jump(page + 1) : done()
          }
        >
          {last ? (page + 1 === lessons.length ? 'Voice setup' : 'Continue') : 'Next step'}{' '}
          <ChevronRight size={16} />
        </button>
      </div>
      <button className="link" onClick={() => jump(-1)}>
        Edit restrictions
      </button>
    </>
  )
}
