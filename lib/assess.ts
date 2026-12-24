import type { Kind, Recovery, Restrictions } from './types'

/** Answers stay in memory in the browser. Only the setup below is ever kept, and only by choice. */
export type Answers = Partial<Record<'goal' | 'length' | 'person' | 'firm', string> & Record<'devices' | 'times' | 'sites' | 'tried' | 'failed', string[]>>
export type Question = { key: keyof Answers; ask: string; note?: string; many?: boolean; options: [string, string][] }
export const questions: Question[] = [
  { key: 'goal', ask: 'What are you after?', options: [['quit', 'Quitting completely'], ['less', 'A lot less of it'], ['break', 'A break, to see what changes'], ['look', 'Just looking']] },
  { key: 'devices', ask: 'Where does it happen?', note: 'Pick all that apply.', many: true, options: [['iphone', 'iPhone'], ['ipad', 'iPad'], ['mac', 'Mac'], ['other', 'Something else, such as Windows or Android']] },
  { key: 'times', ask: 'When is it hardest?', note: 'Pick all that apply.', many: true, options: [['night', 'Late at night'], ['morning', 'In bed in the morning'], ['bored', 'When I’m bored or alone'], ['stress', 'When I’m stressed'], ['any', 'No pattern']] },
  { key: 'sites', ask: 'Where do you usually end up?', note: 'This never leaves your browser.', many: true, options: [['web', 'Adult sites'], ['reddit', 'Reddit'], ['x', 'X'], ['feeds', 'Instagram, TikTok or similar'], ['chat', 'Telegram or other chat apps']] },
  { key: 'tried', ask: 'What have you tried?', note: 'Pick all that apply.', many: true, options: [['screentime', 'Screen Time, with my own code'], ['blocker', 'A blocker app'], ['streak', 'A streak or habit app'], ['will', 'Willpower'], ['none', 'Nothing yet']] },
  { key: 'failed', ask: 'What went wrong?', note: 'Pick all that apply.', many: true, options: [['code', 'I knew the code'], ['deleted', 'I deleted or switched off the app'], ['browser', 'I found another browser or app'], ['device', 'I used another device'], ['forgot', 'I drifted out of it']] },
  { key: 'length', ask: 'How long do you want to start with?', options: [['1', 'One day'], ['7', 'A week'], ['30', 'A month'], ['90', 'Three months'], ['?', 'Not sure']] },
  { key: 'person', ask: 'Is there someone who could help you set it up?', note: 'They type their Apple Account into your phone once. You decide what to tell them.', options: [['yes', 'Yes, someone I trust'], ['no', 'I’d rather keep it to myself'], ['?', 'Maybe']] },
  { key: 'firm', ask: 'If you want out early, what should happen?', options: [['firm', 'Make it properly hard'], ['easy', 'Slow me down, but let me back in on my own']] },
]
export type Draft = { kind: Kind; restrictions: Restrictions; days: number; recovery: Recovery | null; sites: string[] }
/** `strictClosed`: they asked for Strict and cannot have it, so they have to choose for themselves. */
export type Plan = Draft & { strictClosed?: boolean; reasons: { title: string; why: string }[]; notes: string[] }

/** Turns answers into an editable setup, with the reason for each part in the person's own terms. */
export function recommend(a: Answers, strict: string[] = []): Plan {
  const has = (k: 'devices' | 'times' | 'sites' | 'tried' | 'failed', v: string) => a[k]?.includes(v) ?? false
  const reasons: Plan['reasons'] = [], notes: string[] = [], r: Restrictions = {}, sites: string[] = []
  const add = (title: string, why: string) => reasons.push({ title, why })
  r.web = true
  add('Adult sites blocked', has('sites', 'web') || !a.sites?.length ? 'Apple’s own filter, turned on properly this time.' : 'A base layer, even if it’s mostly apps for you.')
  if (has('sites', 'reddit')) sites.push('reddit.com')
  if (has('sites', 'x')) sites.push('x.com', 'twitter.com')
  if (sites.length) {
    r.sites = true
    add(`${sites.includes('reddit.com') ? sites.includes('x.com') ? 'Reddit and X' : 'Reddit' : 'X'} blocked completely`, 'You said you end up there. A filter can’t remove only the adult posts, so it’s the whole site. The guide has you delete the app too.')
  }
  r.install = true
  add('New apps blocked', has('failed', 'browser') ? 'You found another browser last time. This stops the next one.' : has('failed', 'deleted') ? 'So you can’t download your way around it.' : 'A new browser is the quickest way around a filter.')
  if (has('sites', 'feeds') || a.goal === 'less') { r.limits = 30; add('30 minutes a day in feeds', has('sites', 'feeds') ? 'You said feeds are part of it. They stay, but they close.' : 'You said less, not none.') }
  if (has('times', 'night')) { r.schedule = ['23:00', '07:00']; add('Apps rest from 11 PM to 7 AM', 'You said late nights. Calls and the apps you allow still work.') }
  if (has('failed', 'code')) r.account = true
  if (r.account) add('Account changes blocked', 'You’ve talked your way past a code before. This closes a side door.')
  const days = a.length && a.length !== '?' ? +a.length : 7
  add(days === 1 ? 'One day' : `${days} days`, a.length && a.length !== '?' ? 'Your choice. You can extend when it ends.' : 'Long enough to feel it, short enough to start today.')
  const mine = (['iphone', 'ipad', 'mac'] as const).filter((k) => has('devices', k))
  const kind = mine[0] ?? 'iphone'
  // Never the easy one for somebody who asked for the hard one.
  const wanted: Recovery | null = a.person === 'yes' ? 'partner' : a.firm === 'firm' ? 'skip' : a.firm === 'easy' ? 'own' : null
  const strictClosed = wanted === 'skip' && !strict.some((s) => s.startsWith(kind + ':'))
  const recovery = strictClosed ? null : wanted
  if (recovery === 'partner') add('Accountability', 'You have someone who can help. A reset means asking them.')
  if (recovery === 'own') add('Standard', 'You wanted to be able to get back in on your own. That also makes it the easiest to undo.')
  if (recovery === 'skip') { r.account = true; add('Strict', 'You wanted this properly hard, and on your own. Nobody but us holds a way back, and we make you wait.') }
  if (mine.length > 1) notes.push('Start with one device, then add the others. The one you leave open becomes the way around.')
  if (has('devices', 'other')) notes.push('We can’t lock Windows or Android. Filtering your home Wi-Fi covers part of that gap.')
  if (has('sites', 'chat')) notes.push('Chat apps can’t be filtered from inside. Delete them, or put them in the daily limit.')
  return { kind, restrictions: r, days, recovery, strictClosed, sites, reasons, notes }
}

const key = 'detoxxx.plan'
/** Kept in this browser so that the setup survives signing up. Removed as soon as it is used. */
export const saveDraft = (d: Draft) => { try { localStorage.setItem(key, JSON.stringify(d)); return true } catch { return false } }
export const clearDraft = () => { try { localStorage.removeItem(key) } catch {} }
export function loadDraft(): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(key) ?? 'null')
    return d && typeof d.days === 'number' && d.restrictions && [null, 'own', 'partner', 'skip'].includes(d.recovery) && Array.isArray(d.sites) ? d : null
  } catch { return null }
}
