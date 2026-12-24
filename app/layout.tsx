import type { Metadata, Viewport } from 'next'
import './globals.css'
import { Wordmark } from '@/components/logo'
import { currentUser } from '@/lib/api'
import { brand } from '@/lib/brand'
import { siteUrl } from '@/lib/site'
import { accountsOff } from '@/lib/supabase'

export const viewport: Viewport = { themeColor: '#0e0d0c' }
export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: brand.title, template: `%s · ${brand.name}` },
    description: brand.description,
    applicationName: brand.name,
    openGraph: { siteName: brand.name, title: brand.title, description: brand.description, type: 'website' },
    twitter: { card: 'summary_large_image' },
  }
}
const links = <><a href="/#how">How it works</a><a href="/#features">Features</a><a href="/pricing">Pricing</a><a href="/guides">Guides</a><a href="/login">Sign in</a></>

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await currentUser()
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {accountsOff && <p className="note warn small">Preview. Accounts are switched off here, so nothing can touch real customers. Signing up and signing in will not work.</p>}
        <header className="top"><div className="wrap">
          <a className="brand" href={user ? '/dashboard' : '/'}><Wordmark height={26} /></a>
          {user ? <nav className="app" aria-label="Main"><a href="/dashboard">Devices</a><a href="/account">Account</a><a className="opt" href="/support">Help</a></nav> : <>
            <nav aria-label="Main">{links}<a className="btn small" href="/start">Get started</a></nav>
            <details className="menu"><summary>Menu</summary><div>{links}<a href="/start">Get started</a></div></details>
          </>}
        </div></header>
        {children}
        <footer><div className="wrap">
          <Wordmark height={20} />
          <div className="links"><a href="/pricing">Pricing</a><a href="/guides">Guides</a><a href="/support">Help</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></div>
          <p>For adults, on their own devices. Independent, and not affiliated with Apple. Not medical care.</p>
        </div></footer>
      </body>
    </html>
  )
}
