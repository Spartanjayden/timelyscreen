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

**What this cannot hide.** The recording contains the code for anyone who writes it down or saves it. A signed-in customer can also call `issue` directly and read their own instructions. This is a tool for people who want it to work. Database operators can decrypt Vault, so access to the Supabase project must be limited.

## Data
| Table | Contents |
| --- | --- |
| devices | Name, type, version, state, chosen limit types, dates, reference to the Vault secret |
| retired_codes | Vault references for codes replaced during setup |
| device_events | State changes only |
| entitlements, billing_events | Plan, status, Stripe ids |
| support_requests | Messages from customers |

Codes are deleted seven days after completion, on the next visit, or when the device is restarted or removed.

## Migrations
`20261223194705_single_use_voice_and_renewals.sql` recreates what production had before the rebuild. `20261224001130_commitment_engine.sql` builds the new engine and carries earlier commitments over with the same id, code and dates. `tests/db/migration.test.ts` replays that upgrade.

## Known trade-offs
- All sign-ins reach Supabase from Vercel's addresses, so its per-address limits are shared between customers. Raise them as traffic grows, and add a captcha if abuse appears.
- The guide and the practice voice are in English only. The passcode step depends on hearing, and there is no visual alternative yet.
