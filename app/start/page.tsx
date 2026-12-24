import { Assessment } from '@/components/assessment'
import { currentUser, strictOffers } from '@/lib/api'
import { page } from '@/lib/seo'

export const metadata = page('Build your setup', 'Eight optional questions, and a Screen Time setup you can change. Your answers never leave your browser.', '/start')
export default async function Start() {
  const [user, strict] = await Promise.all([currentUser(), strictOffers()])
  return <main id="main"><Assessment strict={strict} then={user ? '/devices/new' : '/signup'} /></main>
}
