export const metadata = { title: 'Page not found' }
export default function NotFound() {
  return <main id="main"><div className="narrow stack"><h1>We could not find that page</h1><p>The link may be old, or the device may have been removed.</p><div className="actions"><a className="btn" href="/dashboard">Go to your devices</a><a className="link" href="/support">Get help</a></div></div></main>
}
