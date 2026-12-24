import { checkWords } from '@/lib/audio'
import { speak } from '@/lib/speak'

/** Speaks the same passcode once more, to open the lock it set. Lockdowns and Strict only, before they start. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return speak(request, (await params).id, 'proof', () => checkWords)
}
