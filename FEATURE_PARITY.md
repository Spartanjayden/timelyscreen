# Feature parity

Reference: ScreenTimely's public site, read December 2026, and two videos the owner supplied: the original 17:50 walkthrough (**W**) and a 15:19 promo that contains a second setup demo (**P**). Both were reviewed frame by frame at 5-second intervals, closer around key steps, with a machine transcript. They are 360p, so some small text cannot be read. See RESEARCH.md.

**Status words.** *Verified*: tested end to end on the local stack, which runs the production build, a real Postgres and real email delivery. *Unverified*: built, but not checked against the outside thing it depends on. *Blocked*, *Partial*, *Missing* and *Unsupported* mean what they say. Nothing here has been verified on Apple hardware.

## Account and billing
| Feature and evidence | Before the rebuild | Now | Failure handling | Proof | Status |
| --- | --- | --- | --- | --- | --- |
| Register, confirm, sign in, stay signed in, sign out (video 07:00) | Partial, with links to localhost | Pages, httpOnly session, link works on any device | Wrong password, unconfirmed, expired link, resend | `journey`, `account` | Verified |
| Reset password, change email or password | Partial | Both inboxes confirm an email change | Single-use links, other browsers signed out | `account` | Verified |
| Delete account | Missing | Cancels billing, then deletes | Refused while a code is held | `account`, DB suite | Verified |
| Email delivery to customers | Missing | Templates written | The default sender only reaches the owner's own team | none | Blocked: needs an email provider. New customers cannot join until then |
| Four plans, device and day limits (/pricing) | Missing | Same limits, enforced in the database | Clear message at each limit | `account`, DB suite | Verified |
| Checkout, renewals, cancel, change plan | Missing | Stripe Checkout and portal, signed webhooks | Duplicate, late, forged events. Seven days' grace | Stand-in for Stripe only | Unverified: needs a Stripe test key |
| Ended plan still returns the code | Missing | Retrieval ignores billing | | `account`, DB suite | Verified |
| Seven-day refund offer | Built | Full refund of the first payment for 7 days. A running commitment keeps its date | | | On the site. Needs legal review, and a real refund in Stripe |

## Devices and guided setup
| Feature and evidence | Before | Now | Failure handling | Proof | Status |
| --- | --- | --- | --- | --- | --- |
| Add, name, rename and remove several devices (video 07:30) | Partial | iPhone, iPad and Mac, with version | Removal refused while a code is held | `setup` | Verified |
| 1 to 365 days, terms (video 08:00) | Partial | Slider, presets, end date shown | Plan limit | `journey` | Verified |
| Step-by-step settings with pictures (video 09:55, guides) | Partial, old labels, lost on refresh | One action per screen, original drawings, expected result, help, saved place | “It looks different” on every step | `journey`, `layout` | Verified as software |
| Those paths match a real device | Not checked | Written from Apple's pages where they exist | Alternative routes given | none | Unverified: hardware |
| Adult sites, chosen sites, installs, deletions, account, app time, hours | Partial | All seven, with steps built from choices | At least one needed | Unit suite, `setup` | Verified as software |
| Hold recovery so the owner cannot reset (W 8:55, W 14:14, site) | Not offered | Accountability uses a trusted person’s account. Strict skips the recovery step, and is built but closed | | `setup`, `strict` | **Strict is unproven on a device**, see IPHONE_TEST.md |
| Blocked-site list | Lost silently on another device | Warns that it stays in this browser; copy, or a link for another screen | Old lists carried over | `audit` 5, 5b | Verified |
| Correct the software version | Impossible | In choices and in the guide | Steps start again | `audit` 4 | Verified |
| Saved place | “Saved” even when it was not | Saving, saved, or not saved with a retry | Offline, fast taps, slow replies | `audit` 8 | Verified |
| Questions that build a setup | Missing | Nine, optional. Answers stay on the page | Everything can be skipped or changed | `audit`, unit suite | Verified |

## Passcode
| Feature and evidence | Before | Now | Failure handling | Proof | Status |
| --- | --- | --- | --- | --- | --- |
| Sound test (video 12:25) | Implemented | Required before starting | Help if silent | `setup` | Verified |
| Practice with a made-up code | Easier than the real thing | Same rules as the real instructions. One success needed for the first device. Speed choice, also at /demo | Repeat, slower, or a helper | Contract test in the DB suite, `audit` 2 and 3 | Verified |
| Countdown, two sequences, one code (video 13:00) | Implemented, sent as readable data | 20, 30 or 60 seconds, two speeds, sent only as sound | Pause, mistake, lost connection, second tab | All 10,000 codes in the DB suite. The recording is decoded in `journey` | Verified on a keypad model |
| Retry with a new code (video 14:30) | Implemented, old code lost | Old code kept and offered at the end | Never repeats a code | `setup` | Verified |
| Confirmations before starting (video 14:45) | Partial | Recovery, lock and blocking checks | “Something is not right” | `setup` | Verified |

