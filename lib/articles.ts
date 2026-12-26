export type Block = string | { h: string } | { list: string[] } | { steps: string[] }
export type Article = { slug: string; title: string; summary: string; checked: string; body: Block[] }
const checked = 'December 2026'

export const articles: Article[] = [
  { slug: 'limits', title: 'Every way around it', summary: 'What DETOXX can’t stop, and how to make it harder to get around.', checked, body: [
    'DETOXX walks you through Screen Time and keeps the passcode. Apple’s software does the blocking. We can’t see, change or check your device.',
    { h: 'Ways around it' },
    { list: ['Remember or record the passcode.', 'Reset the second Apple Account’s password with Apple, then use it to reset the passcode. Apple decides how long that takes.', 'Save the second account’s password during setup.', 'Erase the device, which removes everything on it.', 'Use another device.', 'Use a browser or app that Apple’s web filter doesn’t cover.', 'Visit a site the filter misses. No filter catches everything.', 'Use an app that shows porn inside, such as a social or messaging app. The filter only covers websites.'] },
    { h: 'How to make it harder' },
    { list: ['Don’t save the second account’s password or record the voice.', 'Set up every device you use, and turn off Share Across Devices on each one.', 'Delete other browsers, and apps you use for porn. You can’t reinstall them until your date.', 'Add any site you know the filter misses during setup.'] },
  ] },
  { slug: 'recovery', title: 'Why you need a second Apple Account', summary: 'What it does, what we store, and how the lock can still be undone.', checked, body: [
    'A Screen Time passcode can be reset with an Apple Account. With your everyday account, that takes a few minutes. So you create a second one, used only for recovery, and we keep its password until your date.',
    { h: 'How it works' },
    { steps: ['We show you a strong password.', 'You create the account at account.apple.com with that password, your real details and an email address that isn’t already an Apple Account.', 'You write the email address on paper.', 'Near the end of setup, we show you the password again so that you can add the account on your device.', 'On your date, you get the passcode and the password.'] },
    { h: 'What we store' },
    'The password we made, encrypted. We don’t ask for the account’s email address. We never ask for your everyday Apple password, or ask you to sign out or turn off Find My.',
    { h: 'What stays the same' },
    'You never sign in to the second account on your device. Your everyday account, photos, Find My and Face ID stay as they are.',
    { h: 'How it can still be undone' },
    { list: ['Ask us. After 72 hours, you have 12 hours to open the passcode.', 'Ask Apple to reset the second account’s password. Apple decides how long that takes.', 'Erase the device, or use another one.'] },
    { h: 'If DETOXX closes' },
    'During setup, you save a sealed file with the passcode and the password. It opens two weeks after your date, and nobody can open it sooner, including us. Apple can also help you recover the second account, so use your real details.',
  ] },
  { slug: 'first-days', title: 'The first few days', summary: 'What to do if you find a gap, or want to stop early.', checked, body: [
    { h: 'If you find a gap' },
    'You might find a site the filter missed. You can’t change your settings until your date, so write it down for your next lockdown. You can still delete an app at any time.',
    { h: 'If you want to undo it' },
    { list: ['Charge the device in another room.', 'Wait ten minutes before you decide.', 'You can ask us for the passcode on your device page. There’s a 72-hour wait, and you can cancel at any time.'] },
    { h: 'If something is wrong' },
    'Say so in the same request. A person reads it and can open your passcode sooner.',
  ] },
  { slug: 'reddit', title: 'Reddit, other apps and other browsers', summary: 'How the Reddit option works, and what the filter doesn’t cover.', checked, body: [
    'Apple’s filter works on websites, in Safari and in apps that use it. It can’t hide only some posts, or change what an app shows inside.',
    { h: 'If you block Reddit' },
    { steps: ['You delete the Reddit app during setup.', 'You add reddit.com to Apple’s blocked list, which blocks the whole site.', 'New apps are always blocked, so the app can’t come back until your date.'] },
    { h: 'Other apps that show porn' },
    'DETOXX doesn’t block X, Telegram or other social apps. If you use one for porn, delete it during setup, and you can’t reinstall it until your date. You can also add its website, such as x.com and twitter.com, to Apple’s blocked list during setup.',
    { h: 'Other browsers' },
    'Other browsers may not follow the filter. The guide has you delete them, so that Safari is the only one left.',
  ] },
  { slug: 'version-27', title: 'Where Screen Time settings moved in version 27', summary: 'Where to find the porn filter, app installs and the passcode in each version.', checked, body: [
    'Apple reorganized Screen Time in iOS 27, iPadOS 27 and macOS 27.',
    { h: 'In version 27' },
    { list: ['The filter for adult websites is under Apps & Websites, then Restrictions, then Filtering. On some devices it’s still under Content & Privacy Restrictions.', 'App installs are under Apps & Websites, then App Store.', 'The passcode is under Passcode & Management.'] },
    { h: 'In version 26' },
    { list: ['The filter is under Content & Privacy Restrictions, then App Store, Media, Web, & Games, then Web Content.', 'App installs are under Content & Privacy Restrictions, then iTunes & App Store Purchases.', 'The passcode is on the first Screen Time page.'] },
    'To check your version, open Settings, then General, then About.',
    'Paths can differ on a device in a Family Sharing group. Search at the top of Settings to find a setting by name.',
  ] },
  { slug: 'ending', title: 'Ending a lockdown and removing the passcode', summary: 'What to do on your device once your date arrives.', checked, body: [
    'On your date, open your device page to extend or get your passcode. You can extend by up to about two weeks, until your sealed file opens. For longer, start a new lockdown.',
    { h: 'To remove the passcode' },
    { steps: ['Open Settings, then Screen Time. On version 27, open Passcode & Management as well.', 'Tap Change Screen Time Passcode.', 'Tap Turn Off Screen Time Passcode.', 'Enter the passcode we show you.'] },
    'The porn filter and the other settings stay on until you change them.',
    'You also get the second Apple Account’s password. We delete both seven days after you tell us you have finished.',
  ] },
  { slug: 'more-help', title: 'When you want more than a blocker', summary: 'Who to talk to, and where to start.', checked, body: [
    'DETOXX only blocks access. If porn is affecting your relationships, work, sleep or mood, a person can help in ways we can’t.',
    { h: 'Where to start' },
    { list: ['Your doctor.', 'A therapist or counsellor. You can ask before booking whether they’ve helped with something similar.', 'A support group, in person or online.'] },
    { h: 'If you’re in crisis' },
    'If you might hurt yourself or someone else, call your local emergency number now. To find a free helpline where you live, visit findahelpline.com. Calls always work, whatever you’ve blocked.',
    'DETOXX isn’t medical care.',
  ] },
  { slug: 'home-network', title: 'Filtering your home Wi-Fi', summary: 'How to add a free filter that covers televisions, consoles and computers.', checked, body: [
    'Screen Time protects one device. A filtering DNS service covers everything on your home network. We don’t run one, but you can add one for free.',
    { steps: ['Sign in to your router. The address and password are often printed on a label underneath it.', 'Find the DNS settings, usually under Internet or WAN.', 'Write down the current values, so that you can go back.', 'Enter the addresses of a family filter. Cloudflare’s are 1.1.1.3 and 1.0.0.3.', 'Save, restart the router and check that ordinary websites still open.'] },
    'This doesn’t cover mobile data or a VPN, and anyone with the router password can undo it.',
  ] },
  { slug: 'windows-android', title: 'Windows and Android', summary: 'Why DETOXX doesn’t support them, and what to use instead.', checked, body: [
    'DETOXX relies on the passcode in Apple’s Screen Time. Windows and most Android phones don’t have one for your own account.',
    { h: 'On Windows' },
    'Filter websites on your home network, as described in our Wi-Fi guide. You can also use a standard account, and have someone you trust keep the administrator password.',
    { h: 'On Android' },
    'You can set a filtering DNS service under Private DNS in your network settings. It covers mobile data too, but you can turn it off yourself.',
  ] },
]
