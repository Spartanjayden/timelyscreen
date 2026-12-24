# Implementation status

Updated December 24, 2026. This page is about the version that is **live now**. For the DETOXXX rebuild on the development branch, see PROJECT_STATUS.md.

**The site is live at https://timelyscreen.vercel.app, but new customers cannot join yet.** Supabase's built-in email only delivers to members of the owner's Supabase organization, so a stranger's sign-up is refused until an email provider is added. Checkout is closed until Stripe is connected.

## Where things are
| Part | State |
| --- | --- |
| Code | `main` holds the live version. The DETOXXX rebuild is on `claude/ecstatic-shannon-e7bm2z` |
| timelyscreen.vercel.app | Live since December 24, 2026 |
| Production database | Upgraded on December 24, 2026 with `20261224001130_commitment_engine.sql`. Checked afterwards: the one existing user is intact, there were no commitments to carry over, and signed-out callers are refused |
| Production sign-in settings | Links go to the live site and passwords need 10 characters. Our email templates are not installed, because Supabase's free tier only allows them with your own email provider. Its plain emails work, and are tested in `default-email.spec.ts` |

## Tested on the live site
On December 24, 2026, with a test account added directly to the production database and since deleted: sign in, add an iPhone, 11 guide steps, the recording played in full with both sequences decoded to the same code, start, early release refused by the production database, release through the operator function, the revealed code equal to the spoken one, remove the device, delete the account.

Not tested live: sign-up and password reset by email, payment, extending, and waiting out a full commitment.

## To release DETOXXX
1. Approve the release, and apply `20261224070624_support_history_recovery.sql` to production. It only adds, and the live version keeps working with it.
2. Merge the branch to `main`. Follow “Releasing a new version” in OPERATIONS.md.

## To open to customers, in order
1. Add an email provider in Supabase, then run `scripts/configure-production.mjs` again to install our templates and raise the email limit.
2. Sign up on the live site with an outside address.
3. Connect Stripe, following OPERATIONS.md.
4. Settle refunds, terms and privacy, and decide who answers support messages.
5. Complete the hardware checks in TEST_PLAN.md.

## Not verified
- Anything on a real iPhone, iPad or Mac, including the settings routes, the keypad and sound continuing behind the Settings app.
- Safari on a real device. The browser tests also run in desktop WebKit, which is not the same.
- Real Stripe. A stand-in answers in tests.
- The spoken clips by ear. Tests prove that the right clip plays at the right time, not that it is pronounced clearly.

## Test results
See TEST_PLAN.md for what each suite covers.
