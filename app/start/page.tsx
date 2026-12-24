import { Assessment } from '@/components/assessment'
import { currentUser, strictOffers } from '@/lib/api'

export const metadata = { title: 'Build your setup', description: 'Nine optional questions, and a setup you can change. Your answers never leave your browser.' }
export default async function Start() {
  const [user, strict] = await Promise.all([currentUser(), strictOffers()])
  return <main id="main"><Assessment strict={strict} then={user ? '/devices/new' : '/signup'} /></main>
}
