# TimelyScreen

A Next.js and TypeScript guide for adults setting their own iPhone and iPad limits. The signed-out demo runs in memory, uses sample digits and expires in 15 seconds. No native device APIs are used. The user must apply and later remove the restrictions in Settings.

## Local setup

Use Node 24. Run `npm ci`, then `npm run dev`. Run `npm test` for type checks and `npm run build` for the static export in `out/`. The app uses only the Supabase project URL and publishable browser key. To point at another project set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY at build time. Never put a service role key in this app.

## Database

For a fresh Supabase project with Vault and pgcrypto, run database/setup.sql once as owner. Keep ts_private outside the exposed API schemas. Run database/check.sql in the SQL editor for isolated rollback tests. RLS intentionally has no client policies on the private table. All client operations go through the authenticated RPC with owner checks. Pending setups can be recovered, activated setups cannot be read or deleted through the RPC until the database deadline. Vault protects stored values, but authorized database operators can still decrypt them.

## Before public launch

- Set the Supabase Auth site URL and redirects to the actual deployed origin. Validate confirmation emails and account recovery with an owned test account, and configure mail delivery and anti-abuse measures.
- Verify speech, interrupted setup, sign-in and expiry on real devices with Apple recovery enabled. Web Audio plays the bundled digit recordings locally. See public/audio-credits.txt for the audio license. A code can be remembered, captured or reset. The site cannot guarantee enforcement.
- Test the signed-in experience in an isolated environment before relying on it. There is no billing integration, automatic unlocking, remote device management or Apple Account access.
- Review privacy disclosures, data retention, operational recovery and rate limits before onboarding customers.