## Commitment
| Feature and evidence | Before | Now | Proof | Status |
| --- | --- | --- | --- | --- |
| Locked until the date | Implemented | Enforced by the database clock | `journey` calls the API directly and is refused | Verified |
| Extend at the end (video 16:00) | Implemented | Same code, no new setup | `journey` | Verified |
| Reveal, then turn off (video 17:00) | Implemented | Code, steps, earlier codes, seven-day safety copy | `journey` | Verified |
| Getting out early | Operator function | Three routes: first hour, 72 hour change of mind, or a problem that a person reviews. An operator never sees the code | `strict`, `audit`, DB suite | Verified, except the email itself |
| Dashboard (W 15:57) | List of devices | Crossed-off calendar, history, milestones, recovery strength, every state | `layout` | Verified |
| “What's next” and an end notice (P 11:15) | Missing | Next steps in the first three days, first-days guide, email at the end | DB suite | Verified, except the email itself |
| Copy that opens without us | Missing | Sealed file, opens 14 days after the date | Unit suite opens one with a real drand round | Verified as software |

## Reference features we do not match
| Feature | Status | Why |
| --- | --- | --- |
| Shared “dummy” Apple account for recovery | Unsupported by choice | It hands a customer's only way back into their device to a stranger. A trusted person gives the same distance safely. This makes *Me* a softer commitment than the reference's, and the app says so |
| Windows app with DNS filter, SafeSearch and watchdog | Missing | It needs a signed native app and service. A web switch would protect nothing. The site says it is unsupported and points to home network filtering |
| Android | Unsupported | No equivalent passcode for a person's own account |
| Large guide library | Partial | Nine original guides, against about 88 pages |
| Blog, testimonials | Missing | Marketing, not product. We have no customers to quote |
| Affiliate programme, Discord (P 11:25) | Missing | Marketing, not product |

Support messages now have a reference, a status and replies (`audit` 7). Telling people by email needs a provider.

## The videos, step by step
**What they showed that our notes never had:** how the reference removes “Forgot Passcode?”. Part of it is deliberately hidden. *Seen* means it is on screen or spoken. *Inferred* is our reading, and is marked.

| Time | What it shows | DETOXX | Decision |
| --- | --- | --- | --- |
| W 3:55–5:15 | A passcode set by a friend is beaten in about a minute: Change Passcode, Forgot Passcode?, Apple login | Same weakness when the owner's own account is the recovery account | “How you’d undo it” is said beside each mode, before the choice |
| W 7:09–7:36 | Sign-up, dashboard with 1 of 6 devices, device type and nickname. iPhone and iPad only | iPhone, iPad and Mac | Keep |
| W 7:53 | A tutorial page before setup | Homepage practice, step count and time stated first | Done |
| W 8:01–8:10 | Two modes. *Lockup* can still be bypassed “using hack tools”. *Unbreakable*, for accounts over 30 days old, locks the iPhone to iCloud and removes the device passcode and Face ID | One mode | Never copy it. It risks locking someone out for good |
| W 8:15–8:50 | Slider with dates, a checkbox saying “irreversibly locked”, and 21 days called “scientifically proven” | Slider with the end date | No such claims |
| W 8:55, P 8:33 | Terms: the customer's Apple Account password is changed and stored on their servers, and in Unbreakable a company-managed trusted phone number is added. No refund once locked | Never asks for an Apple password | Refused |
| W 9:03 | Customers get anxious in the first days and email asking for the code | First-days guide, “Tonight is hard”, emergency request | Done |
| **W 9:25–9:38** | **Blurred and sped up on purpose**, about 20% to 65% of setup. The presenter says that it “reveals the secret to removing the forgot passcode option” | None | **Not visible, so not guessed.** *Inferred* from P 8:36–8:41 and a greyed-out “Sign in to iCloud” at W 14:30: the phone was signed out of iCloud |
| W 9:43 | 17 steps, up to 20 minutes | Step count shown first. “About 20 minutes” is our estimate and has not been timed | Time it in IPHONE_TEST.md |
| W 9:40–12:15 | App limits, Downtime, adult sites, installs and deletions, account changes, with swipeable pictures and the device and length always visible | Same settings, one action per screen, device and length at the foot of each step | Done |
| W 11:50 | Explains why account changes are blocked | A “why” on every protective step | Done |
| P 8:36 | Turn off Find My iPhone | Not asked | Refused: it removes theft protection |
| P 8:38 | Install essentials first, including apps “to compensate” for losing Find My | Separate step for apps you need | Done, without the reason |
| P 8:40 | Delete apps, naming X and Reddit | Names X, Reddit, Telegram and other browsers | Done |
| W 12:45 | Volume to maximum | Sound test | Keep |
| W 13:05 | Example cues: “Hit number 6”, “Hit backspace once”, letter B is 2, 2 + 3 | Table of examples before the practice | Done |
| W 13:15–14:14 | 30 second countdown, digits and deletions about 2 seconds apart, entered twice. The sound plays once | 20, 30 or 60 seconds, 4 or 5.5 seconds apart, sums and letters too, and a pause | Keep. Easier to follow, harder to remember |
| W 14:14–14:25, P 10:41 | The voice says not to log in to iCloud: Cancel, then **Skip** | Strict says the same, after proving the lock and saving a sealed file | Built, closed. Other apps report that a signed-in account can still reset the code, so it needs test B |
| P 10:30 | “You can also do this without a computer (using Safari)” | Possible, with a warning that the sound may pause | Unproven on hardware |
| W 14:30–14:55 | Four confirmations, or Try Again with a new code | Three or four checks. The old code is kept | Keep |
| W 15:25–15:50 | “Forgot Passcode?” is gone | None | Check 2 in IPHONE_TEST.md |
| W 16:05–16:45 | Extend up to 365 days, or reveal. The code stays on the dashboard card | Shown on request, kept seven days after finishing | Keep |
| P 14:45 | Self-service refund button | None | Owner's decision |
