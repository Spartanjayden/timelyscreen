import { Ads } from '@/components/ads'
import { Assessment } from '@/components/assessment'
import { currentUser, offers } from '@/lib/api'
import { page } from '@/lib/seo'

export const metadata = page('Build your setup', 'Answer six optional questions to get a Screen Time setup you can edit. Your answers stay in your browser.', '/start')
export default async function Start() {
  const [user, { lockdown }] = await Promise.all([currentUser(), offers()])
  return <main id="main"><Assessment open={lockdown} then={user ? '/devices/new' : '/signup'} /><Ads page="/start" /></main>
}
