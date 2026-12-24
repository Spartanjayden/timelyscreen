import type { Recovery, Restrictions } from '@/lib/types'

export const listOf = (r: Restrictions) => [r.web && 'Adult websites', r.sites && 'Specific websites', r.install && 'Installing apps', r.remove && 'Deleting apps', r.limits && `Apps (${r.limits} minutes a day)`, r.schedule && `Hours (${r.schedule[0]} to ${r.schedule[1]})`, r.account && 'Account changes'].filter(Boolean).join(', ')

/** Each way back in, with how easily it can be undone. Said before the choice, not after. */
export const recoveries: Record<Recovery, { name: string; strength: string; note: string; short: string }> = {
  partner: { name: 'Someone I trust', strength: 'Firm', note: 'A partner, friend or relative types their own Apple Account into your device, once, while you look away. A reset then means asking them. They must be with you during setup.', short: 'Someone I trust, with their Apple Account' },
  own: { name: 'Me', strength: 'Easy to undo', note: 'You use your own Apple Account. You can always get back in alone, so on a bad night you could reset the passcode in a few minutes.', short: 'Me, with my Apple Account' },
  solo: { name: 'Me, with a split password', strength: 'Slow to undo', note: 'You make a second Apple Account with a password split in two. You keep one half and we hold the other until your date. Slow and deliberate, not impossible.', short: 'A second account, with a split password' },
}
