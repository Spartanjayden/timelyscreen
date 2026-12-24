import { Practice } from '@/components/practice'

export const metadata = { title: 'Try the passcode practice', description: 'Hear how TimelyScreen helps you set a passcode without learning it.' }
export default function Demo() {
  return (
    <main id="main"><div className="narrow stack">
      <div className="stack tight"><h1>Try setting a passcode</h1><p>Turn your sound on. A voice will tell you what to tap, twice, because an iPhone asks twice. The code is made up, and nothing on your device changes.</p></div>
      <Practice />
      <p className="soft small">In the real one, the instructions are spoken only, and you tap on your own device.</p>
      <p><a href="/signup">Create an account</a> or <a href="/pricing">see prices</a>.</p>
    </div></main>
  )
}
