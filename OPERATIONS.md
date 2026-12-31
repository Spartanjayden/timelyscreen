# Operations

Before taking customers, work through LAUNCH.md.

## Refunds
The promise is on `/pricing` and `/terms`: the first payment, in full, if asked within 7 days. Requests arrive as “Payment” messages in the support desk.
1. In Stripe, check that it is their first payment and the date they wrote.
2. Refund the whole payment.
3. For a subscription, also **cancel it immediately**. The refund alone does not stop it renewing. Lifetime ends by itself.
4. Reply. Do not open or delete any passcode: a running commitment keeps its date.

This has only been tested against the Stripe stand-in.

## Free trials
The first subscription starts with 7 free days. Someone who cancels in time is charged nothing, and their lockdown and passcode carry on to their date. If they say they forgot to cancel, the 7-day refund on a first payment covers them.

## Releasing a new version
1. The owner approves the release.
2. Apply new migrations first. They only add, so the live version keeps working.
3. Merge to `main`. Vercel deploys it.
4. Sign in with a test account, add a device, and check `/support` and `/dashboard`.

To go back, promote the previous deployment in Vercel. Leave the database as it is. **Not once anyone has started a lockdown:** the version before it cannot show a lockdown, and its support desk stops working. Pause new lockdowns instead, and fix forward.

## Sign in with Google and Apple
The buttons appear within a minute or so of a provider being switched on in Supabase (Authentication, Sign In / Providers), and go the same way. No release is needed. Both use the callback `https://bfsgeruojmvzxnmqbkpd.supabase.co/auth/v1/callback`. Secrets go only in Supabase.
- **Someone with a password** gets the same account when Google or Apple confirms the same email address.
- **Someone who hides their email from Apple** gets a new, separate account. The page after sign-in says so, before it is used. Mail to them arrives only if `detoxx.ca` is registered with Apple under Sign in with Apple for Email Communication.
- **Apple's secret expires** after six months at most. Make a new one before then, or the Apple button stops working. People can still get in with `/forgot`.
- **Before switching a provider off,** remember that its users need `/forgot` to set a password.

## Support
Give someone the support desk at `/operator`:
```sql
insert into ts_private.operators(user_id) select id from auth.users where email = 'person@example.com';
```
It shows messages and emergency requests, never codes. To remove someone, delete that row.

## Requests to open early
A lockdown has one route. The customer asks, and 72 hours later can open it for 12 hours. **Look at `/operator` several times a day**, because urgent requests wait for you.

- **Urgent** (safety, health, essential access, a fault): shown on `/operator` with what happened. Open it sooner for a real need, and write the reason. The customer then has 48 hours to use it. If nobody does, it opens after the 72 hours.
- **Change of mind:** not shown, and nobody here can shorten it.

Nobody else can let them in sooner than you. The customer is told by email, and it is recorded.

**Commitments made before lockdowns** keep their own terms: a first emergency request opens after 24 hours by itself, and later ones say “needs an answer”.

If someone cannot use their account at all, check who they are first, then use this, which ends the commitment and shows you nothing:
```sql
select ts_private.emergency_release('<device id>');
```
Never read a code out, or send one by email.

## Who can see codes and account passwords
| Who | What they can do | Recorded? |
| --- | --- | --- |
| Customer | Get their own, on the date or after asking to stop early | Yes |
| Operator | Release one early. Cannot see it | Yes, with a reason |
| Web server | Handles instructions once, as sound. Holds no privileged key | Yes |
| **Owner of the Supabase project** | **Can decrypt any code or password in the SQL editor** | **No. Postgres does not log it** |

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
| Database lost, no backup | The second Apple Account still opens the lock, but only we held its password. Apple can reset that password for its owner, using their details and phone number. Sealed files open 14 days after the planned end | Tell every customer at once how to recover the second account with Apple. This is why backups come first |
| Email down | Everything except sign-up and resets. Messages retry for a day | Provider status. Undelivered ones show on `/operator` |
| Closing the service | | Tell customers, stop new commitments, and release every code before switching off |

## What is kept
| Data | How long |
| --- | --- |
| Codes, second-account passwords and sealed copies | Seven days after the customer finishes. After a restart, the last password is kept until that lockdown ends |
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

## Opening and pausing lockdowns
Opening needs a passed IPHONE_TEST.md, all of LAUNCH.md and the owner's yes. The database also refuses while there is no email or no operator.
```sql
update ts_private.settings set value = 'iphone:27' where key = 'lockdown'; -- only what was tested, separated by commas
```
To pause, set it to `''`. Nobody new can start, checkout closes, and running lockdowns carry on. If an iOS update breaks the lock, pause first, then tell the people who have one running.

The earlier modes (Standard, Accountability, Strict) are off for new customers: `modes` is `off`. Leave it that way.

## Changing the database
Add a new migration. Never edit one that has been applied, and never run `scripts/reset-local.sh` or the baseline against production. Test with existing commitments first, as `tests/db/migration.test.ts` does.
