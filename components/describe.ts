import { kindName, osName, type Kind, type Os, type Recovery, type Restrictions } from '@/lib/types'

export const listOf = (r: Restrictions) => [r.web && 'Adult websites', r.sites && 'Specific websites', r.install && 'Installing apps', r.remove && 'Deleting apps', r.limits && `Apps (${r.limits} minutes a day)`, r.schedule && `Hours (${r.schedule[0]} to ${r.schedule[1]})`, r.account && 'Account changes'].filter(Boolean).join(', ')

/** The three modes, with how each one could be undone. Said before the choice, not after. */
export const recoveries: Record<Recovery, { name: string; strength: string; note: string; undo: string; short: string }> = {
  skip: { name: 'Strict', strength: 'On your own, and hard to undo', note: 'Your device asks who can reset the passcode, and you skip that step. You stay signed in to Apple as usual. If you change your mind, there’s a three day wait.', undo: 'Wait three days, erase the device, or use another one. If we both lost the code, erasing would be the only way back.', short: 'Nobody. You wait for us' },
  partner: { name: 'Accountability', strength: 'Firm, with someone you trust', note: 'A partner, friend or relative types their own Apple Account into your device, once, while you look away. They must be with you during setup.', undo: 'Ask them. They can reset it in a few minutes.', short: 'Someone I trust, with their Apple Account' },
  own: { name: 'Standard', strength: 'On your own, and easy to undo', note: 'You use your own Apple Account, so you can always get back in alone.', undo: 'Reset it with your Apple Account, in a few minutes. Late at night, that’s all it takes.', short: 'Me, with my Apple Account' },
  // The one that new customers get.
  second: { name: 'Lockdown', strength: 'On your own, with one way out', note: 'A second Apple Account can reset the passcode. We hold its password until your date.', undo: 'Ask us, and wait three days. Or reset the second account’s password with Apple, erase the device, or use another one.', short: 'A second Apple Account, whose password we hold' },
  // No longer offered. Kept for anyone who already has one.
  solo: { name: 'Split password', strength: 'Slow to undo', note: 'A second Apple Account with a password split in two.', undo: 'Reset the second account’s password.', short: 'A second account, with a split password' },
}
/** ["iphone:27", "iphone:26"] as a person would say it. Only versions that are open, never "or later". */
export const listed = (open: string[]) => new Intl.ListFormat('en').format((['iphone', 'ipad', 'mac'] as Kind[]).flatMap((k) => {
  const on = (['26', '27'] as Os[]).filter((o) => open.includes(`${k}:${o}`))
  return on.length ? `${kindName[k]} with ${osName(k, on[0])}${on[1] ? ` or ${on[1]}` : ''}` : []
}))
export const closedFor = (device: string, os: '27' | '26') => `We can’t lock an ${device} on version ${os === '27' ? '27 or later' : '26'} yet. We only open a version once we’ve tested the lock on a real device, and we won’t sell you a weaker one instead.`.replace('an Mac', 'a Mac')
export const strictClosed = (device: string) => `Strict isn’t available for your ${device} yet. We haven’t finished testing, on real devices, that it can’t be undone in a minute. Until then we won’t offer it.`
