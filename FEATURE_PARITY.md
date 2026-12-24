# Feature parity

Reference: ScreenTimely's public site, read December 2026, and second-hand notes on its walkthrough video ("video", not watched by us). See RESEARCH.md.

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
| Seven-day refund offer | Missing | Not advertised | | | Owner's decision |

## Devices and guided setup
| Feature and evidence | Before | Now | Failure handling | Proof | Status |
| --- | --- | --- | --- | --- | --- |
| Add, name, rename and remove several devices (video 07:30) | Partial | iPhone, iPad and Mac, with version | Removal refused while a code is held | `setup` | Verified |
| 1 to 365 days, terms (video 08:00) | Partial | Slider, presets, end date shown | Plan limit | `journey` | Verified |
| Step-by-step settings with pictures (video 09:55, guides) | Partial, old labels, lost on refresh | One action per screen, original drawings, expected result, help, saved place | “It looks different” on every step | `journey`, `layout` | Verified as software |
| Those paths match a real device | Not checked | Written from Apple's pages where they exist | Alternative routes given | none | Unverified: hardware |
| Adult sites, chosen sites, installs, deletions, account, app time, hours | Partial | All seven, with steps built from choices | At least one needed | Unit suite, `setup` | Verified as software |
| Hold recovery so the owner cannot reset (dummy account) | Not offered | Own account, or a trusted person's | | `setup` | Deliberately different, see below |

## Passcode
| Feature and evidence | Before | Now | Failure handling | Proof | Status |
| --- | --- | --- | --- | --- | --- |
| Sound test (video 12:25) | Implemented | Required before starting | Help if silent | `setup` | Verified |
| Practice with a made-up code | Partial | Keypad and keyboard, two sequences, also at /demo | Repeat, slower | `setup`, unit suite | Verified |
| Countdown, two sequences, one code (video 13:00) | Implemented, sent as readable data | 20, 30 or 60 seconds, two speeds, sent only as sound | Pause, mistake, lost connection, second tab | All 10,000 codes in the DB suite. The recording is decoded in `journey` | Verified on a keypad model |
| Retry with a new code (video 14:30) | Implemented, old code lost | Old code kept and offered at the end | Never repeats a code | `setup` | Verified |
| Confirmations before starting (video 14:45) | Partial | Recovery, lock and blocking checks | “Something is not right” | `setup` | Verified |

## Commitment
| Feature and evidence | Before | Now | Proof | Status |
| --- | --- | --- | --- | --- |
| Locked until the date | Implemented | Enforced by the database clock | `journey` calls the API directly and is refused | Verified |
| Extend at the end (video 16:00) | Implemented | Same code, no new setup | `journey` | Verified |
| Reveal, then turn off (video 17:00) | Implemented | Code, steps, earlier codes, seven-day safety copy | `journey` | Verified |
| Emergency release | Missing | Operator function, audited | DB suite | Verified |

## Reference features we do not match
| Feature | Status | Why |
| --- | --- | --- |
| Shared “dummy” Apple account for recovery | Unsupported by choice | It hands a customer's only way back into their device to a stranger. A trusted person gives the same distance safely. This makes *Me* a softer commitment than the reference's, and the app says so |
| Windows app with DNS filter, SafeSearch and watchdog | Missing | It needs a signed native app and service. A web switch would protect nothing. The site says it is unsupported and points to home network filtering |
| Android | Unsupported | No equivalent passcode for a person's own account |
| Large guide library | Partial | Six original guides, against about 88 pages |
| Quiz, affiliate programme, blog, testimonials | Missing | Marketing, not product. We have no customers to quote |
| Support tickets | Partial | Messages are stored, not emailed or tracked |
