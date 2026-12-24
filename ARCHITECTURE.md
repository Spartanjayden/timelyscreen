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
2. Each sequence is twelve instructions: four real digits, three decoys, three deletions and two sums that are not tapped. One of those sums always separates the last two digits, which were back to back in every earlier recording. A digit never gets the same kind of clue in two sequences running, where there is a choice. The entry never reaches four digits before the last instruction, because Apple submits on the fourth.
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
- **Lockdown** (`devices.rules = 3`, `recovery = 'second'`). The only thing new customers can start. The server sets the recovery type and ignores what the browser sends. It is refused unless the device type and version are in `settings.lockdown`, email works and there is an operator.
- **Second account password.** `account` makes it in the database, in the vault (`devices.account_id`), and shows it until activation. After that only `reveal` returns it, with the passcode. `restart` keeps the last one in `retired_codes` (`kind = 'password'`), because the account at Apple may still use it.
- **Stopping early** is `stop`: 72 hours, then open for 12. An urgent one can be released sooner by an operator, and then stays open for 48. `extend` never goes past `sealed_until`.
- **Earlier modes**, off for new setups while `settings.modes` is off: `own` (Standard), `partner` (Accountability), `skip` (Strict).
- **Strict** is refused by `ts_private.api` unless `settings.strict` is on, the device type and version are in `settings.strict_versions`, email works and there is an operator. It needs app installs and account changes blocked, and seven days at most until one full Strict run is finished. `activate` needs `proof` and `proved` (the voice opened the lock once more) and a sealed file downloaded since the last proof. Whether the lock really opened, and what was tapped at Apple's screen, is the customer's word: we cannot see the device.
- **Ways out**, in `devices.rules`. 1 is the single 24 hour request. 1 and 2 are kept for commitments agreed under them. 3 is a lockdown, above. 2 is `setup_wrong` (first hour), `change_mind` (72 hours, open for 12, then 72 hours before the next) and `emergency` (a person decides, opens by itself after 24 hours once per commitment).
- **Split password** (`lib/split.ts`). No longer offered. What was stored can still be read back. The browser makes a password for a second Apple Account and splits it. We store one half, encrypted. The password and the other half are never sent. The database refuses the feature while the switch is off.
- **Sealed copy** (`lib/seal.ts`). When a code is made, the web server encrypts it for a future round of drand, a public randomness service, 14 days past the planned end. Nobody can open it sooner. It holds the passcode and, in a lockdown, the second account's password. In a lockdown it is required and kept; for earlier modes it is dropped if the commitment starts too late or is extended.
- **Emergency request.** The database holds the wait, not the app. An operator can shorten it only after the owner has confirmed, with a written reason, and never sees the code.

## Email
Postgres writes messages to `outbox`, and a job that runs every minute sends them through `pg_net`, with six tries. The provider's key is in Vault as `email_api_key`. Account emails (confirm, reset) are sent by Supabase Auth instead.

## Security review, December 24, 2026
Done by reading the code and querying the local database. Not an outside audit.

| Checked | Result |
| --- | --- |
| What a visitor or customer can call | Five entry points: `ts_api`, `ts_operator` and `ts_billing_ids` when signed in, `ts_billing_webhook` for Stripe, `ts_contact` for messages. No table can be read or written directly |
| Someone else's device | Every operation looks the device up by owner. Tested |
| Operators | Checked in the database on every call. No call returns a code |
| Stripe webhook | Signature and five-minute age checked in the database, repeats ignored. Tested with forged, old and repeated events |
| Sessions | HttpOnly cookies. A password change signs other browsers out |
| Codes | Never in page text, logs, addresses or browser storage. Tested |
| Limits | 12 codes, 5 emergency requests and 5 messages a day per customer, 200 anonymous messages a day in all |
| Packages | `npm audit`: no known problems on the day |
| Preview builds | Can no longer reach the live database |

**Weak points we know about**
- Whoever owns the Supabase project can decrypt codes without a record.
- Sign-up has no captcha, and someone could use up the 200 anonymous messages.
- The content policy allows inline scripts, because Next.js needs them unless every page is rendered per request.
- Someone technical can call `ts_api` with their own session and read their own instructions as text. It gives them nothing that recording the voice would not.

## Previews
Preview builds never fall back to the live database (`accountsOff` in `lib/supabase.ts`). Without a test project of their own, they show the public pages and refuse accounts.

## Migrations
`20261223194705_single_use_voice_and_renewals.sql` recreates what production had before the rebuild. `20261224001130_commitment_engine.sql` builds the new engine and carries earlier commitments over with the same id, code and dates. `20261224204651_strict_commitment.sql` also only adds, and is **not yet in production**. `20261224070624_support_history_recovery.sql` only adds, so the version released before it keeps working. `tests/db/migration.test.ts` replays that upgrade.

## Known trade-offs
- All sign-ins reach Supabase from Vercel's addresses, so its per-address limits are shared between customers. Raise them as traffic grows, and add a captcha if abuse appears.
- The guide and the practice voice are in English only. The passcode step depends on hearing, and there is no visual alternative yet.
