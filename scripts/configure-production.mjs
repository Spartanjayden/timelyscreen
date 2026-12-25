// Applies the sign-in settings and email templates to a Supabase project. Shows what differs first.
//   SUPABASE_ACCESS_TOKEN=... node scripts/configure-production.mjs <project-ref> <https://site> [--apply]
import { readFileSync } from 'node:fs'

const [ref, site, flag] = process.argv.slice(2)
if (!ref || !site?.startsWith('https://')) throw new Error('Usage: configure-production.mjs <project-ref> <https://site> [--apply]')
const token = process.env.SUPABASE_ACCESS_TOKEN
const call = async (method, body) => {
  const r = await fetch(`https://api.supabase.com/v1/projects/${ref}/config/auth`, { method, body: body && JSON.stringify(body), headers: { 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) } })
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`)
  return r.json()
}
const template = (n) => readFileSync(new URL(`../supabase/templates/${n}.html`, import.meta.url), 'utf8')
const want = {
  site_url: site, uri_allow_list: [site, 'https://timelyscreen.vercel.app'].map((s) => s + '/**').join(','), password_min_length: 10, mailer_autoconfirm: false, rate_limit_email_sent: 100, mailer_secure_email_change_enabled: true,
  mailer_subjects_confirmation: 'Confirm your email address', mailer_templates_confirmation_content: template('confirmation'),
  mailer_subjects_recovery: 'Reset your password', mailer_templates_recovery_content: template('recovery'),
  mailer_subjects_email_change: 'Confirm your new email address', mailer_templates_email_change_content: template('email_change'),
}
const have = await call('GET')
const diff = Object.fromEntries(Object.entries(want).filter(([k, v]) => have[k] !== v))
for (const [k, v] of Object.entries(diff)) console.log(k, ':', String(have[k]).slice(0, 60).replace(/\n/g, ' '), '->', String(v).slice(0, 60).replace(/\n/g, ' '))
if (!Object.keys(diff).length) console.log('Already up to date.')
else if (flag === '--apply') {
  // Free projects cannot change templates until they use their own email provider.
  const isMail = ([k]) => /^mailer_(subjects|templates)_/.test(k)
  const pick = (f) => Object.fromEntries(Object.entries(diff).filter(f))
  const settings = pick((e) => !isMail(e)), mail = pick(isMail)
  if (Object.keys(settings).length) { await call('PATCH', settings); console.log('Settings applied.') }
  if (Object.keys(mail).length) await call('PATCH', mail).then(() => console.log('Email templates applied.'), (e) => { if (!e.message.includes('entitlement_required')) throw e; console.log('Email templates NOT applied: add an email provider in Supabase, then run this again.') })
} else console.log('Nothing changed. Add --apply to save.')
