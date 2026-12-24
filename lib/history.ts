import type { Past } from './types'

const day = 864e5
/** Whole days that have passed in one commitment. This counts time, never what happened in it. */
export function daysIn(p: Past, now: number) {
  if (p.endedEarlyAt) return Math.min(p.days, p.doneDays + Math.max(0, Math.floor((Date.parse(p.endedEarlyAt) - (Date.parse(p.endsAt) - (p.days - p.doneDays) * day)) / day)))
  const left = Math.max(0, Math.ceil((Date.parse(p.endsAt) - now) / day))
  return Math.max(p.doneDays, p.days - left)
}
export const isRunning = (p: Past, now: number) => !p.endedEarlyAt && Date.parse(p.endsAt) > now
export function totals(history: Past[], now: number) {
  return {
    committed: history.reduce((a, p) => a + daysIn(p, now), 0),
    longest: Math.max(0, ...history.map((p) => p.doneDays)),
    running: history.filter((p) => isRunning(p, now)).length,
  }
}
export const milestones = [1, 3, 7, 14, 30, 60, 90, 180, 365]
/** The next round number inside this commitment, and when it falls. */
export function nextMilestone(startedAt: string, unlockAt: string, now: number) {
  const start = Date.parse(startedAt), end = Date.parse(unlockAt)
  const n = milestones.find((m) => start + m * day > now && start + m * day < end)
  return n ? { days: n, at: new Date(start + n * day).toISOString() } : null
}
