'use server'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { api, currentUser, offers } from './api'
import { safePath } from './format'
import { tell, visitor } from './meta'
import { lookupKey, plans } from './plans'
import { brand } from './brand'
import { siteUrl } from './site'
import { isSocial, mustAgree } from './social'
import { billingOpen, stripe } from './stripe'
import { supabase } from './supabase'
import type { Code, Device, Result } from './types'

export type FormState = { error?: string; notice?: string; email?: string }
const text = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

// -------------------------------------------------------------- account access

const authMessages: Record<string, string> = {
  invalid_credentials: 'That email and password don’t match. Try again, or reset your password.',
  email_not_confirmed: 'Confirm your email first. Check your inbox, or request a new link below.',
  over_email_send_rate_limit: 'We’ve sent several emails already. Wait a few minutes, then try again.',
  over_request_rate_limit: 'Too many attempts. Wait a few minutes, then try again.',
  weak_password: 'Choose a stronger password. Use at least 10 characters and avoid common phrases.',
  same_password: 'Choose a password you haven’t used here before.',
  email_address_invalid: 'Check your email address and try again.',
  email_address_not_authorized: 'We cannot send email to new customers yet, so new accounts are not open. Please try again soon.',
  signup_disabled: 'New accounts are closed at the moment.',
}
const authError = (e: { code?: string }) => authMessages[e.code ?? ''] ?? 'Something went wrong. Please try again in a moment.'

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const email = text(form, 'email'), password = String(form.get('password') ?? '')
  if (password.length < 10) return { email, error: 'Use at least 10 characters for your password.' }
  if (form.get('adult') !== 'on') return { email, error: 'Confirm that you are an adult setting up your own device.' }
  const db = await supabase(), who = await visitor()
  // Kept with the account until the address is confirmed, which may happen in another browser.
  const { data, error } = await db.auth.signUp({ email, password, options: { emailRedirectTo: siteUrl() + '/auth/confirm', ...(who && { data: { ads: who } }) } })
  if (error) return { email, error: authError(error) }
  const id = data.user?.identities?.length ? data.user.id : null // none: the address already has an account
  if (who && id) after(() => tell('Lead', { id: 'lead-' + id, page: '/signup', who, email, user: id }))
  if (data.session) redirect(safePath(form.get('next')))
  // The email link is the same for everyone, so a chosen plan waits in this browser. See auth/confirm.
  const plan = plans.find((p) => form.get('next') === '/pricing?plan=' + p.id)
  if (plan) (await cookies()).set('plan', plan.id, { httpOnly: true, sameSite: 'lax', secure: process.env.VERCEL === '1', path: '/auth', maxAge: 86400 })
  redirect('/signup?sent=' + encodeURIComponent(email))
}
export async function resend(_: FormState, form: FormData): Promise<FormState> {
  const email = text(form, 'email')
  const db = await supabase()
  const { error } = await db.auth.resend({ type: 'signup', email, options: { emailRedirectTo: siteUrl() + '/auth/confirm' } })
  return error ? { email, error: authError(error) } : { email, notice: 'We sent a new link. The newest email is the one that works.' }
}
export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const email = text(form, 'email')
  const db = await supabase()
  const { error } = await db.auth.signInWithPassword({ email, password: String(form.get('password') ?? '') })
  if (error) return { email, error: authError(error) }
  redirect(safePath(form.get('next')))
}
/** Sends the browser to Google or Apple. They bring it back to auth/callback. */
export async function social(form: FormData): Promise<void> {
  const provider = form.get('provider'), next = safePath(form.get('next'))
  if (!isSocial(provider)) redirect('/login')
  const { data } = await (await supabase()).auth.signInWithOAuth({ provider, options: { redirectTo: siteUrl() + '/auth/callback?next=' + encodeURIComponent(next), skipBrowserRedirect: true } })
  redirect(data.url ?? '/login?link=failed')
}
/** The part of the sign-up form that Google and Apple leave out. Only now is it a new account, so only now is it reported as one. */
export async function agree(_: FormState, form: FormData): Promise<FormState> {
  if (form.get('adult') !== 'on') return { error: 'Confirm that you are an adult setting up your own device.' }
  const user = await currentUser(), next = safePath(form.get('next'))
  if (!user) redirect('/login?next=' + encodeURIComponent(next))
  if (mustAgree(user)) {
    const { error } = await (await supabase()).auth.updateUser({ data: { agreed: new Date().toISOString() } })
    if (error) return { error: authError(error) }
    const who = await visitor()
    if (who) after(() => Promise.all([
      tell('Lead', { id: 'lead-' + user.id, page: '/signup', who, email: user.email, user: user.id }),
      tell('CompleteRegistration', { id: 'joined-' + user.id, page: '/signup', who, email: user.email, user: user.id }),
    ]))
  }
  redirect(next)
}
export async function signOut() {
  const db = await supabase()
  await db.auth.signOut({ scope: 'local' })
  redirect('/')
}
export async function forgot(_: FormState, form: FormData): Promise<FormState> {
  const email = text(form, 'email')
  const db = await supabase()
  const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: siteUrl() + '/auth/confirm?next=/reset' })
  if (error) return { email, error: authError(error) }
  return { email, notice: 'If that address has an account, a reset link is on its way. It works once and expires in an hour.' }
}
export async function setPassword(_: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get('password') ?? '')
  if (password.length < 10) return { error: 'Use at least 10 characters.' }
  const db = await supabase()
  const { error } = await db.auth.updateUser({ password })
  if (error) return { error: authError(error) }
  await db.auth.signOut({ scope: 'others' })
  if (form.get('then') === 'dashboard') redirect('/dashboard')
  return { notice: 'Password changed. Other browsers have been signed out.' }
}
export async function setEmail(_: FormState, form: FormData): Promise<FormState> {
  const db = await supabase()
  const { error } = await db.auth.updateUser({ email: text(form, 'email') }, { emailRedirectTo: siteUrl() + '/auth/confirm?next=/account' })
  return error ? { error: authError(error) } : { notice: 'Check both your old and new inbox. The change takes effect once you confirm in each.' }
}
export async function deleteAccount(_: FormState, form: FormData): Promise<FormState> {
  const user = await currentUser()
  if (!user) redirect('/login')
  if (text(form, 'confirm').toLowerCase() !== user.email?.toLowerCase()) return { error: 'Type your email address exactly to confirm.' }
  const db = await supabase()
  const { data: ids } = await db.rpc('ts_billing_ids')
  const { data: held } = await db.rpc('ts_api', { op: 'overview', args: {} })
  if (held?.devices.some((d: Device) => !['draft', 'configuring', 'ready_for_passcode', 'completed'].includes(d.status)))
    return { error: 'We still hold a passcode for one of your devices. Finish with that device first, or you could be locked out of its settings.' }
  // Stop future payments before the account that owns them disappears.
  if (ids?.subscription) {
    if (!billingOpen()) return { error: 'We could not cancel your subscription just now. Please contact support.' }
    try {
      await stripe().subscriptions.cancel(ids.subscription)
    } catch {
      return { error: 'We could not cancel your subscription just now, so nothing was deleted. Please try again.' }
    }
  }
  const r = await api('delete_account')
  if (!r.ok) return { error: r.message }
  await db.auth.signOut({ scope: 'local' })
  redirect('/?deleted=1')
}
export async function support(_: FormState, form: FormData): Promise<FormState> {
  const message = text(form, 'message').slice(0, 4000), email = text(form, 'email'), topic = text(form, 'topic')
  if (message.length < 10) return { email, error: 'Add a little more detail so that we can help.' }
  type Sent = { reference: string; mail: boolean }
  const user = await currentUser()
  let sent: Sent
  if (user) {
    const r = await api<Sent>('support', { message, topic })
    if (!r.ok) return { error: r.message }
    sent = r.data
  } else {
    const { data, error } = await (await supabase()).rpc('ts_contact', { sender: email, body: message, topic })
    if (error) return { email, error: error.code === 'P0001' ? error.message : 'We couldn’t save your message. Please try again.' }
    sent = data
  }
  if (user) revalidatePath('/support')
  // Never promise an email while no provider is connected.
  return { notice: `We have your message. Your reference is ${sent.reference}. ${sent.mail ? 'We sent you a copy, and will reply to the same address.' : user ? 'Our reply will appear on this page.' : 'Keep it. Email replies are not switched on yet, so create an account if you can: replies also appear on this page when you are signed in.'}` }
}
export async function replyToTicket(_: FormState, form: FormData): Promise<FormState> {
  const r = await api('ticket_reply', { ticket: text(form, 'ticket'), message: text(form, 'message').slice(0, 4000) })
  if (!r.ok) return { error: r.message }
  revalidatePath('/support')
  return { notice: 'Sent.' }
}
/** Refused by the database for anyone who is not an operator. */
export async function operate(_: FormState, form: FormData): Promise<FormState> {
  const op = text(form, 'op')
  if (!['reply', 'close', 'release'].includes(op)) return { error: 'Unknown action.' }
  const { error } = await (await supabase()).rpc('ts_operator', { op, args: { id: text(form, 'id'), body: text(form, 'body').slice(0, 4000) } })
  if (error) return { error: error.code === 'P0001' ? error.message : 'That did not save. Please try again.' }
  revalidatePath('/operator')
  return { notice: 'Done.' }
}

