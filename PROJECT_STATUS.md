# Project status

Updated December 29, 2026.

**The lockdown is live at https://detoxx.ca. Anyone can create an account**, and on December 25, 2026 the owner opened checkout and lockdowns on iOS 27 and 26. Payments go through the owner's Astroveda Stripe account. **There are no database backups yet.** What is left, in order: LAUNCH.md.

| | State |
| --- | --- |
| Development branch | `claude/ecstatic-shannon-e7bm2z` |
| Live site and database | One lockdown, below. Released December 24, 2026 |
| Tested by us on | A local copy of the whole stack, in Chromium, Firefox and desktop WebKit |
| Tested on an iPhone | The owner reports that everything passed. The exact versions and Apple's waiting time in round 2 are not written down yet |
| Open versions | On December 24, 2026 the owner asked to open lockdowns. iOS 27 and 26 are listed. Email works since December 25, 2026. The owner is on the support desk since December 25, 2026, so both are open. iPad and Mac are closed |

## Prices in Canadian dollars
December 30, 2026. **Built, not live.** Most visitors are in Canada. Same numbers as before, now CA$20, CA$90, CA$120 and CA$297. The currency is set once, in `lib/plans.ts`. Stripe needs new prices with the same lookup keys, and the billing portal has to list them, **before** the site is released: checkout only takes a price in that currency.

## Phase 11: a free trial
December 31, 2026. **Live**, with its database update. Not yet tried through real Stripe. The owner still has to confirm Stripe's trial reminder emails (LAUNCH.md).
- **7 days free** on a first monthly, six-month or annual plan. Stripe takes the card, and charges after 7 days unless they cancel. Once per account. Lifetime has no trial.
- **Up to 7 days per lockdown during the trial,** enforced by the database (`20261231030000_free_trial.sql`). “Pay today instead” skips the trial for a longer one.
- **Meta hears nothing about a trial or the payment after it.** `Purchase` is sent only when someone pays at checkout, so Meta will show fewer sales than there are. Reporting trials needs the owner's approval.
- **Homepage:** three steps from the guide, and a button that opens the phone's share sheet to save the link. We never see an address.
- **Reviews:** `lib/reviews.ts` is empty, so the section does not show. Only real words, with written permission and a line on how they came to use it.
- **Counting:** labels an ad adds to the homepage link are dropped once it opens, so the next page is counted.

## Phase 10: a homepage for ad visitors
December 29, 2026. **Live.** Not yet tried on a real iPhone. No change to sign-in, passcodes, recovery, the database, prices or billing.
- **Order:** headline and button, short demo, “Can’t I just turn it off?”, three steps with what to know first, privacy, plans, nine questions, slogan and button.
- **One button everywhere,** “Block porn on my iPhone”, to `/start`. On a phone it follows once the first one has gone, and hides whenever another is on screen.
- **Moved to `/demo`:** the six-step walkthrough and the voice practice. The crossed-out keypad is gone.
- **The headline** can change without touching code: MEASUREMENT.md.
- **The old homepage** is commit `894fc12`, and stays on Vercel as an earlier deployment that can be rolled back to.

## Phase 9: a porn blocker, and nothing else
December 26, 2026. **Live**, with its database update. The owner's decision: one product, one setup.
- **Always on, 24 hours a day:** Apple's filter for adult websites, no new apps, no Apple Account changes. The database sets these, whatever the browser sends (`20261226120000_porn_blocker.sql`).
- **Choices:** Reddit, and the length.
- **Length:** 7, 30, 60 and 90-day buttons, a slider to 90, or type any number up to the plan's limit. The one-week cap on a first lockdown is off since December 26, 2026, at the owner's request. We still suggest 7 days. `first_week` in `ts_private.settings` brings the cap back.
- **The homepage's first screen** says “Porn blocker for iPhone” above the headline, and shows the price and refund under the button. A browser test checks that the button and price stay clear of the ad notice on a phone.
- **The setup screen ends with a plan,** then goes to sign-up, or straight to payment for someone signed in. The plan is kept with the new account until the email is confirmed, so it survives opening the link in another browser. The setup itself does not: it stays in the browser it was made in.
- **One screen before signing up,** instead of six questions. Someone who used it is not asked again after adding a device.
- **Shorter guide:** the step about Always Allowed apps is gone, because only hours and app limits use that list. Other browsers, and Reddit's app if chosen, are deleted in it.
- **Shelved, not deleted:** `lib/shelved/README.md`.
- **Unchanged:** the passcode, the second Apple Account, the sealed file, the 72 hours, urgent requests, prices, and every existing commitment.
- **Not tested on an iPhone since this change.** The settings are ones the guide already used, but nobody has followed the shorter guide on a phone. IPHONE_TEST.md, round 4.
- **Meta:** on from the start in Canada outside Quebec, with a notice. The risk of using the pixel on a porn blocker is in META_AD_READINESS.md.

## Vercel Web Analytics
Live since December 26, 2026. Public pages only. MEASUREMENT.md.

