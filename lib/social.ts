import 'server-only'
import type { User } from '@supabase/supabase-js'
import { accountsOff, supabaseKey, supabaseUrl } from './supabase'

export const socialNames = { google: 'Google', apple: 'Apple' } as const
export type Social = keyof typeof socialNames
export const isSocial = (v: unknown): v is Social => typeof v === 'string' && Object.hasOwn(socialNames, v)

/** Which buttons to show. Supabase says what is switched on, so turning one on or off there needs no release. None, if we cannot tell. */
export async function socials(): Promise<Social[]> {
  if (accountsOff) return []
  try {
    const r = await fetch(supabaseUrl + '/auth/v1/settings', { headers: { apikey: supabaseKey }, next: { revalidate: 60 }, signal: AbortSignal.timeout(3000) })
    const { external } = await r.json()
    return (Object.keys(socialNames) as Social[]).filter((p) => external?.[p] === true)
  } catch { return [] }
}
/** An account made with a button skipped the sign-up form, so its owner has not yet said that they are an adult or accepted the terms. */
export const mustAgree = (u: User) => Boolean(u.app_metadata.provider && u.app_metadata.provider !== 'email' && !u.user_metadata.agreed)
/** The providers this person can sign in with, by name. */
export const signsInWith = (u: User | null) => (u?.identities ?? []).map((i) => i.provider).filter(isSocial).map((p) => socialNames[p])
