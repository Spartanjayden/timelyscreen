import type { Kind, Os, Restrictions } from './types'

export type Row = { label: string; value?: string; on?: boolean; check?: boolean; tap?: boolean; head?: boolean; link?: boolean }
export type Screen = { title: string; back?: string; rows: Row[] }
export type Step = {
  section: string
  /** One action, written as an instruction. */
  title: string
  /** Where to go, when the step starts from a different place. */
  path?: string[]
  detail?: string
  /** Why this step protects anything. */
  why?: string
  screen?: Screen
  expect: string
  help: string[]
  /** Something only the customer can check. The app cannot see it. */
  confirm?: string
  sites?: boolean
}
type Setup = { kind: Kind; os: Os; restrictions: Restrictions; rules?: number }
/** Set at the start of a lockdown's guide, and replaced by the real one. It protects nothing, so it is no secret. */
export const temporary = '1234'

const time = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
export const minutesText = (n: number) =>
  [Math.floor(n / 60) && `${Math.floor(n / 60)} hr`, n % 60 && `${n % 60} min`].filter(Boolean).join(' ')

/** The exact place to start entering a new Screen Time passcode. */
export function passcodePath({ kind, os, rules }: Pick<Setup, 'kind' | 'os' | 'rules'>) {
  const root = kind === 'mac' ? 'System Settings' : 'Settings'
  const last = rules === 3 ? 'Change Screen Time Passcode' : 'Lock Screen Time Settings'
  return os === '27' ? [root, 'Screen Time', 'Passcode & Management', last] : [root, 'Screen Time', last]
}

/** A page that asks for the passcode when it opens, and changes nothing by itself. */
export const checkPath = (kind: Kind) => [kind === 'mac' ? 'System Settings' : 'Settings', 'Screen Time', 'Content & Privacy Restrictions']

