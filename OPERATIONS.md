# Operations

## Before taking customers
1. **Email.** Supabase's built-in sender allows two messages an hour. In Supabase, open Authentication, then SMTP, and add your provider. Until then most sign-ups will not receive a link.
2. **Stripe.** With a test key, run the script below. Put the key in Vercel as `STRIPE_SECRET_KEY`, and run the SQL it prints in Supabase. Buy each plan with a test card, then repeat with a live key and `--live`. This script has not been run against a real Stripe account.
```bash
STRIPE_SECRET_KEY=sk_test_... SITE_URL=https://timelyscreen.vercel.app node scripts/setup-stripe.mjs
```
3. **Hardware.** Complete the checks in TEST_PLAN.md on a real iPhone, iPad and Mac.
4. **Policies.** Have the terms and privacy pages reviewed, add your legal name and address, and decide on refunds.
5. **Support.** Decide who reads messages, and how often.
6. In Supabase, turn on leaked password protection if your plan includes it, and back up the project.

A custom domain needs `SITE_URL` in Vercel, `scripts/configure-production.mjs`, and `setup-stripe.mjs` again.

## Support messages
They are stored, not emailed. Read them in the SQL editor:
```sql
select created_at, email, message from ts_private.support_requests order by created_at desc;
```

## Give someone access without payment
```sql
select ts_private.grant_access('person@example.com', 'annual', now() + interval '1 year');
```

## Emergency release
For a genuine safety need, after checking who is asking. It ends the commitment, so that the customer can get the code from their own account. It shows no code to you, and it is recorded.
```sql
select ts_private.emergency_release('<device id>');
```

## Someone lost their email account
Verify them with details only they would know, such as device names, dates and payment records. Then change the address in Supabase under Authentication. Never send a code by email.

## Changing the database
Add a new migration. Never edit one that has been applied, and never run `scripts/reset-local.sh` or the baseline against production. Test with existing commitments first, as `tests/db/migration.test.ts` does.
