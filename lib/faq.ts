export type Topic = 'lock' | 'back' | 'setup' | 'pay'
export const topics: Record<Topic, string> = { lock: 'What it does', back: 'Getting your passcode back', setup: 'Setup', pay: 'Payment' }
/** The ones marked `home` decide a purchase; all of them are on the help page. Every answer has to stay true for someone who sets this up alone. */
export const faq: { q: string; a: string; topic: Topic; home?: boolean; link?: [string, string] }[] = [
  { topic: 'lock', home: true, q: 'How is this different from Screen Time?', a: 'DETOXX uses Screen Time, but we keep the passcode. You can’t change your limits on the spot.' },
  { topic: 'lock', home: true, q: 'Can I get around it?', a: 'Yes, with effort. You could remember the passcode, reset the second account through Apple, erase your device or use another one.', link: ['/guides/limits', 'See every way around it'] },
  { topic: 'lock', q: 'Does it block adult websites?', a: 'It turns on Apple’s built-in web filter, which limits them in Safari and in apps that use it. No filter catches everything.' },
  { topic: 'lock', q: 'Can it block social media?', a: 'Yes. Block the website and delete the app, or set a daily limit. You can’t block only part of a site or app.' },
  { topic: 'lock', q: 'Can I block a specific website?', a: 'Yes. You add it in Apple’s settings, and we never receive your list.' },
  { topic: 'lock', q: 'Can it stop me installing apps?', a: 'Yes. Install what you need first, because you can’t add apps until your lockdown ends.' },
  { topic: 'lock', q: 'Is there an app to install?', a: 'No. DETOXX is a website that guides you through Screen Time and keeps the passcode.' },
  { topic: 'lock', q: 'Do I need an accountability partner?', a: 'No. You set it up yourself, and we can’t see your activity.' },
  { topic: 'back', q: 'What if I need my passcode urgently?', a: 'Calls and the apps you allowed always work. If something is wrong, tell us on your device page. A person reads it and can open your passcode sooner. If nobody has, you can open it after 72 hours.' },
  { topic: 'back', q: 'What if I change my mind?', a: 'Until you activate a lockdown, you can stop at once. After that, ask on your device page. 72 hours later, you have 12 hours to open your passcode. You can cancel at any time.' },
  { topic: 'back', q: 'What happens when my lockdown ends?', a: 'You can extend it, or get your passcode and the second account’s password. Your limits stay on until you change them.' },
  { topic: 'back', q: 'What if DETOXX is offline, or closes?', a: 'Your limits and passcode stay on. During setup, you save a sealed file that holds the passcode. It opens two weeks after your date, without us.', link: ['/security#recovery', 'Security and recovery'] },
  { topic: 'setup', home: true, q: 'Why do I need a second Apple Account?', a: 'Your everyday Apple Account can reset the passcode in minutes. You use a second one instead, and we keep its password until your date.', link: ['/guides/recovery', 'How it works'] },
  { topic: 'setup', q: 'What do I need for setup?', a: 'Your iPhone and an email address that isn’t already an Apple Account. A second screen, such as a computer, makes it easier.' },
  { topic: 'setup', q: 'Which devices does it work on?', a: 'We open each device and version once the lock has been tested on a real one.', link: ['/pricing#before', 'See what’s supported'] },
  { topic: 'setup', q: 'Can I use it on more than one device?', a: 'Yes. Each device needs its own setup and its own second Apple Account.' },
  { topic: 'setup', q: 'Do you ask for my Apple password?', a: 'Never for your everyday account. We keep only the password we make for your second one, encrypted, until your date.', link: ['/security#account', 'How we handle it'] },
  { topic: 'setup', q: 'Can you see what I do?', a: 'No. We can’t see your device, your browsing or the sites you block.' },
  { topic: 'pay', q: 'Can I get a refund?', a: 'Yes, in full, within 7 days of your first payment. A lockdown that’s already running keeps its date, and you still get your passcode.', link: ['/terms#refunds', 'Refund terms'] },
  { topic: 'pay', q: 'What if I cancel my plan?', a: 'You still get your passcode on its date. You don’t need a plan or a payment for that.' },
  { topic: 'pay', q: 'Does it renew?', a: 'Monthly, six-month and annual plans renew until you cancel in your account. Lifetime is one payment. Prices are in US dollars.' },
]
