import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { Count } from '@/components/count'
import { Cta } from '@/components/cta'
import { Menu } from '@/components/menu'
import { Wordmark } from '@/components/logo'
import { currentUser } from '@/lib/api'
import { brand } from '@/lib/brand'
import { pixelId } from '@/lib/meta'
import { countVisits, siteUrl } from '@/lib/site'
import { accountsOff } from '@/lib/supabase'

// Fetched with the page rather than after the styles, so that headlines do not jump. Cut by scripts/build-font.py; other letters load from globals.css when needed.
const archivo = localFont({ src: './archivo.woff2', variable: '--archivo', adjustFontFallback: false, weight: '400 900', declarations: [{ prop: 'font-stretch', value: '62% 125%' }] })
export const viewport: Viewport = { themeColor: '#0e0d0c' }
export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: brand.title, template: `%s · ${brand.name}` },
    description: brand.description,
    applicationName: brand.name,
    openGraph: { siteName: brand.name, type: 'website' },
  }
}
const main = <><a href="/#how">How it works</a><a href="/#pricing">Pricing</a></>

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await currentUser()
  return (
    <html lang="en" className={archivo.variable}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {accountsOff && <p className="note warn small">Preview. Accounts are switched off here, so nothing can touch real customers. Signing up and signing in will not work.</p>}
        <header className="top"><div className="wrap">
          <a className="brand" href={user ? '/dashboard' : '/'}><Wordmark height={26} /></a>
          {user ? <nav className="app" aria-label="Main"><a href="/dashboard">Devices</a><a href="/account">Account</a><a className="opt" href="/support">Help</a></nav> : <>
            <nav aria-label="Main">{main}<a href="/login">Sign in</a><Cta at="top" /></nav>
            <a className="enter" href="/login">Sign in</a>
            <Menu>{main}<a href="/security">Security</a><a href="/support">Help</a><a href="/guides">Guides</a><Cta at="menu" /></Menu>
          </>}
        </div></header>
        {children}
        {countVisits && <Count />}
        <footer><div className="wrap">
          <Wordmark height={20} />
          <div className="links"><a href="/pricing">Pricing</a><a href="/guides">Guides</a><a href="/support">Help</a><a href="/security">Security</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a>{pixelId && <a href="/privacy#ads">Ad choices</a>}</div>
          <p>For adults, on their own devices. Not affiliated with Apple. Not medical care.</p>
        </div></footer>
      </body>
    </html>
  )
}