## Phase 8: sign in with Google and Apple
Built and tested against a stand-in for Google and Apple, through the real local auth server. **Not tried with either of them yet**, and neither button shows until its provider is switched on in Supabase, which needs the owner's Google and Apple credentials. New people still confirm that they are an adult and accept the terms, on `/welcome`, before anything opens. How it behaves is in OPERATIONS.md.

## Phase 7: shorter copy
December 25, 2026. **Live**, with the emails. Same design, prices, lock and behaviour.
- **Homepage** went from 1,358 words to 674, with familiar headings and one slogan. The late-night timeline and the comparison table are gone. Their one unique point, that the lock can be beaten, is in the FAQ and on the security page.
- **Setup, dashboard, help, guides and errors** follow the same rules, now in CLAUDE.md. Terms and privacy are unchanged.
- **Emails** changed only in wording. The migration `20261225120000_shorter_emails.sql` and the sign-in templates are both applied to production.

## Phase 6: the site for cold visitors
December 25, 2026. Same brand, prices, lock and database. No migration.
- **Homepage** rebuilt around eight questions, from “what is this” to “how do I start”. It has a demo that visitors work themselves, a one-minute passcode challenge, and one action, “Set up my lockdown”.
- **New Security and recovery page**, and help became one place for every answer.
- **Pricing** leads with annual and monthly. Six months and lifetime are one tap away. The refund, renewal, devices, second Apple Account and first 7-day limit are shown before payment.
- **Fixed:** the homepage offered iPad and Mac, which are closed. A plan chosen before signing up was forgotten after the email link. The privacy page did not name Resend. The question about ads pushed the headline down.
- **How to judge it:** MEASUREMENT.md.

## Phase 5: one lockdown
**Can someone alone, who knows their own Apple password, lock this at 1 PM and not undo it at 2 AM? On our side, yes. On Apple's, it depends on round 2 of IPHONE_TEST.md:** how long Apple makes them wait to reset the second account's password with their own phone.

- **One product.** No modes. Everyone gets a random passcode by voice, a second Apple Account for recovery, a lock check, a sealed file, and a date that the server keeps.
- **We hold the second account's password,** encrypted. It is shown at two setup steps, then only with the passcode. We never ask for the everyday one.
- **One way to stop early:** ask, and wait 72 hours. A person can open it sooner for a real problem. Nothing opens by itself after 24 hours any more, so **someone has to read urgent requests every day**.
- **The saved file no longer undercuts an extension.** A lockdown can only be extended up to the day its file opens.
- **Closed by default.** Each device type and version opens in `settings.lockdown`. Until then we say so before payment, and offer nothing weaker.
- **Earlier commitments** keep their terms, screens and ways out.

## Phase 4: DETOXX
- **New name and position:** DETOXX, digital self-control software for websites, apps, social media and late nights. Same design, same lock.
- **Setup questions** now ask about preferences: what, when, how long, how firmly.
- **Every public page** has its own title, description and link preview.
- **Meta measurement:** the pixel ID was set for production on December 25, 2026, at the owner’s request. The owner added `META_CAPI_TOKEN` the same day, which turns on sign-ups, checkouts and purchases. No real purchase has been reported yet. The owner asked for the pixel and the Conversions API on December 24, 2026, after our advice against them. It covers visits, sign-ups, checkouts and purchases, never anything about setup or a lockdown. It has only met a stand-in. META_AD_READINESS.md has the details.
- **Drafts** for the Facebook Page, Instagram and ads are in SOCIAL_AND_AD_DRAFTS.md. Nothing is published.

## Built
Brand, homepage, setup questions, guide, practice, dashboard, support desk, emergency requests, sealed copy, and all eleven audit issues except real email delivery. FEATURE_PARITY.md has the evidence for each.

The split password was built, never offered, and is now withdrawn.

## Test results, December 25, 2026
| Suite | Result |
| --- | --- |
| Unit | 28 passed |
| Database | 101 passed |
| Browser: Chromium | All passed, including the new homepage and the lockdown |
| Browser: Firefox and desktop WebKit | The pages and journeys changed on this day passed. The whole suite last passed there on December 24 |
| The version before this one, on the new database | 54 passed, so the migration could go in first |

Found and fixed on the way: a homepage line that ran off small phones, and Meta's cookie surviving a “no” in WebKit. Once anyone has a lockdown, the site cannot go back to the version before it (OPERATIONS.md).

Three more browser tests run only with Supabase's default emails, and are skipped here. Stripe and Meta are stand-ins in all of these. Firefox needs a sound device: on a machine without one, start PulseAudio with a null sink first.

## Known gaps
- Every Screen Time path is written from Apple's pages. We have not seen the phones' screens, so IPHONE_TEST.md asks for any that differ.
- Someone determined can remember the code, record the voice, save the password, use another device or erase this one.
- That the lock opened, and that the second account was entered, are the customer's word. We cannot see the device.
- Apple may refuse a second account or a reused phone number, and does not publish its limits.
- “About 20 minutes” for setup is an estimate, made before the second account was added.
- Whether people forget the code is untested. `/voice-test` is ready for about 12 people.
- Spoken instructions are English only, and there is no visual alternative. A helper route exists.
