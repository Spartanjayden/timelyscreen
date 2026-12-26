export type Topic = 'lock' | 'back' | 'setup' | 'pay'
export const topics: Record<Topic, string> = { lock: 'What it does', back: 'Getting your passcode back', setup: 'Setup', pay: 'Payment' }
/** The ones marked `home` decide a purchase; all of them are on the help page. Every answer has to stay true for someone who sets this up alone. */
export const faq: { q: string; a: string; topic: Topic; home?: boolean; link?: [string, string] }[] = [
  { topic: 'lock', home: true, q: 'How is this different from Screen Time?', a: 'DETOXX uses Screen Time’s own filter for adult websites, but we keep the passcode. You can’t turn the filter off on the spot.' },
  { topic: 'lock', home: true, q: 'Does it block all porn?', a: 'No filter does. Apple’s filter works in Safari and in apps that use it. It misses some sites, and it can’t change what apps such as X or Telegram show inside.', link: ['/guides/limits', 'See what it can’t stop'] },
  { topic: 'lock', home: true, q: 'Can I get around it?', a: 'Yes, with effort. You could remember the passcode, reset the second account through Apple, erase your device or use another one.', link: ['/guides/limits', 'See every way around it'] },
  { topic: 'lock', q: 'Can I turn it off at certain times?', a: 'No. It’s on 24 hours a day until your date. The length you choose is only how long it lasts.' },
  { topic: 'lock', q: 'Can I block Reddit?', a: 'Yes, it’s optional. It blocks the whole site, and you delete the app during setup. You can’t block only the adult parts.', link: ['/guides/reddit', 'Reddit and other browsers'] },
  { topic: 'lock', q: 'What if I know a site the filter misses?', a: 'Add its address in Apple’s settings during setup, where the guide has you add a test site. We never see it. You can’t add more once your lockdown starts.' },
  { topic: 'lock', q: 'Why can’t I install apps?', a: 'A new browser or a VPN could get around the filter. Install what you need before you start. Apps you already have keep working and updating.' },
  { topic: 'lock', q: 'Does it limit other apps or my screen time?', a: 'No. DETOXX only blocks porn, and the settings that stop you getting around the block.' },
  { topic: 'lock', q: 'Is there an app to install?', a: 'No. DETOXX is a website that guides you through Screen Time and keeps the passcode.' },
  { topic: 'lock', q: 'Do I need an accountability partner?', a: 'No. You set it up yourself, and we can’t see your activity.' },
  { topic: 'back', q: 'What if I need my passcode urgently?', a: 'Calls and your other apps keep working. If something is wrong, tell us on your device page. A person reads it and can open your passcode sooner. If nobody has, you can open it after 72 hours.' },
  { topic: 'back', q: 'What if I change my mind?', a: 'Until you activate a lockdown, you can stop at once. After that, ask on your device page. 72 hours later, you have 12 hours to open your passcode. You can cancel at any time.' },
  { topic: 'back', q: 'What happens when my lockdown ends?', a: 'You can extend it, or get your passcode and the second account’s password. The block stays on until you turn it off.' },
  { topic: 'back', q: 'What if DETOXX is offline, or closes?', a: 'The block and the passcode stay on. During setup, you save a sealed file that holds the passcode. It opens two weeks after your date, without us.', link: ['/security#recovery', 'Security and recovery'] },
  { topic: 'setup', home: true, q: 'Why do I need a second Apple Account?', a: 'Your everyday Apple Account can reset the passcode in minutes. You use a second one instead, and we keep its password until your date.', link: ['/guides/recovery', 'How it works'] },
  { topic: 'setup', q: 'What do I need for setup?', a: 'Your iPhone and an email address that isn’t already an Apple Account. A second screen, such as a computer, makes it easier.' },
  { topic: 'setup', q: 'Which devices does it work on?', a: 'We open each device and version once the lock has been tested on a real one.', link: ['/pricing#before', 'See what’s supported'] },
  { topic: 'setup', q: 'Can I use it on more than one device?', a: 'Yes. Each device needs its own setup and its own second Apple Account.' },
  { topic: 'setup', q: 'Do you ask for my Apple password?', a: 'Never for your everyday account. We keep only the password we make for your second one, encrypted, until your date.', link: ['/security#account', 'How we handle it'] },
  { topic: 'setup', q: 'Can you see what I do?', a: 'No. We can’t see your device, your browsing or the sites you try to open.' },
  { topic: 'pay', q: 'Can I get a refund?', a: 'Yes, in full, within 7 days of your first payment. A lockdown that’s already running keeps its date, and you still get your passcode.', link: ['/terms#refunds', 'Refund terms'] },
  { topic: 'pay', q: 'What if I cancel my plan?', a: 'You still get your passcode on its date. You don’t need a plan or a payment for that.' },
  { topic: 'pay', q: 'Does it renew?', a: 'Monthly, six-month and annual plans renew until you cancel in your account. Lifetime is one payment. Prices are in US dollars.' },
]
