# Operations

## Before taking customers
1. **Email.** Nothing works for strangers without it. Verify your domain with an email provider, then:
   - Supabase › Authentication › SMTP: add the provider, for confirmation and reset emails. Run `scripts/configure-production.mjs` to install our templates.
   - For our own messages, run this in the SQL editor. The endpoint is Resend's by default. Another provider needs a compatible API.
   ```sql
   select vault.create_secret('<api key>', 'email_api_key');
   update ts_private.settings set value = 'DETOXXX <hello@your-domain>' where key = 'mail_from';
   update ts_private.settings set value = 'support@your-domain' where key = 'team_email';
   ```
   - In Vercel, set `EMAIL_READY=1`. Until then the sign-up page says that emails may not arrive.
   - Sign up with an address outside your team, and check that every email arrives.
2. **Stripe.** With a test key, run the script below. Put the key in Vercel as `STRIPE_SECRET_KEY`, and run the SQL it prints in Supabase. Buy each plan with a test card, then repeat with a live key and `--live`. This script has not been run against a real Stripe account. Get Stripe's written approval first: its rules [restrict adult content](https://stripe.com/legal/restricted-businesses) and do not mention tools for quitting it.
```bash
STRIPE_SECRET_KEY=sk_test_... SITE_URL=https://timelyscreen.vercel.app node scripts/setup-stripe.mjs
```
3. **Backups.** The free Supabase plan has none. **Losing the database means losing every customer's code.** Move to a plan with daily backups before the first real customer, and practise a restore.
4. **Hardware.** IPHONE_TEST.md.
5. **Policies.** Have the terms, privacy page and name reviewed. Add your legal name and address, and decide on refunds.
6. In Supabase, turn on leaked password protection if your plan includes it, and a captcha for sign-ups.

A custom domain needs `SITE_URL` in Vercel, `scripts/configure-production.mjs`, `setup-stripe.mjs` again, and `update ts_private.settings set value = 'https://…' where key = 'site_url';`.

## Releasing a new version
1. The owner approves the release.
2. Apply new migrations first. They only add, so the live version keeps working.
3. Merge to `main`. Vercel deploys it.
4. Sign in with a test account, add a device, and check `/support` and `/dashboard`.

To go back, promote the previous deployment in Vercel. Leave the database as it is.

## Support
Give someone the support desk at `/operator`:
```sql
insert into ts_private.operators(user_id) select id from auth.users where email = 'person@example.com';
```
It shows messages and emergency requests, never codes. To remove someone, delete that row.

## Emergency requests
The customer asks on their device page and confirms by email. The code becomes available to **them** after 24 hours, for 48 hours. Phone calls always work, and so do apps they allowed.

Shorten the wait only for a real safety or health need. Open `/operator`, choose the request and write the reason. The customer is told, and it is recorded. If they cannot confirm by email, check who they are first, then use this, which ends the commitment and shows you nothing:
```sql
select ts_private.emergency_release('<device id>');
```
Never read a code out, or send one by email.

## Who can see codes
| Who | What they can do | Recorded? |
| --- | --- | --- |
| Customer | Get their own, on the date or after an emergency request | Yes |
| Operator | Release one early. Cannot see it | Yes, with a reason |
| Web server | Handles instructions once, as sound. Holds no privileged key | Yes |
| **Owner of the Supabase project** | **Can decrypt any code in the SQL editor** | **No. Postgres does not log it** |

So: as few project owners as possible, two-step sign-in on each, no shared login, and never open the Vault tables. If you must, write down who, when and why.

Review the record once a week:
```sql
select at, role, action, note from ts_private.audit order by at desc limit 100;
```

## If something is down
| Problem | What still works | What to do |
| --- | --- | --- |
| Website down | Every lock. Codes are safe | Vercel status, then promote the last good deployment. Customers whose date has come cannot get their code until it is back, so tell them |
| Database down | Every lock | Supabase status. Restore from backup if data is lost, then check a known test account |
| Database lost, no backup | Trusted person's or own Apple Account can reset. Sealed files open 14 days after the planned end | Tell every customer at once how to reset with Apple. This is why backups come first |
| Email down | Everything except sign-up and resets. Messages retry for a day | Provider status. Undelivered ones show on `/operator` |
| Closing the service | | Tell customers, stop new commitments, and release every code before switching off |

## What is kept
| Data | How long |
| --- | --- |
| Codes, password halves and sealed copies | Seven days after the customer finishes |
| Commitment history, messages | Until the account is deleted |
| Sent emails | Contents cleared once sent, rows deleted after 30 days |
| Audit record | Kept, without the account link once it is deleted |
| Payments | In Stripe |

## Give someone access without payment
```sql
select ts_private.grant_access('person@example.com', 'annual', now() + interval '1 year');
```

## Someone lost their email account
Check them with details only they would know, such as device names, dates and payment records. Then change the address in Supabase under Authentication.

## Turning on the split password
Only after checks 1 to 3 in IPHONE_TEST.md pass:
```sql
update ts_private.settings set value = 'on' where key = 'solo_lock';
```

## Changing the database
Add a new migration. Never edit one that has been applied, and never run `scripts/reset-local.sh` or the baseline against production. Test with existing commitments first, as `tests/db/migration.test.ts` does.
