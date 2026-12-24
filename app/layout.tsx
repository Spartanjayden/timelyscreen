import type { Metadata, Viewport } from 'next'
import './globals.css'
import { Mark } from '@/components/ui'
import { currentUser } from '@/lib/api'
import { siteUrl } from '@/lib/site'

export const viewport: Viewport = { themeColor: '#ffffff' }
export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: 'TimelyScreen: keep the Screen Time limits you set', template: '%s · TimelyScreen' },
    description: 'Set your own Screen Time limits on iPhone, iPad or Mac. TimelyScreen holds the passcode until the date you choose.',
  }
}
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await currentUser()
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="top"><div className="wrap">
          <a className="brand" href={user ? '/dashboard' : '/'}><Mark />TimelyScreen</a>
          <nav aria-label="Main">{user
            ? <><a href="/dashboard">Devices</a><a href="/account">Account</a><a className="opt" href="/support">Help</a></>
            : <><a className="opt" href="/guides">Guides</a><a href="/pricing">Pricing</a><a href="/login">Sign in</a><a className="btn small opt" href="/signup">Get started</a></>}
          </nav>
        </div></header>
        {children}
        <footer><div className="wrap">
          <span>TimelyScreen is independent, and is not affiliated with Apple.</span>
          <a href="/pricing">Pricing</a><a href="/guides">Guides</a><a href="/support">Help</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a>
        </div></footer>
      </body>
    </html>
  )
}
