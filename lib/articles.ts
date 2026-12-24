export type Block = string | { h: string } | { list: string[] } | { steps: string[] }
export type Article = { slug: string; title: string; summary: string; checked: string; body: Block[] }
const checked = 'December 2026'

export const articles: Article[] = [
  { slug: 'limits', title: 'What TimelyScreen can and cannot stop', summary: 'An honest list of the gaps, and how to close the ones you can.', checked, body: [
    'TimelyScreen does two things. It guides you through Apple’s Screen Time settings, and it holds the passcode that protects them. Apple’s software does the blocking. We cannot see your device, change it or check it.',
    { h: 'What the passcode protects' },
    'Once a Screen Time passcode is set, your device asks for it before anyone can change your limits. Until your date, you would need to get past that.',
    { h: 'Ways around it' },
    { list: ['You remember or record the code. The voice makes that hard, not impossible.', 'You reset the passcode with the Apple Account used for recovery. If that is your own account, you can do this at any time.', 'You erase the device. That removes everything on it.', 'You use a different device with no limits.', 'A browser or app that Apple’s web filter does not cover. This is why we suggest deleting other browsers and blocking new apps.'] },
    { h: 'How to make it firmer' },
    { list: ['Let someone you trust set the recovery account.', 'Set up every device you use at home, not only your phone. Turn off Share Across Devices on each, so that they do not replace each other’s passcode.', 'Turn on both adult website limits and the block on installing apps.', 'Choose a length you believe in. A kept week does more than an abandoned year.'] },
    'If a habit is harming your health, work or relationships, a doctor or counselor can help in ways that a passcode cannot.',
  ] },
  { slug: 'recovery', title: 'Choosing who can reset your passcode', summary: 'Your own Apple Account, or one that belongs to someone you trust.', checked, body: [
    'When you set a Screen Time passcode, your device asks for an Apple Account. That account can reset the passcode later, through “Forgot Passcode?”.',
    { h: 'Your own account' },
    'You can always get back in without help. It also means that you can end your commitment early by resetting the passcode. Choose this if you live alone, travel a lot or depend on settings you may need to change quickly.',
    { h: 'Someone you trust' },
    'They type their own Apple Account on your device during setup, while you look away. If you ever need a reset, you have to ask them. That conversation is often what makes the difference.',
    { list: ['Choose someone you can reach in an emergency.', 'Tell them how long your commitment is.', 'They should never give their password to you, or to us.'] },
    { h: 'Why we do not let you skip it' },
    'Without a recovery account, a forgotten passcode can leave you with no way to change your settings except erasing the device. No commitment is worth that risk.',
  ] },
  { slug: 'version-27', title: 'Where Screen Time settings moved in version 27', summary: 'Downtime and App Limits have new names, and one of them works the other way round.', checked, body: [
    'Apple reorganized Screen Time in iOS 27, iPadOS 27 and macOS 27. If an older guide does not match your screen, this is probably why.',
    { list: ['Downtime is now Screen Time Schedule. You used to set the hours when apps were blocked. Now you set the hours when they are available.', 'App Limits is now Time Allowances, grouped by category, with a total for the day.', 'Website and App Store rules can now be found under Apps & Websites on many devices. On others they are still under Content & Privacy Restrictions.', 'The passcode is under Passcode & Management.'] },
    'To check your version, open Settings, then General, then About.',
    'Paths can differ on a device that belongs to a Family Sharing group. The search field at the top of Settings finds a setting by name wherever it has moved.',
  ] },
  { slug: 'ending', title: 'Ending a commitment and removing the passcode', summary: 'What to do on your device once your date arrives.', checked, body: [
    'On your date, open your device in TimelyScreen. You can extend with the same passcode, or choose to get it.',
    { h: 'To remove the passcode' },
    { steps: ['Open Settings, then Screen Time. On version 27, open Passcode & Management as well.', 'Tap Change Screen Time Passcode.', 'Tap Turn Off Screen Time Passcode.', 'Enter the code that TimelyScreen shows you.'] },
    'Your limits stay as they are until you change them. You can keep them without a passcode, as a gentler reminder.',
    'We keep the code for seven days after you tell us you have finished, in case you need it again.',
  ] },
  { slug: 'home-network', title: 'Filtering your home Wi-Fi as well', summary: 'A free extra layer that covers televisions, consoles and computers.', checked, body: [
    'Screen Time protects one device. A filtering DNS service covers everything on your home network. TimelyScreen does not run one, but you can add one yourself at no cost.',
    { steps: ['Sign in to your router. The address and password are often printed on a label underneath it.', 'Find the DNS settings, usually under Internet or WAN.', 'Write down the current values, so that you can go back.', 'Enter the addresses of a family filter. Cloudflare’s are 1.1.1.3 and 1.0.0.3.', 'Save, restart the router and check that ordinary websites still open.'] },
    'This does not cover mobile data or a VPN, and anyone with the router password can undo it. Consider asking someone else to keep that password.',
  ] },
  { slug: 'windows-android', title: 'Windows and Android', summary: 'Why we do not support them yet, and what to use for now.', checked, body: [
    'TimelyScreen works with the passcode built into Apple’s Screen Time. Windows and most Android phones have no equivalent passcode for your own account, so holding one for you would protect nothing. We would rather tell you that than sell you a switch that does not do anything.',
    { h: 'On Windows' },
    'You can block websites with a filter on your home network. See our guide to home Wi-Fi. If you use an administrator account, you can undo most limits yourself. Using a standard account day to day, with the administrator password held by someone you trust, closes most of that gap.',
    { h: 'On Android' },
    'Digital Wellbeing offers app timers and a bedtime mode, which work as reminders. The names and options vary by phone.',
  ] },
]
