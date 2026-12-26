# User flows

## Main path
Home → one setup screen, ending with a plan → sign up → email link → check the plan → checkout → add device → check and agree (or the setup screen first, for someone who skipped it) → create the second Apple Account → guided settings, starting with the temporary passcode 1234 → sound test → one good practice (skippable for later devices, or with a helper) → countdown and two spoken sequences → add the second account on the device → check the lock → save the sealed file → final checks → activate → running → at the end, keep going or get the passcode and password → turn it off → finish → start again or remove.

Commitments made with the earlier modes keep their own screens.

## Device states
| State | Screen | Ways forward |
| --- | --- | --- |
| draft | Choices | configure, remove |
| configuring | Guide | next, back, change choices, remove |
| ready_for_passcode | Sound, practice, countdown | issue, change choices, remove |
| passcode_issued | Instructions playing. If reopened: “where did it get to?” | played, interrupted |
| recovery_required | “What do you see there?” | set → last checks, not set → new code, unsure → show the code |
| awaiting_confirmation | Last checks | activate, interrupted |
| active, extended | Calendar and time left | none until the date, except the three ways out below |
| expired (from the clock, not stored) | Extend or get the passcode | extend, reveal |
| revealed | Code and how to turn it off | complete |
| completed | Finished. Code kept for 7 days | restart, remove |

## When things go wrong
| Situation | What happens |
| --- | --- |
| Page closed or refreshed during instructions | The code is kept. The dashboard offers “Pick up where I left off” |
| Connection lost while the recording downloads | Nothing plays. The code exists, so the recovery question is asked |
| Connection lost when the instructions end | “Your passcode is safe”, with a retry |
| A wrong tap, or passcodes that do not match | “I made a mistake” → new code. The old one is kept |
| Two tabs start at once | One code is created. The second tab is sent to recovery |
| The device refuses the code at the end | Earlier codes are offered, newest first |
| Several devices share one passcode through Apple | A guide step turns off Share Across Devices on each |
| Plan ends during a commitment | Nothing changes until the date. Then the code is available. Extending needs a plan |
| Email access lost | The public contact form. See OPERATIONS.md |
| The sound stalls | The page says so. “I made a mistake” starts again, and the code is kept |
| The guide cannot save a step | “Not saved”, with a retry. It saves again when the connection returns |
| Setup mistake | First hour: undo at once |
| Change of mind | 72 hour wait → 12 hours to open it. Can be cancelled. Not again for 72 hours |
| Something is wrong | Request with a reason → link by email → a person looks. The first in a commitment opens after 24 hours by itself, for 48 hours |
