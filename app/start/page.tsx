import { Assessment } from '@/components/assessment'
import { currentUser } from '@/lib/api'

export const metadata = { title: 'Build your setup', description: 'Nine optional questions, and a setup you can change. Your answers never leave your browser.' }
export default async function Start() {
  return <main id="main"><Assessment then={(await currentUser()) ? '/devices/new' : '/signup'} /></main>
}
