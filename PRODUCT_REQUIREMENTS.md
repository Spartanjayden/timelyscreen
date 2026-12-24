# Product requirements

## Who and why
Adults who already know how to set Screen Time limits, and who remove them on impulse because they know the passcode. They own and manage the device. It is not for restricting other people.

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
| Early retrieval is impossible for customers | Database |
| Retrieval never depends on billing | Database, tested with an ended plan |
| Accounts and devices with a held code cannot be deleted | Database |
| No Apple credentials are requested or accepted | Product and wording |
| A recovery account is always recommended, and skipping it is never suggested | Guide and final checks |
| Blocked website addresses never reach us | Kept in the browser, cleared at activation |

## Plans
| Plan | Price (USD) | Longest commitment | Devices |
| --- | --- | --- | --- |
| Monthly | $20 | 30 days | 5 |
| Six months | $90 | 180 days | 5 |
| Yearly | $120 | 365 days | 5 |
| Lifetime | $297 once | 365 days | 10 |

These match the reference's published prices and are the owner's decision to change, in `lib/plans.ts` and the `ts_private.plans` table. The reference offers a seven-day refund. We do not advertise one until the owner decides.
