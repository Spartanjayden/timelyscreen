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

Labels an ad adds to the homepage link, other than `utm_…` and `fbclid`, are dropped from the address once it opens. Before that, they left the next page uncounted.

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
1. The new homepage against the old one, before and after its release. Nothing else changes meanwhile.
2. A free or cheaper first lockdown. WaitToUnlock has a free tier, and we ask for US$20 first.

### The headline
`lib/hero.ts` has three: **a** “Block porn. Make it hard to unblock.”, **b** “The porn blocker that’s harder to quit.”, **c** “Decide at 1 PM. Stick to it at 1 AM.” Everyone sees **a**.
- **For one ad:** end its link with `?utm_content=hero-b`. Works at once, for everyone who follows it. Meta then compares the ads.
- **For everyone:** set `HERO` to `b` in Vercel, then redeploy. No code changes, but Vercel applies a setting only to a new deployment.
- Nothing is random. At about 40 visitors a day, a split test would take months.

## What we can and can't see
| Step | Now | Where |
| --- | --- | --- |
| Homepage viewed | Yes | Vercel |
| Setup, price page or sign-up page reached | Yes | Vercel. Not reached by an in-page jump to the plans |
| Account created | Yes | Database, Meta |
| Checkout started, purchase | Yes | Stripe, Meta |
| 10 or 30 seconds on the page | **No** | |
| Which button was pressed | **No.** Each already has a name (`data-cta`), which nothing reads | |
| Demo, how it works or plans seen, a question opened | **No** | |

**Leaving ourselves out:** open `detoxx.ca/?count=off` once in each browser you use. That browser is then left out of Vercel and of Meta's page visits. `?count=on` undoes it. Accounts, checkouts and payments still count.

### Proposed, not built: needs the owner's approval
Daily totals in our own database, such as “December 30, hero button, iPhone: 12”. One number per day, step and device type, with no visitor number, cookie, address or time, so nobody could be followed from one step to the next.
- **Steps:** 10 seconds, 30 seconds, button pressed by place, demo seen, how it works seen, plans seen, any question opened. Never which question.
- **Never sent to Meta.** Never on sign-in, help, account or device pages.
- **Needs:** a migration, and this on the privacy page: “We also count how often people use parts of our homepage, such as the main button. We keep only daily totals, which can’t be traced to you.”

## Not worth it
Click maps, setup answers, and which limits people pick. We told people that the last two stay private.
