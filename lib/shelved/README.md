# Shelved on December 26, 2026

DETOXX became a porn blocker with one setup. These still work and are type-checked, but no page uses them.

| What | Where |
| --- | --- |
| Six setup questions and the setup they suggest | `lib/shelved/assess.ts`, `components/shelved/assessment.tsx` |
| Daily app limits, hours of the day, website lists, blocking app deletion | `Limits` and `SiteList` in `components/choices.tsx`, and their steps in `lib/guide.ts` |
| Standard, Accountability and Strict | `Choices` in `components/choices.tsx`, `components/device-view.tsx` |

The last two rows are behind `modes` in `ts_private.settings`. While it is `off`, the database gives every new lockdown the one setup, whatever the browser sends. Existing commitments keep what they agreed to, which is why the guide still knows these steps.
