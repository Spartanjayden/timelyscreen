# Implementation status

Updated December 24, 2026.

**The app is built and passes its tests on a local copy of the production stack. It is not ready for paying customers yet.** The items below need an account, a decision or a device that only the owner has.

## Where things are
| Part | State |
| --- | --- |
| Code | On branch `claude/ecstatic-shannon-e7bm2z`. Not merged to `main` |
| Preview | Builds and serves the branch on Vercel. It uses the production database. Signing in there has not been tested |
| timelyscreen.vercel.app | Still the old release, which returns 404. No framework was set for the project, so only `public/` was published. `vercel.json` fixes it |
| Production database | Upgraded on December 24, 2026 with `20261224001130_commitment_engine.sql`. Checked afterwards: the one existing user is intact, there were no commitments to carry over, and signed-out callers are refused |
| Production sign-in settings | Emails still link to localhost. `scripts/configure-production.mjs` shows and applies the change |

## To go live, in order
1. Apply the sign-in settings.
2. Merge the branch to `main`, which deploys it.
3. Repeat the customer journey on the live address with a test account.
4. Follow OPERATIONS.md for email, Stripe, policies and support.
5. Complete the hardware checks in TEST_PLAN.md.

## Not verified
- Anything on a real iPhone, iPad or Mac, including the settings routes, the keypad and sound continuing behind the Settings app.
- Safari. The browser tests use Chromium.
- Real Stripe. A stand-in answers in tests.
- The spoken clips by ear. Tests prove that the right clip plays at the right time, not that it is pronounced clearly.
- The walkthrough video, which was not available.

## Test results
See TEST_PLAN.md for what each suite covers.
