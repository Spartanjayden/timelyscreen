# Measuring conversion without watching people

No new tracker, no session recording, no heatmaps. Two sources we already have answer almost everything.

## 1. Our own database: the numbers to trust
Counts only, never names. Run weekly.

| Step | Question it answers | Source |
| --- | --- | --- |
| Accounts confirmed | Does the site earn a sign-up? | `auth.users.email_confirmed_at` |
| Plans started, by plan | Does pricing convert, and to annual or monthly? | `ts_private.entitlements`, checked against Stripe |
| First device added | Do buyers begin? | `ts_private.devices.created_at` |
| First lockdown active | **The one that matters.** Did they get what they paid for? | `ts_private.devices.started_at` |
| First lockdown finished | Did it hold? | `ts_private.devices.status` |
| Second lockdown started | Is it worth keeping? | `ts_private.devices` per person |
| Refunds in 7 days, early requests | Did we promise too much? | Stripe, support desk |

## 2. Meta: which ad brought them
Only what META_AD_READINESS.md lists: visit, price page, sign-up, confirmed, checkout opened, first payment. In Canada, the EEA, UK, Switzerland and Brazil only people who said yes are counted, so **Meta will always show fewer than really bought.** Use it to compare ads with each other, never as the total.

## What to compare
| Rate | How | Look closer if |
| --- | --- | --- |
| Visit to sign-up | Meta visits and sign-ups, same ad, same week | It differs a lot between ads. The ad and the page may not match |
| Sign-up to confirmed | Database | Under about 80%. Check delivery in Resend first |
| Confirmed to paid | Database and Stripe | People stop here. Price, or the second Apple Account |
| Paid to active in 48 hours | Database | Under about 70%. Fix setup before buying more ads |
| Refund rate | Stripe | Above about 10%. The page promises more than people get |

The limits in the last column are our starting guesses, not benchmarks. Replace them after the first 50 customers.

## Trying changes
One at a time, two full weeks each, all visitors. A split test needs roughly 1,000 sign-ups per version to see a one-fifth change with any confidence, so skip them until then. Watch five people use the site on their own phones instead. In this order:
1. Headline: “Decide at 1 PM. Stick to it at 1 AM.” against “Stop overriding your own limits.”
2. A real recording from an iPhone in place of the drawn demo.
3. A free or cheaper first lockdown. WaitToUnlock has a free tier, and we ask for US$20 first.

## Not worth it
Scroll depth, click maps, setup answers, and which limits people pick. We told people that the last two stay private.
