export type Block = string | { h: string } | { list: string[] } | { steps: string[] }
export type Article = { slug: string; title: string; summary: string; checked: string; body: Block[] }
const checked = 'December 2026'

export const articles: Article[] = [
  { slug: 'limits', title: 'Every way around it', summary: 'An honest list of what DETOXXX can’t stop, and how to close the gaps you can.', checked, body: [
    'DETOXXX does two things. It walks you through Apple’s Screen Time settings, and it holds the passcode that protects them. Apple’s software does the blocking. We cannot see your device, change it or check it.',
    { h: 'What the passcode protects' },
    'Once a Screen Time passcode is set, your device asks for it before anyone can change your limits. Until your date, you would need to get past that.',
    { h: 'Ways around it' },
    { list: ['You remember or record the code. The voice makes that hard, not impossible.', 'You reset the passcode with the Apple Account used for recovery. If that is your own account, you can do this at any time, in a few minutes.', 'You erase the device. That removes everything on it.', 'You use a different device with no limits.', 'A browser or app that Apple’s web filter does not cover. This is why we have you delete other browsers and block new apps.', 'A site the filter misses. No filter catches everything.'] },
    { h: 'How to make it firmer' },
    { list: ['Let someone you trust set the recovery account. Nothing else you can do makes as much difference.', 'Set up every device you use at home, not only your phone. Turn off Share Across Devices on each, so that they do not replace each other’s passcode.', 'Turn on both the adult website filter and the block on installing apps.', 'Choose a length you believe in. A kept week does more than an abandoned year.'] },
  ] },
  { slug: 'recovery', title: 'Choosing who can reset your passcode', summary: 'The one choice that decides how firm your lock is.', checked, body: [
    'When you set a Screen Time passcode, your device asks for an Apple Account. That account can reset the passcode later, through “Forgot Passcode?”. So whoever holds it holds a second key.',
    { h: 'Your own account: easy to undo' },
    'You can always get back in without help. It also means that you can end your commitment early by resetting the passcode. It slows you down, and for some people that is enough. Choose it if you live alone, travel a lot, or depend on settings you may need to change quickly.',
    { h: 'Someone you trust: firm' },
    'They type their own Apple Account on your device during setup, while you look away. If you ever need a reset, you have to ask them. That conversation is often what makes the difference.',
    { list: ['Choose someone you can reach in an emergency.', 'You decide what to tell them. “I’m locking my phone down for a month and I need someone else to hold the spare key” is true, and enough.', 'Tell them how long your commitment is.', 'They should never give their password to you, or to us.'] },
    { h: 'Why we do not let you skip it' },
    'Without a recovery account, a lost passcode can leave you with no way to change your settings except erasing the device. Some services tell you to skip it, or ask for your Apple password so that they can hold it. We won’t do either. No commitment is worth that risk.',
  ] },
  { slug: 'first-days', title: 'The first few days', summary: 'What tends to happen after you lock it, and what helps.', checked, body: [
    'For a lot of people the first days are the noisiest. You may find yourself checking whether the lock really works, or building a very good argument for getting the code back. That is not a sign that it isn’t working.',
    { h: 'When it gets loud' },
    { list: ['Put the device in another room. Distance beats willpower.', 'Wait ten minutes before you decide anything. Do something with your hands: dishes, a shower, a walk around the block.', 'Move the hard hour. If it’s always in bed, charge the phone in the kitchen.', 'Tell one person that this week is a hard one. You don’t have to say why.'] },
    { h: 'If you find a gap' },
    'You’ll probably find one: a site the filter missed, an app you forgot. You can’t change the settings until your date, so write it down for next time, and make that device harder to reach for now.',
    { h: 'If you slip' },
    'Nothing here resets. We don’t know, and the date doesn’t change. One night is one night. The lock is still on in the morning.',
    { h: 'If you’re asking us for the code' },
    'We’ll take it seriously if it’s an emergency. There’s a request on your device page, with a 24 hour wait. Most reasons look different after a day, and you can cancel it at any point.',
  ] },
  { slug: 'reddit-x', title: 'Blocking Reddit, X and other browsers', summary: 'Why it’s the whole site or nothing, and how to do it properly.', checked, body: [
    'Reddit and X carry adult posts next to everything else. Apple’s settings can block a whole site or delete a whole app. They can’t remove only some posts, and nor can we. If a tool says it does that on an iPhone, ask how.',
    { h: 'To block them' },
    { steps: ['Delete the app from your device.', 'Add the address to your blocked list: reddit.com, or x.com and twitter.com.', 'Block installing apps, so that the app can’t come back.', 'Open the site in Safari to check that it’s restricted.'] },
    { h: 'Other browsers' },
    'Apple’s filter works in Safari and in apps that use Safari’s engine properly. Some browsers and in-app browsers may not follow your list. Delete the ones you don’t need, then test your list in any you keep.',
    { h: 'If you need Reddit for something' },
    'Decide which matters more for the length of your commitment. A short commitment is a cheap way to find out how much you miss it.',
  ] },
  { slug: 'version-27', title: 'Where Screen Time settings moved in version 27', summary: 'Downtime and App Limits have new names, and one of them works the other way round.', checked, body: [
    'Apple reorganized Screen Time in iOS 27, iPadOS 27 and macOS 27. If an older guide does not match your screen, this is probably why.',
    { list: ['Downtime is now Screen Time Schedule. You used to set the hours when apps were blocked. Now you set the hours when they are available.', 'App Limits is now Time Allowances, grouped by category, with a total for the day.', 'Website and App Store rules can now be found under Apps & Websites on many devices. On others they are still under Content & Privacy Restrictions.', 'The passcode is under Passcode & Management.'] },
    'To check your version, open Settings, then General, then About.',
    'Paths can differ on a device that belongs to a Family Sharing group. The search field at the top of Settings finds a setting by name wherever it has moved.',
  ] },
  { slug: 'ending', title: 'Ending a commitment and removing the passcode', summary: 'What to do on your device once your date arrives.', checked, body: [
    'On your date, open your device from your list. You can extend with the same passcode, or choose to get it.',
    { h: 'To remove the passcode' },
    { steps: ['Open Settings, then Screen Time. On version 27, open Passcode & Management as well.', 'Tap Change Screen Time Passcode.', 'Tap Turn Off Screen Time Passcode.', 'Enter the code we show you.'] },
    'Your limits stay as they are until you change them. You can keep them without a passcode, as a gentler reminder.',
    'We keep the code for seven days after you tell us you have finished, in case you need it again.',
  ] },
  { slug: 'more-help', title: 'When a blocker isn’t enough', summary: 'Who to talk to, and what to say.', checked, body: [
    'A lock can put distance between you and a habit. It can’t tell you why the habit is there. If it’s hurting your relationships, work, sleep or mood, or you keep coming back to it and hate that, a person can do more than we can.',
    { h: 'Where to start' },
    { list: ['Your doctor. “I’m having trouble with porn use and I’d like to talk to someone” is enough. They’ve heard it.', 'A therapist, ideally one who works with compulsive behaviour. You can ask about that before booking.', 'A support group, in person or online. Hearing your own story from a stranger helps more than you’d think.'] },
    { h: 'If you’re in crisis' },
    'If you might hurt yourself or someone else, call your local emergency number now. To find a free helpline where you live, visit findahelpline.com. Calls always work, whatever you’ve locked.',
    'We’re not medical care, and nothing here is a diagnosis.',
  ] },
  { slug: 'home-network', title: 'Filtering your home Wi-Fi as well', summary: 'A free extra layer that covers televisions, consoles and computers.', checked, body: [
    'Screen Time protects one device. A filtering DNS service covers everything on your home network. We do not run one, but you can add one yourself at no cost.',
    { steps: ['Sign in to your router. The address and password are often printed on a label underneath it.', 'Find the DNS settings, usually under Internet or WAN.', 'Write down the current values, so that you can go back.', 'Enter the addresses of a family filter. Cloudflare’s are 1.1.1.3 and 1.0.0.3.', 'Save, restart the router and check that ordinary websites still open.'] },
    'This does not cover mobile data or a VPN, and anyone with the router password can undo it. Consider asking someone else to keep that password.',
  ] },
  { slug: 'windows-android', title: 'Windows and Android', summary: 'Why we do not support them, and what to use for now.', checked, body: [
    'DETOXXX works with the passcode built into Apple’s Screen Time. Windows and most Android phones have no equivalent passcode for your own account, so holding one for you would protect nothing. We would rather tell you that than sell you a switch that does not do anything.',
    { h: 'On Windows' },
    'You can block websites with a filter on your home network. See our guide to home Wi-Fi. If you use an administrator account, you can undo most limits yourself. Using a standard account day to day, with the administrator password held by someone you trust, closes most of that gap.',
    { h: 'On Android' },
    'Digital Wellbeing offers app timers and a bedtime mode, which work as reminders. The names and options vary by phone.',
  ] },
]
