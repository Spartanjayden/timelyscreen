import { api } from '@/lib/api'

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const r = await api<{ text: string; until: string }>('sealed', { id })
  if (!r.ok) return Response.json(r, { status: r.code === 'signed_out' ? 401 : 404 })
  const day = r.data.until.slice(0, 10)
  return new Response(`This file opens on ${day}, and not before.

How to open it without us:
1. On or after that date, go to https://timevault.drand.love
2. Choose to decrypt, and paste everything from the BEGIN line to the END line.
The free "tle" command from https://github.com/drand/tlock opens it too.

${r.data.text}`, { headers: { 'content-type': 'text/plain; charset=utf-8', 'content-disposition': `attachment; filename="sealed-until-${day}.txt"`, 'cache-control': 'no-store' } })
}
