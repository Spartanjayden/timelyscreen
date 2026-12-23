# TimelyScreen implementation notes

## What the recording establishes

The reference is a 17 minute, 50 second demonstration of an iPhone and a web dashboard. These are workflow observations. The video contains edits and does not show all of the service's internal steps.

| Video time | Observed behavior | TimelyScreen implementation |
| --- | --- | --- |
| 00:00–05:30 | Enable the content switch, choose a web filter, add individual sites, set and confirm a passcode, test Safari and demonstrate account recovery. | A Settings guide uses a harmless test domain. A second check looks for a code prompt after locking. |
| 05:30–07:00 | Explanation of impulse overrides and why a known code is easy to reuse. | The guide distinguishes Apple enforcement from delaying access to the code. |
| 07:00–08:00 | Sign in, view devices, choose a platform and nickname, optionally review a tutorial. | Device dashboard, setup overview and a guided demo for iPhone and iPad. |
| 08:00–09:30 | Select a mode, start and end dates, 1–365 days, commitment and terms. | Select a duration, accept terms and choose a restriction preset or individual controls. Presets control which lessons appear. They do not change Apple's recovery policy. |
| 09:30–09:55 | The operator blurs and accelerates the purported recovery change. | Keep recovery under the device owner's control. No claim to reproduce hidden steps. |
| 09:55–11:10 | Optional App Limits and Downtime, web content instructions with a visual sequence. | Daily minutes, schedule, Always Allowed, a step navigator and per-section confirmation. |
| 11:10–12:25 | Restrict installation, deletion and account edits. | Remove unwanted apps before restricting deletion. Each control has a separate explanation and check. |
| 12:25–14:45 | Sound test, keypad clues, 30 seconds to switch screens, two voice-guided entries, retry with a new random code. | Practice safely in the browser first. Both entries include two temporary digits followed by backspaces, mixed with math, letters and digits. Only failed setups can be replaced. |
| 14:45–16:00 | Four confirmations, a locked device and remaining time. | The user verifies their settings. The server starts the timer on confirmation. An interrupted setup stays available in the dashboard. |
| 16:00–17:50 | Extend an expired lock, or unlock and explicitly reveal the code. The user changes their own device settings. | Extension stays available until reveal. The timer never changes iOS settings by itself. |

## Public guides and scope

- The [product overview](https://screentimely.com/) and [pricing page](https://screentimely.com/pricing) also cover subscriptions, Windows and device quotas. The recording concerns a self-managed Apple device. This implementation retains six saved setups and does not sell plans or install desktop software.
- The [iPad](https://screentimely.com/guide/block-porn-ipad), [Reddit](https://screentimely.com/guide/block-reddit-nsfw-iphone-ipad) and [X](https://screentimely.com/guide/block-porn-twitter-iphone-ipad) guides distinguish app removal from web restrictions. The newer guides discuss third-party recovery credentials. The recording instead instructs viewers to skip the recovery prompt. TimelyScreen asks owners to retain their own recovery method. Whole-site presets do not classify individual posts.
- Apple documents [content restrictions](https://support.apple.com/en-ca/guide/iphone/iph3ff83f3b1/ios), [Downtime](https://support.apple.com/en-nz/guide/iphone/iphb0c7313c9/ios), [passcode setup](https://support.apple.com/guide/iphone/create-change-remove-a-screen-time-passcode-iph272b4c4bd/27/ios/27) and [recovery](https://support.apple.com/en-ca/102677). Button labels and the location of passcode management differ by OS version.

## Test on hardware before inviting customers

Use a spare, personally controlled device with verified Apple recovery and an accessible second screen. Use a short duration first.

1. Confirm the signup and password reset links return to the deployed app. Sign in on another browser and verify access to the same device list.
2. Confirm a harmless test URL is blocked in Safari and in other browsers you use. Test a one-minute app limit and a short Downtime window. Check that time limits actually block and that essential apps, account access and phone calls still work.
3. Test headphone routing, normal and slow pacing and an interruption before confirming. If iOS accepted the code, preserve the pending setup. Restart only after confirming the device has no Screen Time code.
4. After locking, verify the iOS restriction prompt, sign out, refresh and verify server time. At expiry, test extension on one commitment and reveal on another. Change the code in Settings before removing any saved record.
5. Verify recovery using the owner's own Apple Account. Confirm that a second user cannot list or retrieve the first user's records.

A web app cannot detect these device-side outcomes. A person who records the instructions or inspects their browser can reconstruct the code. Authorized database operators can read Vault data. This is a voluntary commitment tool.
