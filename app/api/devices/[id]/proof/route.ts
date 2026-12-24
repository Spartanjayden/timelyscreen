import { checkWords } from '@/lib/audio'
import { speak } from '@/lib/speak'

/** Speaks the same passcode once more, to open the lock it set. Strict only, before it starts. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return speak(request, (await params).id, 'proof', () => checkWords)
}
