# Test plan

## Automated
| Suite | Covers |
| --- | --- |
| `npm run test:unit` | Guide content for each device and version, that the guide has a step for everything the one setup promises and nothing else, the shelved setup questions, split password, sealed copy opened with a real drand round, history, dates, addresses, redirects, prices, the recording, leftover old brand names |
| `npm run test:db` | All 10,000 codes with repeated sequences on a model of Apple's keypad, practice compared with the real rules, the full state matrix, races, ownership, plans, expiry, emergency requests, lockdowns, Strict and every way out, 20,000 recordings checked for digits that stand out, support, email queue, webhooks, deletion, the production upgrade |
| `npm run test:e2e` | The whole customer journey with real email and the recording played in full, one test per audit issue, interruptions, two tabs, lost connections, stalled sound, account and billing paths, every screen and state |

`layout.spec.ts` checks every screen at 320, 375, 390, 430, 768, 1024, 1440 and 1920 pixels for overflow, and runs accessibility scans at 390 and 1440. `BROWSER=firefox` or `BROWSER=webkit` runs the browser tests there. They need an audio output: on a server, a PulseAudio null sink is enough. Without one, about seven tests fail in Firefox and look like product faults. Playwright's Linux WebKit sometimes fails to play sound at all, on a bare page with none of our code too (1 of 12 tries here), and in about 1 of 12 runs of our page the whole browser froze while loading the recording. We have not proved why, so listen for it in IPHONE_TEST.md. Its tests get up to two retries, listed as “flaky”.

| Audit issue | Test |
| --- | --- |
| 1 Practice easier than the real thing | `tests/db/practice.test.ts` |
| 2 Demo has no speed choice | `audit.spec.ts` 2 |
| 3 Practice can be skipped | 3 |
| 4 Version cannot be changed | 4 |
| 5 Site list lives in one browser | 5, 5b |
| 6 Hidden site list | 6, and `service.test.ts` |
| 7 Support goes nowhere | 7, and `service.test.ts` |
| 8 “Saved” when it was not | 8 |
| 9 Background sound promised | 9 |
| 10 New customers get no email | Queue and templates in `service.test.ts`. Live sign-up, confirm link and reset link tested with Resend's test address. **Delivery to an ordinary inbox: not tested** |
| 11 Prices shown while checkout is closed | `closed.spec.ts` |

**What this does not prove.** End dates are moved in the local database only. Stripe is replaced by `tests/e2e/stripe-stand-in.mjs`, and the keypad is a model. Desktop WebKit is not an iPhone.

## Needs physical hardware
None of this has been done. The short version for the owner is IPHONE_TEST.md. This is the full list. Use a device you own, with your Apple Account signed in, and a one-day commitment. To finish sooner, use `emergency_release` on that device.

Record for each: device, exact version, pass or fail, and a photo of anything that differs.

1. **Paths.** Follow every guide step with all limits chosen. Do it on iPhone 27, iPad 27, Mac 27, and one device on 26. The least certain are the 27 routes for websites, app installation and account changes on an adult's own device, and all Mac routes. Sources conflict on these.
2. **Filter.** example.org is blocked in Safari and in a private tab. Note what happens in Chrome.
3. **Keypad.** Lock Screen Time Settings opens an empty four-digit keypad. It accepts delete. It submits on the fourth digit, then asks again. The letters under the numbers match.
4. **Pace.** Complete the real voice step at normal and slow pace, with a laptop beside the device.
5. **Same device.** Complete it on one iPhone. Press start in Safari, switch to Settings, and check that the sound continues to the end, with and without headphones, and with the screen dimming.
6. **Mismatch.** Get one digit wrong in the second entry. Check what the device says, then press “I made a mistake”.
7. **Recovery.** After the second entry, the device offers an Apple Account for recovery. Check it with your own account, and with another person's.
8. **Lock.** Changing a restriction asks for the passcode. The final checks match what you see.
9. **Sharing.** With Share Across Devices off, set different codes on two devices. Both stay correct.
10. **End.** Get the code, and turn the passcode off with it.
11. **Reset.** On a spare device, use Forgot Passcode and check that recovery works as described.
12. **Listening.** Play every instruction, and have someone who has not seen the app write down what they hear.
