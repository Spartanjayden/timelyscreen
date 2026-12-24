# Architecture

```
Browser ── pages, server actions ──▶ Next.js on Vercel ── user's session ──▶ public.ts_api ──▶ ts_private (Postgres)
        ◀─ one WAV recording ───────        │                                                       │
Stripe ── signed webhook ─────────▶ pass-through ─────────────▶ public.ts_billing_webhook ─────────┘ Vault
```

## Trust boundaries
- **The database decides.** `ts_private` is not exposed. `public.ts_api(op, args)` is the only customer entry point, and it takes the user from the session. Each operation locks the device row, so parallel tabs cannot race.
- **The web server holds no privileged database key.** It acts as the signed-in user. If it were compromised, early codes would still be refused.
- **Stripe signatures are verified in Postgres**, against a secret in Vault. Events are deduplicated by id, and older subscription updates are ignored.
- **Sessions are httpOnly cookies.** No script on the page can read them.

## The passcode
1. `issue` draws a code from `gen_random_bytes` with rejection sampling, stores it in Vault, and returns two different instruction sequences. It works once per attempt.
2. Each sequence is ten instructions: four real digits, three decoys and three deletions, spoken as digits, sums or keypad letters. The entry never reaches four digits before the last instruction, because Apple submits on the fourth.
3. The web server joins recorded clips into one WAV, with the countdown, and sends only sound. No speech service is involved. Neither code nor instructions are logged.
4. The browser plays it from memory, then discards it.

**What this cannot hide.** The recording contains the code for anyone who writes it down or saves it. A signed-in customer can also call `issue` directly and read their own instructions. This is a tool for people who want it to work. Whoever has owner access to the Supabase project can decrypt codes, and Postgres does not log that kind of read. The privacy page says so. Limit that access, and see OPERATIONS.md.

## Data
| Table | Contents |
| --- | --- |
| devices | Name, type, version, state, chosen limit types, dates, reference to the Vault secret |
| retired_codes | Vault references for codes replaced during setup |
| device_events | State changes only |
| entitlements, billing_events | Plan, status, Stripe ids |
| support_requests, support_events | Messages, with a reference and status |
| history | One row per commitment, kept until the account is deleted |
| emergencies | Requests for early access, with every step dated |
| audit | Who read, released or downloaded what. Never a code |
| outbox | Emails waiting or sent. Contents are cleared once sent, rows after 30 days |
| operators, settings | Who may use the support desk, and per-project switches |

Codes are deleted seven days after completion, on the next visit, or when the device is restarted or removed.

## Recovery
- **Split password** (`lib/split.ts`, switched off by `settings.solo_lock`). The browser makes a password for a second Apple Account and splits it. We store one half, encrypted. The password and the other half are never sent. The database refuses the feature while the switch is off.
- **Sealed copy** (`lib/seal.ts`). When a code is made, the web server encrypts it for a future round of drand, a public randomness service, 14 days past the planned end. Nobody can open it sooner. It is dropped if the commitment starts too late or is extended.
- **Emergency request.** The database holds the wait, not the app. An operator can shorten it only after the owner has confirmed, with a written reason, and never sees the code.

## Email
Postgres writes messages to `outbox`, and a job that runs every minute sends them through `pg_net`, with six tries. The provider's key is in Vault as `email_api_key`. Account emails (confirm, reset) are sent by Supabase Auth instead.

## Previews
Preview builds never fall back to the live database (`accountsOff` in `lib/supabase.ts`). Without a test project of their own, they show the public pages and refuse accounts.

## Migrations
`20261223194705_single_use_voice_and_renewals.sql` recreates what production had before the rebuild. `20261224001130_commitment_engine.sql` builds the new engine and carries earlier commitments over with the same id, code and dates. `20261225090000_support_history_recovery.sql` only adds, so the version released before it keeps working. `tests/db/migration.test.ts` replays that upgrade.

## Known trade-offs
- All sign-ins reach Supabase from Vercel's addresses, so its per-address limits are shared between customers. Raise them as traffic grows, and add a captcha if abuse appears.
- The guide and the practice voice are in English only. The passcode step depends on hearing, and there is no visual alternative yet.
