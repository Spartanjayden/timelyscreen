# Research

## Sources, and how far to trust them
- **Reference site.** Its public pages and guides were read in December 2026: [home](https://screentimely.com/), [pricing](https://screentimely.com/pricing), [Windows](https://screentimely.com/windows) and the guide library. We did not sign in, buy anything or copy text or images.
- **Walkthrough video (17:50).** *Not watched.* It is not in the repository or in any storage available to this work. The timestamps below come from notes left by the previous developer, and are second-hand.
- **Apple.** First-party pages: [set up Screen Time for yourself](https://support.apple.com/guide/iphone/set-up-screen-time-for-yourself-iphbfa595995/ios), [passcode](https://support.apple.com/guide/iphone/create-change-remove-a-screen-time-passcode-iph272b4c4bd/27/ios/27), [forgotten passcode](https://support.apple.com/102677).

## Second-hand notes on the video
| Time | Observation |
| --- | --- |
| 00:00–05:30 | Content restrictions, web filter, passcode, Safari test, account recovery |
| 05:30–07:00 | Why a passcode you know is easy to override |
| 07:00–08:00 | Sign in, device list, platform and nickname |
| 08:00–09:30 | Mode, 1 to 365 days, commitment and terms |
| 09:30–09:55 | The recovery change is blurred and sped up |
| 09:55–12:25 | App limits, Downtime, web content, installing, deleting, account changes |
| 12:25–14:45 | Sound test, clues, 30 seconds to switch, two entries, retry with a new code |
| 14:45–16:00 | Four confirmations, locked state, remaining time |
| 16:00–17:50 | Extend, or unlock and reveal |

## Findings that shaped the product
- **Shared recovery account.** The reference gives customers sign-in details for an Apple account it controls, to enter as passcode recovery. We do not. It would leave a customer's only recovery route with a stranger, using credentials shared between people. We offer the owner's own account, or one belonging to someone they trust.
- **Share Across Devices.** Apple says a reset passcode updates automatically on other devices when this is on. Two TimelyScreen devices would overwrite each other's code, so the guide turns it off on each.
- **Version 27.** Downtime became Screen Time Schedule, with the sense reversed, and App Limits became Time Allowances. Apple documents Apps & Websites › Restrictions › Filtering for a child's device. Third-party sources disagree about an adult's own device. The guide gives both routes, and this needs hardware checks.
