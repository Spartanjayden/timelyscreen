# Measuring conversion without watching people

No session recording and no heatmaps. Three sources answer almost everything.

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
Only what META_AD_READINESS.md lists: visit, price page, sign-up, confirmed, checkout opened, first payment. In Quebec, the EEA, UK, Switzerland and Brazil only people who said yes are counted, so **Meta will always show fewer than really bought.** Use it to compare ads with each other, never as the total.

## 3. Vercel Web Analytics: how many people came
Added on December 26, 2026, at the owner's request. Page views, visitors, where they came from, country and device, on public pages only. No cookies. We send the page address without anything after “?”, so no ad labels, email or token goes. It does not run on sign-in, help, account or device pages (`components/count.tsx`). Adding any event about setup, blocks or lockdowns needs the owner's approval.

Arrivals from one of those pages are left out too, so page views run slightly low. On the free Vercel plan the monthly number of events is limited.

## What to compare
| Rate | How | Look closer if |
| --- | --- | --- |
| Visit to sign-up | Vercel visitors to accounts confirmed. For one ad, Meta visits and sign-ups in the same week | It differs a lot between ads. The ad and the page may not match |
| Sign-up to confirmed | Database | Under about 80%. Check delivery in Resend first |
| Confirmed to paid | Database and Stripe | People stop here. Price, or the second Apple Account |
| Paid to active in 48 hours | Database | Under about 70%. Fix setup before buying more ads |
| Refund rate | Stripe | Above about 10%. The page promises more than people get |

The limits in the last column are our starting guesses, not benchmarks. Replace them after the first 50 customers.

## Trying changes
One at a time, two full weeks each, all visitors. A split test needs roughly 1,000 sign-ups per version to see a one-fifth change with any confidence, so skip them until then. Watch five people use the site on their own phones instead. In this order:
1. Headline: “Decide at 1 PM. Stick to it at 1 AM.” against “Stop overriding your own limits.”
2. A free or cheaper first lockdown. WaitToUnlock has a free tier, and we ask for US$20 first.

## Not worth it
Scroll depth, click maps, setup answers, and which limits people pick. We told people that the last two stay private.
