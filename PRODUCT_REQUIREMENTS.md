# Product requirements

## Who and why
Adults who want to stop porn sites opening on their own iPhone, and who undo a block when they know the passcode. One setup for everyone, on 24 hours a day: Apple's adult website filter, no new apps and no account changes, with Reddit as the only extra. It does not manage screen time, social media or productivity. They own and manage the device. It is not for restricting other people. It is web only: no native apps, and nothing for the customer to install.

## Tone
Short, direct, dry. No shame, diagnosis, scores, war talk or miracle claims. Copy never assumes a condition or a habit. It says plainly that the product blocks porn. Bold on the public pages, calm and discreet once signed in: neutral email subjects and tab titles.

## Promise
1. Guide the owner through the Apple settings that make up the block, one action at a time.
2. Create a passcode, and let them type it without being shown it.
3. Hold it until the date they chose, judged by the server's clock.
4. Always give it back after that date, whatever has happened to their plan.

## What we do not promise
- That nobody can remember or record the code.
- That the block cannot be bypassed, or that every site is caught.
- That we know the state of the device. A website cannot read it. Every device fact in the app is something the owner told us, and the app says so.

## Rules
| Rule | Where it is enforced |
| --- | --- |
| No commitment starts before the owner confirms the passcode works | Database |
| A code that may be on a device is never discarded. Replaced codes are kept and shown at the end | Database |
| Stopping early takes 72 hours. A person can open it sooner for a real problem, never for a change of mind | Database |
| Retrieval never depends on billing | Database, tested with an ended plan |
| Accounts and devices with a held code cannot be deleted | Database |
| No everyday Apple password is requested or accepted. We hold only the password we made for the second account, unreadable while a lockdown runs | Database, product and wording |
| Skipping Apple’s recovery step is suggested only for the temporary 1234 passcode | Guide |
| Untested devices are refused before payment, and nothing weaker is offered | Database, `lockdown` suites |
| Nothing starts before our code has opened the lock and the sealed file is downloaded, and the same passcode never outlasts that file | Database |
| Blocked website addresses never reach us | Kept in the browser, cleared at activation |
| The setup chosen before sign-up stays in the browser until a device is added | Browser. Tested by watching every request |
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
