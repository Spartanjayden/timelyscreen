# Project status

Updated December 24, 2026.

**DETOXXX is live at https://timelyscreen.vercel.app, but strangers cannot join yet**, because no email provider is connected. Checkout is closed.

| | State |
| --- | --- |
| Branch | `claude/ecstatic-shannon-e7bm2z` |
| Live site and database | Released December 24, 2026, and checked with a test account that has since been deleted |
| Tested on | A local copy of the whole stack, in Chromium, Firefox and desktop WebKit |
| Tested on an iPhone | **No** |

## Phase 3, on the branch only: a commitment that holds at 2 AM
**Can someone alone lock this for 30 days, keep their Apple Account, and not undo it in 30 seconds? On our side, yes. On Apple's side, nobody knows yet.** If someone skips Apple's recovery step while signed in, can their own Apple Account still reset the code? Sources disagree, so IPHONE_TEST.md test B has to answer it.

- **Three modes:** Standard (own Apple Account, easy to undo), Accountability (a trusted person) and Strict (recovery skipped). Each says how it can be undone, before payment.
- **Strict is built and switched off.** Someone who asks for it is told so and chooses for themselves. They are never given Standard instead.
- **Three ways out:** first hour for a setup mistake, 72 hours for a change of mind, and a person for a real problem. Commitments that already exist keep their old terms.
- **Voice:** the last two digits no longer come back to back, and it carries on through Apple's recovery screen. Whether people really forget the code is untested. `/voice-test` is ready for about 12 people.
- **Not in production:** neither the app nor `20261224150000_strict_commitment.sql`.

## Built
Brand, homepage, setup questions, guide, practice, dashboard, support desk, emergency requests, sealed copy, and all eleven audit issues except real email delivery. FEATURE_PARITY.md has the evidence for each.

The split password was built, never offered, and is now withdrawn.

## Test results, December 24, 2026
| Suite | Result |
| --- | --- |
| Unit | 23 passed |
| Database | 64 passed |
| Browser, Chromium | 45 passed |
| Browser, Firefox | 45 passed. One ran out of time at first, and passed alone with a longer limit |
| Browser, desktop WebKit | 45 passed, one of them on a retry, because this Linux build sometimes freezes when playing sound |
| The version before DETOXXX, on the upgraded database | 24 passed, so the migration can go in before the new site |

Three more run only with Supabase's default emails, and are skipped in each browser run. Stripe is a stand-in in all of these.

## Seen as a visitor from an ad
- **Works:** the idea is clear from the first screen, the demo can be tried without an account, and prices and limits are plain.
- **Holds people back:** nobody can sign up yet, there is no proof from real customers, there is no refund promise or trial, and setup needs about 20 minutes and ideally a second screen.
- **Do not buy ads** until email, checkout and the iPhone test are done. Ad networks may also object to “XXX” in the name.

## Only the owner can do these
| What | Why it matters | How long |
| --- | --- | --- |
| **Spare iPhone, test B** (IPHONE_TEST.md) | Decides whether Strict can exist | 20 minutes |
| About 12 people for `/voice-test` | Before we say that the code is hard to remember | 13 minutes each |
| Domain and email provider | Nobody new can join without them | An hour, plus waiting for DNS |
| Backups: a paid Supabase plan | Losing the database would mean losing customers' codes. Needed before the first real customer | Minutes |
| Stripe test key | Checkout has only met a stand-in | Minutes |
| Stripe's written approval | Their rules restrict adult content and do not mention tools for quitting it | Days |
| Test Supabase project (free) | Previews have accounts switched off until then | A yes |
| Refund policy, support inbox, legal and trademark review | Terms and launch | Varies |

## Known gaps
- Every Screen Time path is written from Apple's pages and has not been checked on a device.
- “About 20 minutes” for setup is an estimate.
- Spoken instructions are English only, and there is no visual alternative. A helper route exists.
- In Strict, that the lock opened and that recovery was skipped are the customer's word. We cannot see the device.
- Someone can lie about a problem and be out after 24 hours, once per commitment. The alternative is a real emergency that waits for us to wake up.
- Opal and Fortify could not be viewed.
