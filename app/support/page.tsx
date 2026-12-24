import { ActionForm } from '@/components/forms'
import { support } from '@/lib/actions'
import { currentUser } from '@/lib/api'

export const metadata = { title: 'Help' }
export default async function Support() {
  const user = await currentUser()
  return (
    <main id="main"><div className="narrow stack wide">
      <h1>Help</h1>
      <div className="stack tight"><h2>Common problems</h2><div>
        <details><summary>My device does not accept the passcode</summary><p>Open the device from your list and choose “It does not work” under the code. If you restarted setup, your device may have kept an earlier code, and we show those too. After several wrong tries, your device makes you wait. Let that time pass first.</p></details>
        <details><summary>Something stopped halfway through the voice instructions</summary><p>Your passcode is saved. Open your device in TimelyScreen, and tell us what its settings show. We will either carry on or start again with a new code.</p></details>
        <details><summary>A setting is not where the guide says</summary><p>Apple moves settings between versions. Use the search field at the top of Settings and type the name of the setting. Then check that you chose the right software version for your device.</p></details>
        <details><summary>I need to get in before my date</summary><p>We do not release passcodes early. For a real emergency, choose “Forgot Passcode?” on your device and reset it with the Apple Account that you, or the person you trust, used for recovery.</p></details>
        <details><summary>I cannot sign in</summary><p><a href="/forgot">Reset your password</a> first. If you no longer have the email address, write to us below from an address you do have. We will need to check that the account is yours.</p></details>
      </div><p><a href="/guides">Browse all guides</a></p></div>
      <div className="stack" id="contact"><div className="stack tight"><h2>Write to us</h2><p className="soft">Tell us which device you have, its software version and what you see. Never send a passcode, an Apple Account password or a card number.</p></div>
        <ActionForm action={support} label="Send message" email={user ? undefined : true}><label className="field">Your message<textarea name="message" required minLength={10} maxLength={4000} /></label></ActionForm></div>
    </div></main>
  )
}
