import { VoiceTest } from '@/components/voice-test'

export const metadata = { title: { absolute: 'Voice test' }, robots: { index: false } }
/** For the dozen people who help us find out whether the voice is easy to follow and hard to remember. */
export default function Page() {
  return <main id="main"><div className="narrow stack"><VoiceTest /></div></main>
}
