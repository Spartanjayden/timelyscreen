@AGENTS.md

# DETOXX

A porn blocker for adults, and nothing else: a web app that guides them through one Screen Time setup and holds the passcode until their date. The porn filter, no new apps and no account changes are always on, 24 hours a day. Reddit and the length are the only choices. App limits, schedules, other social apps and the setup questions are shelved (`lib/shelved/README.md`): do not bring them back or delete them without the owner. Start with PROJECT_STATUS.md. Infrastructure and browser storage keys keep their old names (`timelyscreen`, `detoxxx.*`) on purpose.

## Never
- Show, log, store in the browser or put in a URL a passcode, or the instructions that spell one. The only exits are the recording and `reveal`.
- Treat the second Apple Account's password any less carefully. Its only exits are `account` (before activation) and `reveal`.
- Weaken the lock in the app layer. Rules live in Postgres (`ts_private.api`), and the web server has no privileged key.
- Discard a code or account password that may be in use, or tie returning one to billing.
- Ask for anyone's everyday Apple password. We hold only the password that we made for the second account.
- Suggest skipping Apple's recovery step, except for the temporary 1234 passcode at the start of the guide.
- Open a version in `settings.lockdown` before IPHONE_TEST.md has passed there, LAUNCH.md is done and the owner has agreed. Never offer something weaker in its place, or switch `modes` back on.
- Change the way out of a commitment that is already running (`devices.rules`).
- Claim that we can see or change a device, that nothing gets past the lock, or that a feature works on Apple hardware before IPHONE_TEST.md says so.
- Add invented customers, numbers, testimonials or scores. No page that differs for ad reviewers.
- Send Meta anything beyond what `lib/meta.ts` sends now, load its script on another page, or add any tracker besides Vercel Web Analytics on the public pages (`components/count.tsx`). Setup choices, blocks, devices, lockdowns and support never go (META_AD_READINESS.md).
- Add a native app. Web only.
- Run `scripts/reset-local.sh` against anything but the local stack, or edit a migration that has been applied to production.

## Needs the owner's approval
Production deploys and migrations, opening a version, spending, domains, live charges, public posts.

## Commands
| Command | What it does |
| --- | --- |
| `npx supabase start`, then `sh scripts/reset-local.sh` | Local database, rebuilt from the migrations |
| `npm run typecheck`, `npm run test:unit`, `npm run test:db` | Fast checks |
| `npm run test:e2e` | Browser tests on the production build. `BROWSER=firefox` or `webkit` for the others |

`npm run dev` talks to the **live** database unless `.env.example` is filled in.

## Where things are
| Path | What |
| --- | --- |
| `lib/brand.ts`, `components/logo.tsx`, top of `app/globals.css` | Name, marks, colours. Red means struck out, or the one main action |
| `scripts/build-brand.mjs` | Draws every logo, icon and social image |
| `lib/meta.ts`, `components/visit.tsx` | Meta pixel and Conversions API, off without `META_PIXEL_ID` |
| `components/count.tsx` | Vercel Web Analytics. Public pages only, on the live site only, and the page address without its query |
| `lib/seo.ts` | Title, description and preview of each public page |
| `app/page.tsx`, `lib/hero.ts`, `components/cta.tsx` | Homepage, its three possible headlines and its one button |
| `components/show.tsx`, `components/walkthrough.tsx` | The short demo on the homepage and the longer one on `/demo`. Both are illustrations, and must keep their label and match the real screens |
| `components/plans.tsx`, `components/pick-plan.tsx`, `lib/faq.ts` | The price page, the plan step at the end of `/start`, and every answer. Prices and the free trial come only from `lib/plans.ts`, and `ts_private.access` must match the trial's length. The chosen plan travels as `planPath`, then with the new account until the email is confirmed |
| `lib/reviews.ts`, `components/reviews.tsx` | Real reviews only. Hidden while empty |
| `app/security/page.tsx` | What we hold, who could open it, every way back. Keep it true to `settings`, the database and OPERATIONS.md |
| `components/lockdown.tsx` | Every screen of a lockdown. The earlier modes have their own in `choices.tsx` and `device-view.tsx` |
| `lib/guide.ts` | Every Screen Time step, by device, version and choice |
| `lib/practice.ts` | Must match `ts_private.script`. `tests/db/practice.test.ts` compares them |
| `lib/draft.ts`, `components/setup.tsx` | The one setup, and its screen before sign-up. Must match `ts_private.restrictions` and the guide. The choice stays in the browser until a device is added |
| `lib/social.ts`, `app/auth/callback`, `app/welcome` | Google and Apple sign-in. Buttons follow what is on in Supabase |
| `components/use-op.ts` | Server calls, and the queue behind “Saved” |
| `supabase/migrations/` | All rules. The newest file replaces `ts_private.api` |

Copy: plain, natural English for someone scanning on an iPhone. One slogan only, “Decide at 1 PM. Stick to it at 1 AM.”, at the foot of the homepage and on images. The homepage headline and section headings are the owner’s own wording. Elsewhere, familiar headings, no taglines, rhetorical questions, motivation, dramatic fragments, “not X, but Y” or em dashes. Say each thing once, and say “passcode”, not “code”. Never cut a recovery, security, price or compatibility disclosure to save words. No shame, no jargon, no medical claims. Say plainly that it blocks porn, and that no filter catches everything. Never say or imply that the reader has a habit or condition. Keep emails discreet: they never say what is blocked.
