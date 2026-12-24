# Test plan

## Automated
| Suite | Covers |
| --- | --- |
| `npm run test:unit` | Guide content for each device and version, dates, addresses, redirects, prices, the recording, practice sequences |
| `npm run test:db` | All 10,000 codes with repeated sequences on a model of Apple's keypad, the full state matrix, races, ownership, plans, expiry, forged and out-of-order webhooks, account deletion, the production upgrade |
| `npm run test:e2e` | The whole customer journey with real email and the recording played in full, interruptions, two tabs, lost connections, several devices, account and billing paths, every screen at three sizes with accessibility checks |

They use the local Supabase stack. End dates are moved in that database only; the app contains no shortcut. Stripe is replaced by `tests/e2e/stripe-stand-in.mjs`, which is **not** proof that real Stripe works. The keypad is a model, which is **not** proof of how a real device behaves.

## Needs physical hardware
None of this has been done. Use a device you own, with your Apple Account signed in, and a one-day commitment. To finish sooner, use `emergency_release` on that device.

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
