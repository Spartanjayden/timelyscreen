# Project status

Updated December 24, 2026.

**DETOXXX is built and tested on a development branch. It is not live.** The live site is still the earlier version, under its old name, and strangers cannot join it, because no email provider is connected.

| | State |
| --- | --- |
| Branch | `claude/ecstatic-shannon-e7bm2z` |
| Live site and database | Unchanged. The new migration has **not** been applied |
| Tested on | A local copy of the whole stack, in Chromium, Firefox and desktop WebKit |
| Tested on an iPhone | **No** |

## Built
Brand, homepage, setup questions, guide, practice, dashboard, support desk, emergency requests, sealed copy, and all eleven audit issues except real email delivery. FEATURE_PARITY.md has the evidence for each.

Built but switched off: the split password, until IPHONE_TEST.md passes.

## Test results, December 24, 2026
| Suite | Result |
| --- | --- |
| Unit | 23 passed |
| Database | 64 passed |
| Browser, Chromium | 45 passed |
| Browser, Firefox | 45 passed. One ran out of time at first, and passed alone with a longer limit |
| Browser, desktop WebKit | 45 passed, one of them on a retry, because this Linux build sometimes freezes when playing sound |
| The version live today, on the upgraded database | 24 passed, so the migration can go in before the new site |

Three more run only with Supabase's default emails, and are skipped in each browser run. Stripe is a stand-in in all of these.

## Seen as a visitor from an ad
- **Works:** the idea is clear from the first screen, the demo can be tried without an account, and prices and limits are plain.
- **Holds people back:** nobody can sign up yet, there is no proof from real customers, there is no refund promise or trial, and setup needs about 20 minutes and ideally a second screen.
- **Do not buy ads** until email, checkout and the iPhone test are done. Ad networks may also object to “XXX” in the name.

## Only the owner can do these
| What | Why it matters | How long |
| --- | --- | --- |
| **Spare iPhone test** (IPHONE_TEST.md) | Decides whether the main claim holds. If iOS 27 lets a signed-in owner reset the code with Face ID alone, the wording must change before launch | 30 minutes |
| Domain and email provider | Nobody new can join without them | An hour, plus waiting for DNS |
| Backups: a paid Supabase plan | Losing the database would mean losing customers' codes. Needed before the first real customer | Minutes |
| Stripe test key | Checkout has only met a stand-in | Minutes |
| Stripe's written approval | Their rules restrict adult content and do not mention tools for quitting it | Days |
| Test Supabase project (free) | Previews have accounts switched off until then | A yes |
| Refund policy, support inbox, legal and trademark review | Terms and launch | Varies |
| Approval to release | | A yes |

## Known gaps
- Every Screen Time path is written from Apple's pages and has not been checked on a device.
- “About 20 minutes” for setup is an estimate.
- Spoken instructions are English only, and there is no visual alternative. A helper route exists.
- The recording does not yet talk the customer through Apple's recovery screen. The page does.
- Opal and Fortify could not be viewed.