/** Builds the settings walkthrough for one device from the choices its owner made. */
export function buildGuide({ kind, os, restrictions: r, rules }: Setup): Step[] {
  const mac = kind === 'mac', now = os === '27', lock = rules === 3, span = lock ? 'lockdown' : 'commitment'
  // A porn block and nothing else: no app limits or hours, so nothing that only those need.
  const only = lock && !r.limits && !r.schedule
  const root = mac ? 'System Settings' : 'Settings'
  const device = { iphone: 'iPhone', ipad: 'iPad', mac: 'Mac' }[kind]
  const search = `Use the search field in ${root} and type the name of the setting. Apple moves these between versions.`
  const home = (tap?: string): Screen => ({
    title: 'Screen Time', back: root,
    rows: (now
      ? ['App & Website Activity', 'Screen Time Schedule', 'Time Allowances', 'Always Allowed', 'Apps & Websites', 'Content & Privacy Restrictions', 'Passcode & Management']
      : ['App & Website Activity', 'Downtime', 'App Limits', 'Always Allowed', 'Content & Privacy Restrictions', 'Lock Screen Time Settings']
    ).map((label) => ({ label, tap: label === tap })),
  })
  const steps: Step[] = []
  const add = (section: string, ...list: Omit<Step, 'section'>[]) => steps.push(...list.map((s) => ({ section, ...s })))

  // ------------------------------------------------------------ prepare
  add('Get ready',
    {
      title: `Open Screen Time on your ${device}`,
      path: [root, 'Screen Time'],
      detail: mac ? 'Choose the Apple menu, then System Settings.' : `Keep this page open on your computer and pick up your ${device}.`,
      screen: { title: root, rows: [{ label: 'Notifications' }, { label: 'Sounds & Haptics' }, { label: 'Focus' }, { label: 'Screen Time', tap: true }] },
      expect: 'You see the Screen Time page with several options.',
      help: [`If you cannot find it, scroll to the top of ${root} and search for “Screen Time”.`, 'If Screen Time is managed by a family organizer, school or employer, stop here. Ask them instead.'],
    },
    lock ? {
      title: `Set a temporary passcode: ${temporary}`,
      path: passcodePath({ kind, os }),
      detail: `Enter ${temporary}, then enter it again. When your ${device} asks for an Apple Account, don’t type one yet: tap Cancel, then Skip. If you already have a Screen Time passcode, change it to ${temporary}.`,
      why: only ? 'You’ll replace it with the real one at the end. If setup is interrupted, it tells us whether that has happened yet.' : 'Apple hides some blocking settings until a passcode exists. You’ll replace this one at the end.',
      screen: now
        ? { title: 'Passcode & Management', back: 'Screen Time', rows: [{ label: 'Lock Screen Time Settings', tap: true, link: true }] }
        : home('Lock Screen Time Settings'),
      expect: `The page now says “Change Screen Time Passcode”. From here on, enter ${temporary} whenever a setting asks.`,
      help: [`Can’t skip the Apple Account? Close that screen, and check whether “Change Screen Time Passcode” is there. If it isn’t, stop and contact us. Don’t enter your everyday account.`, 'If you do not know your current Screen Time passcode, use “Forgot Passcode?” and reset it with your Apple Account before you continue.'],
      confirm: `${temporary} is the Screen Time passcode on this device right now.`,
    } : {
      title: 'Make sure there is no Screen Time passcode yet',
      path: passcodePath({ kind, os }).slice(1, -1),
      detail: 'You’ll set a new one later. Remove any existing passcode first.',
      screen: now
        ? { title: 'Passcode & Management', back: 'Screen Time', rows: [{ label: 'Lock Screen Time Settings', tap: true, link: true }] }
        : home('Lock Screen Time Settings'),
      expect: 'You see “Lock Screen Time Settings”. Don’t tap it yet.',
      help: ['If you see “Change Screen Time Passcode”, tap it, choose “Turn Off Screen Time Passcode” and enter your current passcode.', 'If you do not know that passcode, use “Forgot Passcode?” and reset it with your Apple Account before you continue.'],
      confirm: 'There is no Screen Time passcode on this device right now.',
    },
    {
      title: 'Turn on App & Website Activity',
      path: ['Screen Time', now ? 'Passcode & Management' : 'App & Website Activity'],
      screen: now
        ? { title: 'Passcode & Management', back: 'Screen Time', rows: [{ label: 'Turn On App & Website Activity', tap: true, link: true }, { label: 'Share Across Devices' }] }
        : { title: 'App & Website Activity', back: 'Screen Time', rows: [{ label: 'App & Website Activity', on: true, tap: true }] },
      expect: 'The switch is on, or you already see a chart of your activity.',
      help: ['If you see a chart, or an option to turn it off, it is already on.', now ? 'This page may be called Manage Screen Time. You can also turn it on from Screen Time Schedule or Time Allowances.' : 'On some versions the switch is on the first Screen Time page.', only ? 'Apple records your usage on the device, and we never see it.' : 'Limits and schedules need this. It records usage on your device, and we never see it.'],
    },
    {
      title: 'Turn off Share Across Devices',
      path: now ? ['Screen Time', 'Passcode & Management'] : ['Screen Time'],
      detail: `Find it at the bottom of the page.`,
      why: `With sharing on, Apple copies one Screen Time passcode to all your devices. A passcode set on another device could then replace the one we hold for this ${device}.`,
      screen: { title: now ? 'Passcode & Management' : 'Screen Time', back: now ? 'Screen Time' : root, rows: [{ label: 'Share Across Devices', value: 'Off', tap: true }] },
      expect: 'The switch is off.',
      help: ['Scroll to the bottom of the page if you do not see it.', now ? 'This page may be called Manage Screen Time.' : search, 'Do the same on every device you set up. Each one gets its own limits and its own passcode.'],
      confirm: 'Share Across Devices is off on this device.',
    },
    ...(only ? [] : [{
      title: 'Keep essential apps available',
      path: ['Screen Time', 'Always Allowed'],
      why: `You can’t change this list during your ${span}.`,
      detail: 'Add anything you need for safety, health, work or signing in, such as Maps, your bank and your authenticator app.',
      screen: { title: 'Always Allowed', back: 'Screen Time', rows: [{ label: now ? 'Add Apps' : 'Choose Apps', tap: true, link: true }, { label: 'Phone', value: 'Allowed' }, { label: 'Messages', value: 'Allowed' }, { label: 'Maps', value: 'Allowed' }] },
      expect: 'Everything you need is listed as allowed.',
      help: ['Think about travel, emergencies and two-step sign-in.', 'Do not add the apps you are trying to limit.'],
      confirm: 'I can still reach everything I need for safety, health and work.',
    }]))

  // ------------------------------------------------------------ apps to remove
  if (r.install) add('Your apps', {
    title: 'Install what you still need',
    detail: 'Open the App Store and add anything missing: a bank, work, travel, health or sign-in app.',
    why: 'You can’t install apps until your date.',
    screen: { title: 'App Store', rows: [{ label: 'Search', tap: true }, { label: 'Updates' }] },
    expect: 'Every app you rely on is on the device.',
    help: ['Not sure? Look at what you used this week, and at anything you only need when travelling.', 'Updates to apps you already have still arrive.'],
    confirm: 'I have the apps I need.',
  })
  if (r.web || r.install) add('Your apps', {
    title: only ? 'Delete other browsers' : mac ? 'Delete apps that get around the filter' : 'Delete the apps you want to stop using',
    detail: only ? `${mac ? 'Move every browser except Safari to the Trash' : 'Delete every browser except Safari'}, such as Chrome or Firefox${r.reddit ? ', and the Reddit app' : ''}. Do the same with VPN apps you don’t need, and any app where you watch porn.` : mac ? 'Move browsers other than Safari, and any app you want to stop using, to the Trash.' : 'Include other browsers and social apps. If you still need one, use its website in Safari.',
    why: only ? 'Apple’s filter may not work in other browsers, and can’t change what apps show inside.' : 'Apple’s website filter may not work in other browsers or inside social apps.',
    screen: mac ? undefined : { title: 'Remove app?', rows: [{ label: 'Delete App', tap: true, link: true }, { label: 'Remove from Home Screen', link: true }, { label: 'Cancel', link: true }] },
    expect: 'The apps are gone, not only hidden.',
    help: [mac ? 'Open Finder, then Applications, to check.' : 'Touch and hold the app, tap Remove App, then Delete App. “Remove from Home Screen” only hides it.', 'Back up anything you want to keep first.', 'Deleting an app does not close your account with it.'],
    confirm: only ? `Safari is the only browser left${r.reddit ? ', and the Reddit app is gone' : ''}.` : 'The apps I want gone are deleted.',
  })

  // ------------------------------------------------------------ websites
  if (r.web) {
    const s = 'Block websites'
    if (now) add(s, {
      title: 'Open Restrictions for websites',
      path: ['Screen Time', 'Apps & Websites', 'Restrictions'],
      screen: { title: 'Restrictions', back: 'Apps & Websites', rows: [{ label: 'Websites', head: true }, { label: 'Filtering', value: 'Unrestricted', tap: true }] },
      expect: 'You see Filtering under Websites.',
      help: ['On some devices this is under Content & Privacy Restrictions, then App Store, Media, Web, & Games, then Web Content.', 'If you see neither, change the software version at the top of this page, to follow the older route.', 'Some countries ask you to confirm your age with Apple before these options appear.'],
    }, {
      title: 'Choose Limit Adult Websites',
      path: ['Restrictions', 'Filtering'],
      screen: { title: 'Filtering', back: 'Restrictions', rows: [{ label: 'Unrestricted' }, { label: 'Limit Adult Websites', check: true, tap: true }, { label: 'Approved Websites Only' }] },
      why: 'This is the porn filter. It’s on 24 hours a day, and it also blocks any address you add.',
      confirm: 'Limit Adult Websites is ticked.',
      expect: 'A tick appears next to Limit Adult Websites.',
      help: ['“Approved Websites Only” blocks everything except a list you write. Most people do not want that.', search],
    })
    else add(s, {
      title: 'Turn on Content & Privacy Restrictions',
      path: ['Screen Time', 'Content & Privacy Restrictions'],
      screen: { title: 'Content & Privacy Restrictions', back: 'Screen Time', rows: [{ label: 'Content & Privacy Restrictions', on: true, tap: true }, { label: 'iTunes & App Store Purchases' }, { label: 'App Store, Media, Web, & Games' }] },
      expect: 'The switch at the top is on.',
      help: ['Nothing below works while this switch is off.', search],
    }, {
      title: 'Open Web Content',
      path: ['Content & Privacy Restrictions', 'App Store, Media, Web, & Games', 'Web Content'],
      screen: { title: 'App Store, Media, Web, & Games', back: 'Back', rows: [{ label: 'Movies' }, { label: 'Apps' }, { label: 'Web Content', value: 'Unrestricted', tap: true }] },
      expect: 'You see a page with a short list of website options.',
      help: [mac ? 'On a Mac this is the Safari section of the page.' : 'Some versions call the first page Content Restrictions.', search],
    }, {
      title: 'Choose Limit Adult Websites',
      screen: { title: 'Web Content', back: 'Back', rows: [{ label: 'Unrestricted' }, { label: 'Limit Adult Websites', check: true, tap: true }, { label: mac ? 'Allowed Websites Only' : 'Only Approved Websites' }] },
      why: 'This is the porn filter. It’s on 24 hours a day, and it also blocks any address you add.',
      confirm: 'Limit Adult Websites is ticked.',
      expect: 'A tick appears, and lists called Always Allow and Never Allow show below.',
      help: ['The approved-only option blocks everything except a list you write. Most people do not want that.', 'If the lists do not appear, go back one page and open Web Content again.'],
    })
    add(s, {
      title: r.reddit ? 'Block Reddit and a test website' : r.sites ? 'Add the websites you want to block' : 'Block one harmless website as a test',
      path: now ? ['Screen Time', 'Apps & Websites'] : ['Web Content', 'Never Allow'],
      detail: r.reddit ? 'Add reddit.com. Then add example.org, an empty page we’ll use to check the filter.' : r.sites ? 'Add each address from your list, plus example.org as a harmless test.' : 'Add example.org, an empty page we’ll use to check the filter.',
      screen: now
        ? { title: 'Apps & Websites', back: 'Screen Time', rows: [{ label: 'Blocked', head: true }, ...(r.reddit ? [{ label: 'reddit.com', value: 'Blocked' }] : []), { label: 'example.org', value: 'Blocked' }, { label: 'Add Website', tap: true, link: true }] }
        : { title: 'Web Content', back: 'Back', rows: [{ label: 'Limit Adult Websites', check: true }, { label: 'Never Allow', head: true }, ...(r.reddit ? [{ label: 'https://reddit.com' }] : []), { label: 'https://example.org' }, { label: 'Add Website', tap: true, link: true }] },
      expect: 'Each address is listed as blocked.',
      help: [only ? 'If you know a porn site the filter misses, add it here too. You can’t add one later.' : 'Blocking an address blocks the whole site, not only parts of it. For X, add both x.com and twitter.com.', 'Leave your email, your bank and this site off the list.', now ? 'If you cannot add an address here, visit the site once in Safari, then find it in this list and choose Block Website.' : mac ? 'On a Mac, choose Customize next to Limit Adult Websites, then the plus button under Restricted.' : 'Enter the address only, with no page after it.'],
      sites: r.sites,
    }, {
      title: 'Check that it works',
      detail: r.reddit ? 'Open Safari and go to example.org, then reddit.com, each in a new tab.' : 'Open Safari and go to example.org in a new tab.',
      screen: { title: 'Safari', rows: [{ label: 'example.org', head: true }, { label: 'This website is restricted.' }] },
      expect: r.reddit ? 'Safari says both websites are restricted.' : 'Safari says the website is restricted.',
      help: ['If the page opens, close every Safari tab and try once more.', `If it still opens, go back two steps and check that Limit Adult Websites is ticked.`, 'No filter catches everything. Add any site it misses to your blocked list.'],
      confirm: r.reddit ? 'Safari blocked example.org and reddit.com.' : 'Safari blocked example.org.',
    })
  }

  // ------------------------------------------------------------ time
  if (r.limits) {
    const t = minutesText(r.limits)
    if (now) add('Limit app time', {
      title: 'Open Time Allowances', path: ['Screen Time', 'Time Allowances'], screen: home('Time Allowances'),
      expect: 'You see a daily total and a list of categories.',
      help: ['Time Allowances replaced App Limits in version 27.', 'If you see App Limits instead, your device has an earlier version. Change it at the top of this page.'],
    }, {
      title: `Set your category to ${t} a day`, path: ['Time Allowances'],
      detail: 'Tap a category such as Social Media, then drag the slider. Use Manage Categories to add one that is missing.',
      screen: { title: 'Time Allowances', back: 'Screen Time', rows: [{ label: 'Social Media', value: t, tap: true }, { label: 'Entertainment' }, { label: 'Games' }, { label: 'Manage Categories', link: true }] },
      expect: `The category shows ${t}.`,
      help: ['All apps in a category share the same allowance.', 'Leave the daily total higher than your category, or it will run out first.'],
      confirm: 'My allowances are set.',
    })
    else add('Limit app time', {
      title: 'Add a limit', path: ['Screen Time', 'App Limits', 'Add Limit'],
      detail: 'Tick a category such as Social, or open one to pick single apps. Then tap Next.',
      screen: { title: 'Choose Apps', back: 'Cancel', rows: [{ label: 'All Apps & Categories' }, { label: 'Social', check: true, tap: true }, { label: 'Games' }, { label: 'Entertainment' }] },
      expect: 'The apps you want to limit have a tick.',
      help: ['Apps you choose together share one allowance. Repeat these steps for separate limits.'],
    }, {
      title: `Set the time to ${t}`,
      screen: { title: 'Social', back: 'Back', rows: [{ label: 'Time', value: `${t}, every day`, tap: true }, { label: 'Block at End of Limit', on: true }] },
      expect: `Time shows ${t}, every day.`,
      help: ['Tap Customize Days for a different amount at weekends.'],
    }, {
      title: 'Turn on Block at End of Limit, then tap Add',
      screen: { title: 'Social', back: 'Back', rows: [{ label: 'Time', value: `${t}, every day` }, { label: 'Block at End of Limit', on: true, tap: true }] },
      expect: 'Your limit appears in the App Limits list.',
      help: ['Without this switch the limit is only a reminder that you can dismiss.', lock ? 'If the switch is missing, check that your temporary passcode is set, then open this page again.' : 'If the switch is missing, it appears once a Screen Time passcode is set. We will remind you to check it at the end.'],
      confirm: 'My limits are listed.',
    })
  }
  if (r.schedule) {
    const [from, to] = r.schedule.map(time)
    if (now) add('Block by time of day', {
      title: 'Turn on a schedule', path: ['Screen Time', 'Screen Time Schedule'],
      detail: 'Turn on Schedule, tap Add Schedule and choose your days.',
      screen: { title: 'Screen Time Schedule', back: 'Screen Time', rows: [{ label: 'Schedule', on: true, tap: true }, { label: 'Add Schedule', link: true }] },
      expect: 'You see a schedule with at least one time window.',
      help: ['Screen Time Schedule replaced Downtime in version 27. If you see Downtime, change the software version at the top of this page.'],
    }, {
      title: 'Set the hours when apps are available', path: ['Screen Time Schedule', 'Time Window'],
      detail: `You want apps blocked from ${from} to ${to}. In version 27 a window is the time you can use apps, so set it from ${to} to ${from}.`,
      screen: { title: 'Time Window', back: 'Schedule', rows: [{ label: 'Starts', value: to, tap: true }, { label: 'Ends', value: from, tap: true }, { label: 'Always Allowed' }] },
      expect: `Apps are available from ${to} until ${from}, and limited outside that.`,
      help: ['Tap a time to change it. Tap a category to include it in the window.', 'Calls and anything in Always Allowed still work outside the window.'],
      confirm: 'My schedule shows the right hours.',
    })
    else add('Block by time of day', {
      title: 'Turn on Downtime', path: ['Screen Time', 'Downtime'],
      screen: { title: 'Downtime', back: 'Screen Time', rows: [{ label: 'Scheduled', on: true, tap: true }, { label: 'Every Day', check: true }, { label: 'Customize Days' }] },
      expect: 'Scheduled is on.', help: ['“Turn On Downtime Until Tomorrow” is a one-off. Use Scheduled instead.'],
    }, {
      title: `Set it from ${from} to ${to}`,
      screen: { title: 'Downtime', back: 'Screen Time', rows: [{ label: 'From', value: from, tap: true }, { label: 'To', value: to, tap: true }, { label: 'Block at Downtime', on: true }] },
      expect: `Downtime runs from ${from} to ${to}.`,
      help: [lock ? 'Turn on Block at Downtime too. If it’s missing, check that your temporary passcode is set.' : 'Turn on Block at Downtime if you see it. If not, it appears once a passcode is set.', 'Calls and anything in Always Allowed still work.'],
      confirm: 'My Downtime hours are right.',
    })
  }

  // ------------------------------------------------------------ installs, deletions, account
  if (r.install || r.remove) {
    const label = [r.install && 'Installing Apps', r.remove && 'Deleting Apps'].filter(Boolean) as string[]
    const value = now ? 'Blocked' : 'Don’t Allow'
    add('Lock the App Store', {
      title: `Set ${label.join(' and ')} to ${value}`,
      path: now ? ['Screen Time', 'Apps & Websites', 'App Store'] : ['Screen Time', 'Content & Privacy Restrictions', 'iTunes & App Store Purchases'],
      why: r.install ? 'A new browser or a VPN could get around the website filter.' : 'This keeps the apps you rely on.',
      screen: { title: now ? 'App Store' : 'iTunes & App Store Purchases', back: 'Back', rows: label.map((l) => ({ label: l, value, tap: true })) },
      expect: `${label.join(' and ')} ${label.length > 1 ? 'both show' : 'shows'} ${value}.`,
      help: [now ? 'If you do not see App Store here, open Content & Privacy Restrictions and look for app installation settings.' : 'Content & Privacy Restrictions must be on at the top of the previous page.', `You will not be able to add apps until your ${span} ends. Choose a shorter one if that worries you.`, search],
      confirm: `${label.join(' and ')} ${label.length > 1 ? 'are' : 'is'} set to ${value}.`,
    })
  }
  if (r.account) add('Lock account changes', {
    title: 'Set Account Changes to Don’t Allow',
    path: ['Screen Time', 'Content & Privacy Restrictions', 'Allow Changes To'],
    why: 'Signing out of an Apple Account can weaken Screen Time.',
    screen: { title: 'Allow Changes To', back: 'Back', rows: [{ label: 'Passcode & Face ID', value: 'Allow' }, { label: 'Accounts', value: 'Don’t Allow', tap: true }, { label: 'Cellular Data', value: 'Allow' }] },
    expect: 'Accounts shows Don’t Allow.',
    help: ['It may be called Account Changes. Scroll to the bottom half of the page.', 'Leave Passcode & Face ID on Allow, so that you can still change your unlock passcode.', search],
    confirm: 'Account changes are not allowed.',
  })
  return steps
}
