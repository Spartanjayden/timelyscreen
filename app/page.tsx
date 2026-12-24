export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams
  return (
    <main id="main" className="flush">
      {deleted && <div className="wrap" style={{ paddingTop: 20 }}><p className="note" role="status">Your account and devices were deleted.</p></div>}
      <div className="hero"><div className="wrap">
        <div className="stack">
          <h1>Keep the limits you set for yourself</h1>
          <p>Your iPhone can already block sites, apps and late nights. The trouble is that you know the passcode. TimelyScreen holds it for you until the date you choose.</p>
          <div className="actions"><a className="btn" href="/signup">Get started</a><a className="link" href="/demo">Try the passcode practice</a></div>
          <p className="small soft">For your own iPhone, iPad or Mac. Nothing to install.</p>
        </div>
        <div className="lockshot"><div className="phone" role="img" aria-label="An iPhone asking for a Screen Time passcode">
          <header><span>Cancel</span><b>Screen Time</b></header>
          <div className="asked"><b>Enter Screen Time Passcode</b><div className="dots"><i /><i /><i /><i /></div></div>
          <div className="pad" style={{ marginTop: 26 }}>{'123456789'.split('').map((n) => <button key={n} tabIndex={-1} disabled>{n}</button>)}</div>
        </div></div>
      </div></div>

      <section className="band"><div className="wrap cols">
        <h2>How it works</h2>
        <ol className="flow">
          <li><div><h3>Choose your limits and your dates</h3><p>Block adult sites, stop new apps, set daily time or quiet hours. Commit for a day, a month or up to a year.</p></div></li>
          <li><div><h3>Follow the steps on your device</h3><p>We show each setting one at a time, with a picture of what to tap. Everything uses Apple’s own Screen Time.</p></div></li>
          <li><div><h3>Set a passcode you are unlikely to remember</h3><p>A voice tells you what to tap, using small sums, letters and digits that you delete again. Four digits end up on the keypad, and you were too busy to notice which.</p></div></li>
          <li><div><h3>Get on with your life</h3><p>When your time is up, extend it or get the passcode back. Your choice.</p></div></li>
        </ol>
      </div></section>

      <section className="band"><div className="wrap cols">
        <h2>What it can and cannot do</h2>
        <div className="stack">
          <p>TimelyScreen adds a wait between an impulse and a decision. For many habits that wait is the whole battle.</p>
          <p>It is not a cage. You could write the code down as you hear it, or reset it with the Apple Account you chose for recovery. If you want more distance than that, ask someone you trust to be the only person who can reset it. We guide you through both.</p>
          <p>We never ask for your Apple password, see your screen or learn which sites you block.</p>
          <p><a href="/guides/limits">Read about the limits in full</a></p>
        </div>
      </div></section>

      <section className="band"><div className="wrap cols">
        <h2>Questions people ask</h2>
        <div>
          <details><summary>What if I need my passcode in an emergency?</summary><p>Phone calls always work, and so do the apps you marked as always allowed. If you must change a setting, you or the person you chose can reset the passcode through Apple.</p></details>
          <details><summary>What if I cancel my plan?</summary><p>Your passcode still becomes available on the date you chose. We never hold it back over a payment.</p></details>
          <details><summary>Can I use it on my child’s phone?</summary><p>No. Apple’s Family Sharing is made for that. TimelyScreen is for adults who set limits on their own devices.</p></details>
          <details><summary>Does it work on Windows or Android?</summary><p>Not at the moment. <a href="/guides/windows-android">Here is what to use instead</a>.</p></details>
          <details><summary>Do I need two devices?</summary><p>It is easiest to read the steps on a computer and make the changes on your phone. One device works too.</p></details>
        </div>
      </div></section>
      <section className="band"><div className="wrap stack"><h2>Start with one day</h2><p>See how it feels before you choose something longer.</p><div className="actions"><a className="btn" href="/signup">Get started</a><a className="link" href="/pricing">See prices</a></div></div></section>
    </main>
  )
}
