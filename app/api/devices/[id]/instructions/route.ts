import { setWords } from '@/lib/audio'
import { speak } from '@/lib/speak'

/** Creates the passcode and returns the spoken instructions. Works once per attempt. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return speak(request, (await params).id, 'issue', (r) => setWords(r.recovery))
}
