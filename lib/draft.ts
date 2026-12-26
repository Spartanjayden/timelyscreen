import type { Kind, Restrictions } from './types'

/** The one setup there is. The database decides it too (`ts_private.restrictions`); only Reddit is a choice. */
export const blocker = (reddit: boolean): Restrictions => ({ web: true, install: true, account: true, ...(reddit && { reddit: true }) })
/** A setup made before signing up. `sites` is only used by the earlier modes. */
export type Draft = { kind: Kind; restrictions: Restrictions; days: number; sites: string[] }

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