/** Ad measurement, on or off for this browser. The button removes Meta's own cookies. */
export async function chooseAds(form: FormData): Promise<void> {
  (await cookies()).set('ads', form.get('ads') === 'yes' ? 'yes' : 'no', { httpOnly: true, sameSite: 'lax', secure: process.env.VERCEL === '1', path: '/', maxAge: 180 * 86400 })
}

// -------------------------------------------------------------- devices

const deviceOps = ['account_ready', 'stop', 'version', 'practiced', 'proved', 'setup_wrong', 'change_mind', 'emergency', 'emergency_confirm', 'emergency_cancel', 'rename', 'configure', 'progress', 'ready', 'played', 'interrupted', 'resolve', 'activate', 'extend', 'complete', 'restart', 'remove'] as const
export async function deviceAction(op: (typeof deviceOps)[number], id: string, args: object = {}): Promise<Result<Device>> {
  if (!deviceOps.includes(op)) return { ok: false, code: 'invalid', message: 'Unknown action.' }
  const r = await api<Device>(op, { ...args, id })
  if (r.ok && op !== 'progress') revalidatePath('/dashboard')
  return r
}
/** The password for the second Apple Account. The database stops showing it once a lockdown starts. */
export const accountPassword = async (id: string) => api<{ password: string; earlier: string[] }>('account', { id })
export const revealCode = async (id: string) => api<Code>('reveal', { id })
export async function addDevice(_: FormState, form: FormData): Promise<FormState> {
  const r = await api<Device>('create', { name: text(form, 'name'), kind: text(form, 'kind'), os: text(form, 'os') })
  if (!r.ok) return { error: r.message }
  redirect('/devices/' + r.data.id)
}

