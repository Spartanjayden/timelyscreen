import 'server-only'
import { api } from './api'
import { compose, type Words } from './audio'
import { leads, type Pace } from './pace'
import { margin, seal, typed } from './seal'

type Issued = { passes: string[][]; days: number; recovery?: string; account?: string | null }
/** A spare that opens without us, long after the date. A failure here never loses the passcode. */
async function keepSealedCopy(id: string, { passes, days, account }: Issued) {
  try {
    const r = await api('seal', { id, ...(await seal(typed(passes[0]), Date.now() + (days + margin) * 864e5, account)) })
    if (!r.ok) console.error('sealed copy refused', r.code)
  } catch { console.error('sealed copy failed') }
}
/** Turns a passcode into sound. The instructions stop here: only the recording leaves the server. */
export async function speak(request: Request, id: string, op: 'issue' | 'proof', words: (r: Issued) => Words) {
  if (request.headers.get('sec-fetch-site') !== 'same-origin') return Response.json({ code: 'invalid', message: 'Open your device page to continue.' }, { status: 403 })
  const q = new URL(request.url).searchParams
  const pace: Pace = q.get('pace') === 'slow' ? 'slow' : 'normal'
  const lead = leads.find((l) => String(l) === q.get('lead')) ?? 30
  const r = await api<Issued>(op, { id, voice: '2' })
  if (!r.ok) return Response.json(r, { status: r.code === 'signed_out' ? 401 : r.code === 'unavailable' ? 503 : 409 })
  const [{ wav, secondAt, length }] = await Promise.all([compose(r.data.passes, pace, lead, words(r.data)), keepSealedCopy(id, r.data)])
  return new Response(new Uint8Array(wav), {
    headers: { 'content-type': 'audio/wav', 'cache-control': 'no-store', 'x-lead': String(lead), 'x-second-at': secondAt.toFixed(6), 'x-length': length.toFixed(2) },
  })
}
