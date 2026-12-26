export type Status =
  | 'draft' | 'configuring' | 'ready_for_passcode' | 'passcode_issued' | 'awaiting_confirmation'
  | 'recovery_required' | 'active' | 'extended' | 'expired' | 'revealed' | 'completed'
export type Kind = 'iphone' | 'ipad' | 'mac'
export type Os = '27' | '26'
export type Recovery = 'own' | 'partner' | 'solo' | 'skip' | 'second'
/** What is restricted. A new lockdown has web, install and account, and perhaps reddit. The rest is shelved. */
export type Restrictions = {
  web?: boolean
  sites?: boolean
  /** The only optional part of a new lockdown. */
  reddit?: boolean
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
  hasShare: boolean
  sealedUntil: string | null
  /** Everything below is missing until the newest migration has run. */
  rules?: 1 | 2 | 3
  /** The second Apple Account, in a lockdown. Its password is never part of this. */
  hasAccount?: boolean
  accountReady?: boolean
  /** Whether the passcode and password read back, asked just before a lockdown starts. */
  held?: boolean | null
  /** Days that can be added before the sealed file opens. */
  canAdd?: number | null
  provedAt?: string | null
  proofs?: number
  spareSaved?: boolean
  exits?: { fixUntil: string | null; mindFrom: string | null; endsFirst: boolean; helpOpensAlone: boolean } | null
  emergency: { stage: 'confirm' | 'waiting' | 'open' | 'review'; kind?: 'help' | 'mind' | 'stop'; urgent?: boolean; requestedAt?: string; releaseAt?: string; closesAt?: string } | null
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
export type Past = { id: string; device: string; kind: Kind; startedAt: string; endsAt: string; days: number; doneDays: number; extensions: number; endedEarlyAt: string | null }
export type Ticket = { id: string; reference: string; topic: string; status: 'open' | 'answered' | 'closed'; createdAt: string; updatedAt: string; events: { at: string; author: 'customer' | 'team'; body: string }[] }
export type Overview = { now: string; account: Account; devices: Device[]; history?: Past[]; practiced?: boolean; mail?: boolean; soloLock?: boolean; strict?: string[]; strictFirst?: boolean; lockdown?: string[]; lockdownFirst?: boolean; modes?: boolean; operator?: boolean }
export type Code = { code: string; earlier: string[]; share?: string | null; account?: string; earlierAccounts?: string[] }
export type Result<T = unknown> = { ok: true; data: T } | { ok: false; code: string; message: string }

export const kindName: Record<Kind, string> = { iphone: 'iPhone', ipad: 'iPad', mac: 'Mac' }
export const osName = (kind: Kind, os: Os) =>
  `${{ iphone: 'iOS', ipad: 'iPadOS', mac: 'macOS' }[kind]} ${os === '27' ? '27' : '26'}`
