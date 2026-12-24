@AGENTS.md

# DETOXX

Digital self-control for adults: a web app that guides them through Apple's Screen Time settings and holds the passcode until their date. Until this version is released, the live site is still called DETOXXX. Start with PROJECT_STATUS.md. Infrastructure and browser storage keys keep their old names (`timelyscreen`, `detoxxx.*`) on purpose.

## Never
- Show, log, store in the browser or put in a URL a passcode, or the instructions that spell one. The only exits are the recording and `reveal`.
- Weaken the lock in the app layer. Rules live in Postgres (`ts_private.api`), and the web server has no privileged key.
- Discard a code that may be on a device, or tie returning one to billing.
- Ask for Apple passwords, or suggest skipping Apple's recovery step anywhere but in Strict.
- Turn on Strict, or add a version to it, before IPHONE_TEST.md test B has passed there and backups, email and support are in place. Never give someone Standard in its place.
- Change the way out of a commitment that is already running (`devices.rules`).
- Claim that we can see or change a device, that nothing gets past the lock, or that a feature works on Apple hardware before IPHONE_TEST.md says so.
- Add invented customers, numbers, testimonials or scores. No analytics or ad scripts, and no page that differs for ad reviewers (META_AD_READINESS.md).
- Add a native app. Web only.
- Run `scripts/reset-local.sh` against anything but the local stack, or edit a migration that has been applied to production.

## Needs the owner's approval
Production deploys and migrations, spending, domains, live charges, public posts.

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
| `lib/seo.ts` | Title, description and preview of each public page |
| `lib/guide.ts` | Every Screen Time step, by device, version and choice |
| `lib/practice.ts` | Must match `ts_private.script`. `tests/db/practice.test.ts` compares them |
| `lib/assess.ts`, `components/assessment.tsx` | Setup questions. Answers must never leave the page |
| `components/use-op.ts` | Server calls, and the queue behind “Saved” |
| `supabase/migrations/` | All rules. The newest file replaces `ts_private.api` |

Copy: short, direct, plain. No shame, no jargon, no medical claims. Speak about websites, apps and limits, never about a condition or habit the reader might have. Name adult content filtering openly, as one feature among several.
