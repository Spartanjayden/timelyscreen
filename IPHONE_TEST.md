# iPhone test

**Nothing here has been run yet.** Until test B passes, Strict stays off and nobody is offered it. Desktop browser tests are not iPhone results.

**The question:** if someone skips Apple's recovery step and stays signed in, can they still reset the Screen Time passcode with Face ID, the iPhone's own code or their everyday Apple Account?

B takes about 20 minutes. All of it takes about an hour. **B goes first**, because an earlier recovery setup may leave something behind and spoil the result.

## Before you start
- Use a spare iPhone on iOS 27, signed in to an ordinary Apple Account whose password you know. It must have Face ID, a device passcode and Find My on. **Leave all of them on throughout.**
- Never sign out, never erase, and don't use your main phone.
- Write down two codes on paper: **2580** (first) and **1470** (after a reset). Whenever you're stuck, one of them opens it.
- Turn **Share Across Devices off** first: Settings › Screen Time › Passcode & Management.
- Photograph each new screen. Cover any password.

**"Set the code"** = Settings › Screen Time › Passcode & Management › Lock Screen Time Settings › 2580 twice.
**"Try to get in"** = same page › Change Screen Time Passcode › Change Screen Time Passcode. **Pretend you don't know 2580.** Use Face ID if asked, and tap any "Forgot Passcode?".
**"Restore"** = same page › Change Screen Time Passcode › Turn Off Screen Time Passcode, with 2580, or 1470 if you reset it. Finish when the page says *Lock Screen Time Settings* again.

## Test B: signed in, recovery skipped (do this first)
*Needs:* no Screen Time passcode on the phone, ideally ever.
1. Set the code. At Screen Time Passcode Recovery, tap **Cancel**, then **Skip**. *Expect a warning. Write down its exact words.*
2. Check Settings › your name. *Expect: still signed in, iCloud and Find My on.*
3. Try to get in. **Record exactly what it asks for:** 2580, Face ID, the iPhone's code, or an Apple Account, and *which* account it names.
4. If it asks for an Apple Account, enter your everyday one. If it lets you, set 1470.
5. Restart the phone, wait 10 minutes and repeat step 3 if it held.
6. Restore.

**Pass:** there is no way in without 2580, and iCloud and Find My still work. **Fail:** Face ID, the iPhone's code or your everyday account lets you set a new code.

## Test A: signed in, own recovery (the comparison)
*Needs:* Test B restored.
1. Set the code. At recovery, enter your everyday Apple Account.
2. Try to get in, timing it with a stopwatch. Set 1470.
3. Restore.

**Pass:** the reset works with the Apple Account. Record the seconds and whether the password was really needed. **Fail:** the reset is refused, or Face ID alone was enough.

## Test C: a trusted person
*Needs:* an adult with you, with their own Apple Account. They type; you look away.
1. Set the code. They enter their account at recovery. *Record any warning or code sent to their phone.*
2. Try to get in with **your** account, once.
3. They enter theirs. Set 1470.
4. Restore. Check that their account isn't listed under Settings › your name.

**Pass:** your account is refused, theirs works, and nothing else of theirs is on the phone. **Fail:** yours works, or Face ID is enough.

## Test D: a separate recovery account (optional now)
Nothing we have built depends on this. It only tells us whether another route exists if B fails.

*Needs:* a new test Apple Account made on a computer at account.apple.com, using a phone number that isn't in the spare iPhone.
1. Set the code. At recovery, enter the test account. *Record whether it needs a sign-in code.*
2. Try to get in with your **everyday** account, once.
3. On the computer, change the test account's password. On the phone, try the **old** one, once.
4. Try "Forgot password" for the test account on the phone. **Stop before finishing.** Record what it asks for.
5. Enter the **new** password. Set 1470. Restore.

**Pass:** the everyday account and the old password are refused, and the new password works. **Fail:** either of them works, or Face ID is enough.

## Optional
Repeat B on a device with iOS 26. Then repeat B on iOS 27 with Share Across Devices **on**.

**If a restore fails:** stop, don't guess codes, and send me photos. Erasing is the last resort, which is why it's a spare.

## What the results decide

| Result | Strict becomes |
|---|---|
| B passes | **Skip**, guided by the voice. Strict can be switched on once backups, email and someone to answer are in place (OPERATIONS.md) |
| B fails | **Not offered.** Accountability is the strongest mode, and the site says so. I'd come back to you with options, not swap in another method |
| Only one iOS version passes | Offered on that version only |

## Write down

Copy this for each test.

| | |
| --- | --- |
| Test, date, iPhone model, exact iOS version | |
| Was there ever a Screen Time passcode on it before? | |
| Recovery screen: buttons and exact warning | |
| Still signed in, with iCloud and Find My on? | |
| Is "Forgot Passcode?" there? Where? | |
| What it asked for, in order | |
| Did anything let you set 1470 without 2580? What? | |
| Seconds from start to reset | |
| Pass or fail | |

## Later, once B has passed: the site itself

These need a spare iPhone and a test account on a preview with its own database. Never the live site.

1. Set up a one-day Strict commitment from start to finish on the phone. Does the voice give enough time for Cancel, then Skip?
2. Do the lock check. Does a keypad appear on the page we name, and does the setting open?
3. Hide the browser during the voice. Does the sound go on? We promise nothing until this is known.
4. Open an adult site, example.org and the App Store. Make a call. Open an allowed app.
5. After the end, turn the passcode off with the code from the site. Are the normal settings back, with no data lost?
