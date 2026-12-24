import { api } from '@/lib/api'
import { compose } from '@/lib/audio'
import { leads, type Pace } from '@/lib/pace'

/** Creates the passcode and returns the spoken instructions. Works once per attempt. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (request.headers.get('sec-fetch-site') !== 'same-origin') return Response.json({ code: 'invalid', message: 'Open TimelyScreen to continue.' }, { status: 403 })
  const { id } = await params
  const q = new URL(request.url).searchParams
  const pace: Pace = q.get('pace') === 'slow' ? 'slow' : 'normal'
  const lead = leads.find((l) => String(l) === q.get('lead')) ?? 30
  const r = await api<{ passes: string[][] }>('issue', { id })
  if (!r.ok) return Response.json(r, { status: r.code === 'signed_out' ? 401 : r.code === 'unavailable' ? 503 : 409 })
  const { wav, secondAt, length } = await compose(r.data.passes, pace, lead)
  return new Response(new Uint8Array(wav), {
    headers: { 'content-type': 'audio/wav', 'cache-control': 'no-store', 'x-lead': String(lead), 'x-second-at': secondAt.toFixed(6), 'x-length': length.toFixed(2) },
  })
}
