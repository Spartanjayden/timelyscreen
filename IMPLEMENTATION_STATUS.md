# Implementation status

Updated December 24, 2026. DETOXXX went live on this date, and was replaced by DETOXX later the same day. See PROJECT_STATUS.md for what comes next.

**The site is live at https://timelyscreen.vercel.app, but new customers cannot join yet.** Supabase's built-in email only delivers to members of the owner's Supabase organization, so a stranger's sign-up is refused until an email provider is added. Checkout is closed until Stripe is connected.

## Where things are
| Part | State |
| --- | --- |
| Code | `main` holds the live version, DETOXX. Development happens on `claude/ecstatic-shannon-e7bm2z` |
| timelyscreen.vercel.app | Live since December 24, 2026 |
| Production database | Upgraded on December 24, 2026 with `20261224001130_commitment_engine.sql`. Checked afterwards: the one existing user is intact, there were no commitments to carry over, and signed-out callers are refused |
| Second upgrade | `20261224070624_support_history_recovery.sql`, December 24, 2026. The existing accounts, device and held passcode were compared before and after, and are identical |
| Third upgrade | `20261224204651_strict_commitment.sql`, December 24, 2026. The accounts, device and held passcode were compared before and after, and are identical. The device keeps its earlier terms, and Strict is off |
| Production sign-in settings | Links go to the live site and passwords need 10 characters. Our email templates are not installed, because Supabase's free tier only allows them with your own email provider. Its plain emails work, and are tested in `default-email.spec.ts` |

## Tested on the live site
On December 24, 2026, after the DETOXXX release, with a test account added directly to the production database and since deleted: sign in, add an iPhone, 12 guide steps, the recording with both sequences decoded to the same code, start, download the sealed file, ask for an emergency release and see it wait, cancel it, release through the operator function, and the returned code equal to the spoken one.

Again after the DETOXX release, with another deleted test account: sign in, Strict shown as not available and impossible to choose, 12 guide steps, the recording, start, the sealed file, and the first-hour undo returning the spoken code.

Not tested live: sign-up and password reset by email, payment, extending, and waiting out a full commitment.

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