// -------------------------------------------------------------- billing

export async function checkout(_: FormState, form: FormData): Promise<FormState> {
  const plan = plans.find((p) => p.id === form.get('plan'))
  if (!plan) return { error: 'Choose a plan.' }
  const user = await currentUser()
  if (!user) redirect('/signup?next=' + encodeURIComponent('/pricing?plan=' + plan.id))
  if (mustAgree(user)) redirect('/welcome?next=' + encodeURIComponent('/pricing?plan=' + plan.id))
  if (!billingOpen()) return { error: 'Checkout is not open yet.' }
  // Nobody pays for something they could not use today.
  if (!(await offers()).selling) return { error: 'New lockdowns are not open yet, so there is nothing to buy. You have not been charged.' }
  const db = await supabase()
  const { data: ids, error } = await db.rpc('ts_billing_ids')
  if (error) return { error: 'We could not check your current plan. Please try again.' }
  let url: string | null = null
  const who = await visitor()
  try {
    const s = stripe()
    if (ids?.subscription && plan.months) {
      // Changing between subscriptions happens in the portal, so nobody ends up paying twice.
      url = (await s.billingPortal.sessions.create({ customer: ids.customer, return_url: siteUrl() + '/account' })).url
    } else {
      const { data: [price] } = await s.prices.list({ lookup_keys: [lookupKey(plan.id)], active: true, limit: 1 })
      if (!price) throw new Error('missing price')
      const metadata = { user_id: user.id }
      const session = await s.checkout.sessions.create({
        mode: plan.months ? 'subscription' : 'payment',
        line_items: [{ price: price.id, quantity: 1 }],
        client_reference_id: user.id,
        // The webhook reports the purchase, and only if these say that the visitor allowed it.
        metadata: { ...metadata, ...(who && { ads: 'yes', plan: plan.id, ...who }) },
        ...(ids?.customer ? { customer: ids.customer } : { customer_email: user.email }),
        ...(plan.months ? { subscription_data: { metadata } } : { payment_intent_data: { metadata }, ...(!ids?.customer && { customer_creation: 'always' as const }) }),
        // The Stripe account belongs to another business, so say here whose checkout this is.
        branding_settings: { display_name: brand.name, button_color: '#ff3b1d' },
        success_url: siteUrl() + '/dashboard?checkout=done',
        cancel_url: siteUrl() + '/pricing',
      })
      url = session.url
      if (who) after(() => tell('InitiateCheckout', { id: 'start-' + session.id, page: '/pricing', who, email: user.email, user: user.id, data: { currency: 'USD', value: plan.cents / 100, content_name: plan.id } }))
    }
  } catch (e) {
    console.error('checkout failed', (e as { code?: string }).code ?? 'unknown')
  }
  if (!url) return { error: 'Checkout could not be opened. You have not been charged. Please try again.' }
  redirect(url)
}
export async function portal(): Promise<void> {
  const db = await supabase()
  const { data: ids } = await db.rpc('ts_billing_ids')
  let url = '/account?billing=unavailable'
  if (ids?.customer && billingOpen()) {
    try {
      url = (await stripe().billingPortal.sessions.create({ customer: ids.customer, return_url: siteUrl() + '/account' })).url
    } catch {
      console.error('portal failed')
    }
  }
  redirect(url)
}
