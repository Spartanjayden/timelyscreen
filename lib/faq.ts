export type Topic = 'lock' | 'back' | 'setup' | 'pay'
export const topics: Record<Topic, string> = { lock: 'What it does', back: 'Getting your passcode back', setup: 'Setup', pay: 'Payment' }
/** All of them are on the help page. Every answer has to stay true for someone who sets this up alone. */
export const faq: { q: string; a: string; topic: Topic; link?: [string, string] }[] = [
  { topic: 'lock', q: 'Why can’t I use Screen Time for free?', a: 'You can. The filter is Apple’s, and it’s free. But if you set the passcode, you know it, and you can turn the filter off at any time. With DETOXX, you pay for a guided setup and for someone else to hold the passcode.' },
  { topic: 'lock', q: 'Does it block every porn website?', a: 'No filter does. Apple’s works in Safari and in apps that use it. It misses some sites, and it can’t change what apps such as X or Telegram show inside. You can add sites you know it misses, and Reddit, during setup.', link: ['/guides/limits', 'See what it can’t stop'] },
  { topic: 'lock', q: 'Can’t I just turn it off?', a: 'Not without the passcode, and we hold it. There are other ways, with effort. You could remember the passcode, reset the second account through Apple, erase your phone or use another device.', link: ['/guides/limits', 'See every way around it'] },
  { topic: 'lock', q: 'Can I turn it off at certain times?', a: 'No. It’s on 24 hours a day until your date. The length you choose is only how long it lasts.' },
  { topic: 'lock', q: 'Can I block Reddit?', a: 'Yes, it’s optional. It blocks the whole site, and you delete the app during setup. You can’t block only the adult parts.', link: ['/guides/reddit', 'Reddit and other browsers'] },
  { topic: 'lock', q: 'What if I know a site the filter misses?', a: 'Add its address in Apple’s settings during setup, where the guide has you add a test site. We never see it. You can’t add more once your lockdown starts.' },
  { topic: 'lock', q: 'Can I still use my other apps?', a: 'Yes. Calls and the apps you already have keep working and updating. You can’t install new ones until your date, because another browser or a VPN could get around the filter. Install what you need before you start.' },
  { topic: 'lock', q: 'Does it limit other apps or my screen time?', a: 'No. DETOXX only blocks porn, and the settings that stop you getting around the block.' },
  { topic: 'lock', q: 'Is there an app to install?', a: 'No. DETOXX is a website that guides you through Screen Time and keeps the passcode.' },
  { topic: 'lock', q: 'Do I need an accountability partner?', a: 'No. You set it up yourself, and we can’t see your activity.' },
  { topic: 'back', q: 'What if I need my passcode early?', a: 'Ask on your device page. After 72 hours, you have 12 hours to open it. If it’s urgent, say so. A person reads it and can open it sooner, but we can’t promise how quickly. Calls and your other apps keep working.' },
  { topic: 'back', q: 'What if I change my mind?', a: 'Until you activate a lockdown, you can stop at once. After that, you ask on your device page and wait 72 hours. You can cancel the request at any time.' },
  { topic: 'back', q: 'What happens when my lockdown ends?', a: 'You can extend it, or get your passcode and the second account’s password. The block stays on until you turn it off.' },
  { topic: 'back', q: 'What happens if DETOXX shuts down?', a: 'The block and the passcode stay on. During setup, you save a sealed file that holds the passcode and the second account’s password. It opens two weeks after your date, without us.', link: ['/security#recovery', 'Security and recovery'] },
  { topic: 'setup', q: 'Why do I need a second Apple Account?', a: 'Your everyday Apple Account can reset the passcode in minutes. You use a second one instead, and we keep its password until your date.', link: ['/guides/recovery', 'How it works'] },
  { topic: 'setup', q: 'What do I need for setup?', a: 'Your iPhone and an email address that isn’t already an Apple Account. A second screen, such as a computer, makes it easier.' },
  { topic: 'setup', q: 'Which devices does it work on?', a: 'We open each device and version once the lock has been tested on a real one.', link: ['/pricing#before', 'See what’s supported'] },
  { topic: 'setup', q: 'Can I use it on more than one device?', a: 'Yes. Each device needs its own setup and its own second Apple Account.' },
  { topic: 'setup', q: 'Do you ask for my Apple password?', a: 'Never for your everyday account. We keep only the password we make for your second one, encrypted, until your date.', link: ['/security#account', 'How we handle it'] },
  { topic: 'setup', q: 'Can DETOXX see my browsing history?', a: 'No. We have no software on your phone. We can’t see your screen, your browsing or the sites you try to open. We can’t even see whether the block is on.' },
  { topic: 'pay', q: 'Is there a free trial?', a: 'Yes, 7 days on your first monthly, six-month or annual plan. You enter a card, and you pay nothing if you cancel before the 7 days end. A lockdown can last up to 7 days during the trial.', link: ['/terms#trial', 'Trial terms'] },
  { topic: 'pay', q: 'Can I get a refund?', a: 'Yes, in full, within 7 days of your first payment. A lockdown that’s already running keeps its date, and you still get your passcode.', link: ['/terms#refunds', 'Refund terms'] },
  { topic: 'pay', q: 'What happens if I cancel?', a: 'Your plan runs to the end of the time you’ve paid for, or of your free trial. A lockdown that’s already running keeps its date, and you still get your passcode then. You don’t need a plan or a payment for that.' },
  { topic: 'pay', q: 'Does it renew?', a: 'Monthly, six-month and annual plans renew until you cancel in your account. Lifetime is one payment. Prices are in Canadian dollars.' },
]
/** The ones that decide a purchase, in the order people ask them. */
export const homeFaq = ['Can’t I just turn it off?', 'Why can’t I use Screen Time for free?', 'Does it block every porn website?', 'Can DETOXX see my browsing history?', 'What if I need my passcode early?', 'Why do I need a second Apple Account?', 'Can I still use my other apps?', 'Is there a free trial?', 'What happens if I cancel?', 'What happens if DETOXX shuts down?']
  .map((q) => faq.find((x) => x.q === q)!)
