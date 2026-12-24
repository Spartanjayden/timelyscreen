# Product requirements

## Who and why
Adults who already know how to limit websites and apps, and undo the limit because they know the passcode. Social media, distracting sites, adult content, time in apps and late nights. They own and manage the device. It is not for restricting other people. It is web only: no native apps, and nothing for the customer to install.

## Tone
Short, direct, dry. No shame, diagnosis, scores, war talk or miracle claims. Copy never assumes a condition or a habit. Adult content filtering is named openly as one feature. Bold on the public pages, calm and discreet once signed in: neutral email subjects and tab titles.

## Promise
1. Guide the owner through the Apple settings they chose, one action at a time.
2. Create a passcode, and let them type it without being shown it.
3. Hold it until the date they chose, judged by the server's clock.
4. Always give it back after that date, whatever has happened to their plan.

## What we do not promise
- That nobody can remember or record the code.
- That limits cannot be bypassed, or that every website is caught.
- That we know the state of the device. A website cannot read it. Every device fact in the app is something the owner told us, and the app says so.

## Rules
| Rule | Where it is enforced |
| --- | --- |
| No commitment starts before the owner confirms the passcode works | Database |
| A code that may be on a device is never discarded. Replaced codes are kept and shown at the end | Database |
| Changing your mind takes 72 hours. A setup mistake can be undone in the first hour. A real problem goes to a person. None can be skipped from the app | Database |
| Retrieval never depends on billing | Database, tested with an ended plan |
| Accounts and devices with a held code cannot be deleted | Database |
| No Apple credentials are requested or accepted | Product and wording |
| Skipping Apple’s recovery step is suggested only in Strict, which is closed until proven on a device | Database, guide and final checks |
| Nobody who asks for Strict is given Standard without choosing it | `strict`, unit suite |
| Blocked website addresses never reach us | Kept in the browser, cleared at activation |
| Answers to the setup questions never leave the page | Browser. Tested by watching every request |
| “Saved” appears only after the server has saved | Guide, tested offline and with slow replies |
| Practice follows the same rules as the real instructions | Contract test against the database |
| The first device needs one good practice, or a helper | Passcode step |
| How strong each recovery choice is, is said before the choice | Choices, and beside every running commitment |
| Nothing implies that we can see or change a device | Wording |
| Days are described as committed, never as abstinent | Dashboard |

## Plans
| Plan | Price (USD) | Longest commitment | Devices |
| --- | --- | --- | --- |
| Monthly | $20 | 30 days | 5 |
| Six months | $90 | 180 days | 5 |
| Yearly | $120 | 365 days | 5 |
| Lifetime | $297 once | 365 days | 10 |

These match the reference's published prices and are the owner's decision to change, in `lib/plans.ts` and the `ts_private.plans` table. The first payment can be refunded in full for 7 days. A refund ends the plan, never a running commitment. Chosen by the owner. It still needs legal review.
