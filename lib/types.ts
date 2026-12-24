export type Status =
  | 'draft' | 'configuring' | 'ready_for_passcode' | 'passcode_issued' | 'awaiting_confirmation'
  | 'recovery_required' | 'active' | 'extended' | 'expired' | 'revealed' | 'completed'
export type Kind = 'iphone' | 'ipad' | 'mac'
export type Os = '27' | '26'
export type Recovery = 'own' | 'partner'
/** What the customer chose to restrict. Website addresses are never sent to the server. */
export type Restrictions = {
  web?: boolean
  sites?: boolean
  install?: boolean
  remove?: boolean
  account?: boolean
  limits?: number // minutes a day
  schedule?: [string, string]
}
export type Device = {
  id: string
  name: string
  kind: Kind
  os: Os
  status: Status
  days: number | null
  recovery: Recovery | null
  restrictions: Restrictions
  guideStep: number
  issuedAt: string | null
  startedAt: string | null
  unlockAt: string | null
  extensions: number
  purgeAfter: string | null
  hasCode: boolean
  earlierCodes: number
}
export type Account = {
  plan: PlanId | null
  status: string
  periodEnd: string | null
  cancelAtPeriodEnd: boolean
  customer: boolean
  entitled: boolean
  maxDevices: number
  maxDays: number
}
export type PlanId = 'monthly' | 'semiannual' | 'annual' | 'lifetime'
export type Overview = { now: string; account: Account; devices: Device[] }
export type Result<T = unknown> = { ok: true; data: T } | { ok: false; code: string; message: string }

export const kindName: Record<Kind, string> = { iphone: 'iPhone', ipad: 'iPad', mac: 'Mac' }
export const osName = (kind: Kind, os: Os) =>
  `${{ iphone: 'iOS', ipad: 'iPadOS', mac: 'macOS' }[kind]} ${os === '27' ? '27' : '26 or earlier'}`
