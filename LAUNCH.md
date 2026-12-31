# Launch checklist

In order. Steps marked **Owner** need an account, a payment or a decision that only the owner can make.

## 1. Decide
- [ ] **Owner:** approve the new wording on `/privacy` and `/terms`. It says that we store the second Apple Account's password.
- [ ] **Owner:** fill in the results table in IPHONE_TEST.md, with the time from round 2 and the exact versions.
- [ ] **Owner:** decide who answers urgent requests, every day. Without them, an urgent request waits three days.

## 2. Domain and email
- [x] detoxx.ca is connected. DNS is at Hover. The site and its links use it, and timelyscreen.vercel.app still works.
- [x] Resend sends for detoxx.ca, from `hello@detoxx.ca`: sign-in emails through Supabase's SMTP settings, our own messages with the Vault secret `email_api_key`.
- [x] Alerts go to `support@detoxx.ca`, which is read in Resend, by the owner's choice.
- [ ] Sign up with an ordinary address, such as Gmail or iCloud, and check that the emails arrive and are not in spam.

## 3. Backups
**Losing the database means losing every customer's passcode and password.** The free Supabase plan has no backups.
- [ ] **Owner:** move to a Supabase plan with daily backups.
- [ ] Restore one backup into a separate project, and check that a test passcode can be read there.

## 4. Release the new version
Done December 24, 2026.

## 5. Payments
The owner chose to use the existing Stripe account, Astroveda. On December 25, 2026 the live product, four prices (lookup keys `timelyscreen_*`), customer portal and webhook were made there, for detoxx.ca.
- [ ] **Owner:** finish Stripe's identity check. Payouts are off until then.
- [x] **Owner:** change the account's public name, website, description and statement descriptor to DETOXX.
- [x] **Owner:** roll the DETOXX webhook's signing secret, and save the new one in Supabase Vault as `stripe_webhook_secret`.
- [x] **Owner:** save the live key in Vercel as `STRIPE_SECRET_KEY`, for Production only. Redeploy.
- [ ] **Owner:** turn off Astroveda's webhook if that site is closed. It gets DETOXX customers' purchase events too.
- [ ] **Owner:** get Stripe's approval in writing. Its rules [restrict adult content](https://stripe.com/legal/restricted-businesses) and do not mention tools for blocking it.
- [ ] **Owner, now that the free trial is live:** in Stripe, under Settings, Billing, Subscriptions and emails, turn on the reminder for trials that are ending. [Card networks require it](https://docs.stripe.com/billing/subscriptions/trials/manage-trial-compliance).
- [ ] Buy one plan with a real card, check that access arrives, cancel and refund. Checkout only opens together with lockdowns, so this comes right after someone joins the support desk.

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
The owner asked to open on December 24, 2026, and iOS 27 and 26 are listed. **Lockdowns start by themselves once email works and someone is on the support desk, so finish backups first.** To change the list:
```sql
update ts_private.settings set value = 'iphone:27' where key = 'lockdown'; -- for example 'iphone:27,iphone:26'
```
- [ ] Check that `/pricing` names those versions. To pause at any time, set the value to `''`. Running lockdowns carry on, and people still get everything back.

## 9. Meta ads
- [ ] **Owner:** approve “Ads and Meta” on the privacy page, and have a lawyer read it.
- [x] **Owner:** in Meta Events Manager open **Detox**, then Settings, then Conversions API, and generate an access token. Put it straight into Vercel as `META_CAPI_TOKEN`, for Production only. Never send it by chat or email.
- [x] In Vercel, for Production only, set `META_PIXEL_ID` to `1943755686619795`. Redeploy, because the security policy is made during the build.
- [ ] In the dataset's settings, turn off automatic advanced matching and automatic events.
- [ ] Set `META_TEST_CODE` to the code under Test events, and redeploy. Visit, sign up and buy once, and check that visits show as deduplicated. Then remove it and redeploy.
- [ ] Verify the domain in Meta Business settings.
- [ ] Run ads only once checkout is open and the first real customers have finished a lockdown. See META_AD_READINESS.md.
