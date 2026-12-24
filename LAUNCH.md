# Launch checklist

In order. Steps marked **Owner** need an account, a payment or a decision that only the owner can make.

## 1. Decide
- [ ] **Owner:** approve the new wording on `/privacy` and `/terms`. It says that we store the second Apple Account's password.
- [ ] **Owner:** fill in the results table in IPHONE_TEST.md, with the time from round 2 and the exact versions.
- [ ] **Owner:** decide who answers urgent requests, every day. Without them, an urgent request waits three days.

## 2. Domain and email
- [ ] **Owner:** buy the domain. Add it in Vercel, set `SITE_URL` there, and run `scripts/configure-production.mjs`. Then:
```sql
update ts_private.settings set value = 'https://your-domain' where key = 'site_url';
```
- [ ] **Owner:** create an account with an email provider and verify the domain. Resend works without changes.
- [ ] Supabase › Authentication › SMTP: add the provider, for confirmation and reset emails.
- [ ] For our own messages, in the Supabase SQL editor:
```sql
select vault.create_secret('<api key>', 'email_api_key');
update ts_private.settings set value = 'DETOXX <hello@your-domain>' where key = 'mail_from';
update ts_private.settings set value = 'support@your-domain' where key = 'team_email';
```
- [ ] Set `EMAIL_READY=1` in Vercel. Until then the sign-up page says that emails may not arrive.
- [ ] Sign up with an address outside the team, and check that every email arrives and is not in spam.

## 3. Backups
**Losing the database means losing every customer's passcode and password.** The free Supabase plan has no backups.
- [ ] **Owner:** move to a Supabase plan with daily backups.
- [ ] Restore one backup into a separate project, and check that a test passcode can be read there.

## 4. Release the new version
- [ ] **Owner:** approve the release. It brings the new database rules and the new site, with every version still closed.
- [ ] Follow “Releasing a new version” in OPERATIONS.md.

## 5. Payments
- [ ] **Owner:** open the Stripe account with the business's legal details, bank account, website and a support email.
- [ ] **Owner:** get Stripe's approval in writing. Its rules [restrict adult content](https://stripe.com/legal/restricted-businesses) and do not mention tools for blocking it.
- [ ] With a **test** key, run the script below, put the key in Vercel as `STRIPE_SECRET_KEY`, and run the SQL it prints. Then buy, change, cancel and refund each plan with a test card. This script has only met a stand-in for Stripe.
```bash
STRIPE_SECRET_KEY=sk_test_... SITE_URL=https://your-domain node scripts/setup-stripe.mjs
```
- [ ] **Owner:** repeat with the live key and `--live`, then make one real purchase and refund it.

## 6. Support and safety
- [ ] Give the person who answers a sign-in for `/operator` (OPERATIONS.md), and have them practise one urgent request.
- [ ] Turn on two-step sign-in for Supabase, Vercel, GitHub, Stripe, the domain and the email provider. No shared logins.
- [ ] In Supabase, turn on a captcha for sign-ups, and leaked password protection if the plan includes it.

## 7. Legal
- [ ] **Owner:** add the business's legal name and address to the terms.
- [ ] **Owner:** have the terms, privacy page, 7-day refund and the name DETOXX reviewed. Ask specifically about storing the second account's password, and about Apple's terms for a second account.

## 8. Trial, then open
- [ ] Run a one-day lockdown on a spare phone, from sign-up to getting both the passcode and the password back.
- [ ] Correct any guide step that did not match the phone.
- [ ] **Owner:** approve opening. Then list only what passed:
```sql
update ts_private.settings set value = 'iphone:27' where key = 'lockdown'; -- for example 'iphone:27,iphone:26'
```
- [ ] Check that `/pricing` names those versions. To pause at any time, set the value to `''`. Running lockdowns carry on, and people still get everything back.

## 9. Meta ads
- [ ] **Owner:** approve “Ads and Meta” on the privacy page, and have a lawyer read it.
- [ ] **Owner:** in Meta Events Manager open **Detox**, then Settings, then Conversions API, and generate an access token. Put it straight into Vercel as `META_CAPI_TOKEN`, for Production only. Never send it by chat or email.
- [ ] In Vercel, for Production only, set `META_PIXEL_ID` to `1943755686619795`. Redeploy, because the security policy is made during the build.
- [ ] In the dataset's settings, turn off automatic advanced matching and automatic events.
- [ ] Set `META_TEST_CODE` to the code under Test events, and redeploy. Visit, sign up and buy once, and check that visits show as deduplicated. Then remove it and redeploy.
- [ ] Verify the domain in Meta Business settings.
- [ ] Run ads only once checkout is open and the first real customers have finished a lockdown. See META_AD_READINESS.md.
