import { after } from 'next/server'
import { pages, tell, visitor, type Tracked } from '@/lib/meta'

/** The server half of a visit. It takes a page from a fixed list, never an address. */
export async function POST(request: Request) {
  const done = new Response(null, { status: 204 })
  if (request.headers.get('sec-fetch-site') !== 'same-origin') return done
  const { page, id, click } = await request.json().catch(() => ({}))
  if (!Object.hasOwn(pages, page) || !/^[\da-f-]{36}$/.test(id) || (click !== undefined && !/^[\w-]{1,450}$/.test(click))) return done
  const who = await visitor(click)
  if (who) after(async () => {
    await tell('PageView', { id, page: page as Tracked, who })
    if (page === '/pricing') await tell('ViewContent', { id: id + '-prices', page, who })
  })
  return done
}
