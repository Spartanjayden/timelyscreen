# Research

## Sources, and how far to trust them
- **Reference site.** Its public pages and guides were read in December 2026: [home](https://screentimely.com/), [pricing](https://screentimely.com/pricing), [Windows](https://screentimely.com/windows) and the guide library. We did not sign in, buy anything or copy text or images.
- **Videos.** The original walkthrough (17:50) and a promo (15:19), supplied by the owner on December 24, 2026. Findings with timestamps are in FEATURE_PARITY.md.
- **Apple.** First-party pages: [set up Screen Time for yourself](https://support.apple.com/guide/iphone/set-up-screen-time-for-yourself-iphbfa595995/ios), [passcode](https://support.apple.com/guide/iphone/create-change-remove-a-screen-time-passcode-iph272b4c4bd/27/ios/27), [forgotten passcode](https://support.apple.com/102677).

## Competitors
Home pages opened on December 24, 2026, from a cloud server, so some images did not load. Claims below are **theirs**, not checked. Nothing was copied.

| Product | What its page leads with | What we take from it |
| --- | --- | --- |
| [ScreenTimely](https://screentimely.com/) | “The World's Only Non-Bypassable Porn Blocking Solution”, “100% Effective”, Windows support | The same mechanism as ours, sold with a promise nobody can keep. We list every way around ours |
| [QUITTR](https://quittrapp.com/) | “Quit Porn For Life With QUITTR”, two million users, creators, community, unlockable orbs. Consent box offers Meta and TikTok ads | Tracks a streak, does not block. No ad tracking on our side, and we say so |
| [Brainbuddy](https://www.brainbuddyapp.com/) | “Quit porn with science”, “not willpower” | A programme. We make no science claims |
| [Migiri](https://www.migiri.app/) | “Transform your Life. Don't Just Quit Porn.” Blocking, tracking, companion, therapy | Much in one place. We do one thing |
| [Freedom](https://freedom.to/) | Blocks sites and apps on six platforms, Locked Mode, schedules | Clear about platforms. Not about porn |
| [Brick](https://getbrick.com/) | A physical object you tap, about $60 | One idea, understood in seconds |
| [Canopy](https://canopy.us/) | AI filter for families and adults, removal prevention | Can filter inside pages. We cannot, and say so |
| [Covenant Eyes](https://www.covenanteyes.com/) | “Porn addiction help for Christians”, accountability | Someone else sees your activity. With us nobody does |
| [Fortify](https://www.joinfortify.com/) | Loaded blank | Not seen first-hand |
| [Opal](https://www.opal.so/) | Refused by this environment's network rules | Not seen first-hand |

**Where that leaves DETOXX:** a lock you don't hold the key to, with nothing to install, nobody reading your history, and nobody you have to tell. None of the pages we opened leads with that.

## Advertising
Meta's rules and their sources are in META_AD_READINESS.md.

## Findings that shaped the product
- **Skipping recovery while signed in: conflicting.** Apple says skipping is possible, and that without a recovery account you can't reset the passcode ([126533](https://support.apple.com/126533), [102677](https://support.apple.com/102677)). WaitToUnlock, Password Locker and AirDroid report that the signed-in Apple Account can still reset it. Read through search summaries, and two of those sell competing products. Only test B in IPHONE_TEST.md settles it.
- **Shared recovery account.** The reference gives customers sign-in details for an Apple account it controls, to enter as passcode recovery. We do not. It would leave a customer's only recovery route with a stranger, using credentials shared between people. We offer the owner's own account, or one belonging to someone they trust.
- **Share Across Devices.** Apple says a reset passcode updates automatically on other devices when this is on. Two of our devices would overwrite each other's code, so the guide turns it off on each.
- **Version 27.** Downtime became Screen Time Schedule, with the sense reversed, and App Limits became Time Allowances. Apple documents Apps & Websites › Restrictions › Filtering for a child's device. Third-party sources disagree about an adult's own device. The guide gives both routes, and this needs hardware checks.
