'use client'
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main id="main"><div className="narrow stack"><h1>That did not load</h1><p>We could not reach TimelyScreen. Your devices and passcodes are safe. Check your connection and try again.</p><div className="actions"><button className="btn" onClick={() => { reset(); location.reload() }}>Try again</button><a className="link" href="/support">Get help</a></div></div></main>
}
