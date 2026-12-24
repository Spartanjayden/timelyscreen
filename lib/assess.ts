import type { Kind, Restrictions } from './types'

/** Answers stay in memory in the browser. Only the setup below is ever kept, and only by choice. */
export type Answers = Partial<Record<'when' | 'length', string> & Record<'limit' | 'block' | 'devices' | 'features', string[]>>
export type Question = { key: keyof Answers; ask: string; note?: string; many?: boolean; options: [string, string][] }
/** Preferences only. Nothing here asks what someone does, why, or how they feel about it. */
export const questions: Question[] = [
  { key: 'limit', ask: 'What would you like to limit?', note: 'Pick as many as you like.', many: true, options: [['adult', 'Adult content'], ['social', 'Social media'], ['sites', 'Distracting websites'], ['apps', 'Time in apps'], ['night', 'Late-night screen time']] },
  { key: 'block', ask: 'Block any of these completely?', note: 'The website and the app. Skip this if you only want a daily limit.', many: true, options: [['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['youtube', 'YouTube'], ['facebook', 'Facebook'], ['reddit', 'Reddit'], ['x', 'X']] },
  { key: 'devices', ask: 'Which devices would you like to configure?', note: 'Pick all that apply.', many: true, options: [['iphone', 'iPhone'], ['ipad', 'iPad'], ['mac', 'Mac'], ['other', 'Something else, such as Windows or Android']] },
  { key: 'when', ask: 'When would you like apps to rest?', note: 'Calls and the apps you allow still work.', options: [['night', 'Overnight, 11 PM to 7 AM'], ['evening', 'Evening and overnight, 9 PM to 7 AM'], ['never', 'No set hours']] },
  { key: 'features', ask: 'Which features matter most to you?', note: 'Pick all that apply.', many: true, options: [['install', 'Stopping new apps being installed'], ['remove', 'Stopping apps being deleted']] },
  { key: 'length', ask: 'How long should it last?', options: [['1', 'One day'], ['7', 'A week'], ['30', 'A month'], ['90', 'Three months'], ['?', 'Not sure']] },
]
const places: Record<string, [string, string[]]> = {
  instagram: ['Instagram', ['instagram.com']], tiktok: ['TikTok', ['tiktok.com']], youtube: ['YouTube', ['youtube.com']],
  facebook: ['Facebook', ['facebook.com']], reddit: ['Reddit', ['reddit.com']], x: ['X', ['x.com', 'twitter.com']],
}
export type Draft = { kind: Kind; restrictions: Restrictions; days: number; sites: string[] }
export type Plan = Draft & { reasons: { title: string; why: string }[]; notes: string[] }

/** Turns answers into an editable setup, with the reason for each part in the person's own terms. */
export function recommend(a: Answers): Plan {
  const has = (k: 'limit' | 'block' | 'devices' | 'features', v: string) => a[k]?.includes(v) ?? false
  const reasons: Plan['reasons'] = [], notes: string[] = [], r: Restrictions = {}
  const add = (title: string, why: string) => reasons.push({ title, why })
  const blocked = (a.block ?? []).filter((k) => places[k]).map((k) => places[k])
  const sites = blocked.flatMap((p) => p[1])
  // Apple keeps its list of blocked sites under the adult content filter, so one needs the other.
  const list = sites.length > 0 || has('limit', 'sites')
  if (has('limit', 'adult') || list || !a.limit?.length) {
    r.web = true
    add('Adult content filtering', has('limit', 'adult') || !list ? 'Apple’s own web filter. It limits access to adult websites in Safari and apps that use it.' : 'Apple keeps its list of blocked sites under this filter, so the two go together.')
  }
  if (list) {
    r.sites = true
    if (blocked.length) add(`${new Intl.ListFormat('en').format(blocked.map((p) => p[0]))} blocked completely`, 'You picked these. It’s the whole site, and the guide has you delete the app too.')
    else add('Your own list of websites', 'You name them during setup. The list never comes to us.')
  }
  r.install = true
  add('New apps blocked', has('features', 'install') ? 'You said this matters. Install what you need first.' : 'A new browser or app is the quickest way around a limit.')
  if (has('limit', 'social') || has('limit', 'apps')) { r.limits = 30; add('30 minutes a day in the apps you choose', 'They stay, but they close. You can change the number.') }
  if (a.when ? a.when !== 'never' : has('limit', 'night')) {
    const evening = a.when === 'evening'
    r.schedule = [evening ? '21:00' : '23:00', '07:00']
    add(`Apps rest from ${evening ? 9 : 11} PM to 7 AM`, 'Your choice of hours. Calls and the apps you allow still work.')
  }
  if (has('features', 'remove')) { r.remove = true; add('Deleting apps blocked', 'It keeps apps you rely on in place.') }
  r.account = true
  add('Account changes blocked', 'Signing out is a known way around the lock, so every lockdown closes it.')
  const days = a.length && a.length !== '?' ? +a.length : 7
  add(days === 1 ? 'One day' : `${days} days`, a.length && a.length !== '?' ? 'Your choice. You can extend when it ends.' : 'Long enough to notice, short enough to start today.')
  const mine = (['iphone', 'ipad', 'mac'] as const).filter((k) => has('devices', k))
  const kind = mine[0] ?? 'iphone'
  if (mine.length > 1) notes.push('Start with one device, then add the others. The one you leave open becomes the way around.')
  if (has('devices', 'other')) notes.push('We can’t lock Windows or Android. Filtering your home Wi-Fi covers part of that gap.')
  return { kind, restrictions: r, days, sites, reasons, notes }
}

const key = 'detoxxx.plan'
/** Kept in this browser so that the setup survives signing up. Removed as soon as it is used. */
export const saveDraft = (d: Draft) => { try { localStorage.setItem(key, JSON.stringify(d)); return true } catch { return false } }
export const clearDraft = () => { try { localStorage.removeItem(key) } catch {} }
export function loadDraft(): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(key) ?? 'null')
    return d && typeof d.days === 'number' && d.restrictions && Array.isArray(d.sites) ? d : null
  } catch { return null }
}
