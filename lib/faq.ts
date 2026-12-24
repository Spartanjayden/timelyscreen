/** Questions a careful buyer asks. Every answer has to stay true for someone who sets this up alone. */
export const faq: { q: string; a: string; link?: [string, string] }[] = [
  { q: 'Can I just uninstall it?', a: 'There is nothing to uninstall. The limits are Apple’s own, on your device, and they ask for a code you don’t have.' },
  { q: 'Could I remember the code?', a: 'Possibly. It is built to be hard to follow, not impossible to remember. You can also write it down as you hear it. That part is on you.' },
  { q: 'Can I reset it through Apple?', a: 'That depends on the recovery you choose. With your own Apple Account you can reset the code yourself. With someone you trust, you have to ask them. We show you how strong each one is before you pick.', link: ['/guides/recovery', 'Compare the recovery options'] },
  { q: 'Can I do it without telling anyone?', a: 'Yes. But on your own, your Apple Account can undo the code, so the lock slows you down rather than stops you. Involving one person makes it much firmer.' },
  { q: 'What if there’s an emergency?', a: 'Phone calls always work, and so does every app you choose to allow. If you need a setting changed, you can ask us for an emergency release. There is a 24 hour wait, so it can’t be used on impulse.' },
  { q: 'Does it block Reddit and X?', a: 'You can block the whole site and delete the app. We can’t remove only the adult posts, and neither can Apple’s filter.' },
  { q: 'Can I block a specific site?', a: 'Yes. You add it on your device, in Apple’s settings. The list never comes to us.' },
  { q: 'Can it stop me installing apps?', a: 'Yes, with Apple’s own setting. Install what you need first, because you won’t be able to until your date.' },
  { q: 'What happens on my date?', a: 'You get the code, or you extend. Your limits stay as they are until you change them.' },
  { q: 'What if I cancel my plan?', a: 'You still get your code on its date. Always. We never hold it back over a payment.' },
  { q: 'Can I use it on more than one device?', a: 'Yes. Each gets its own code. Set up every device you’d reach for, or the one you skip becomes the way around.' },
  { q: 'Do you see my history?', a: 'No. We have no access to your device, your browsing or the sites you block.' },
  { q: 'Do I need a computer?', a: 'A second screen makes it much easier: instructions on one, settings on the other. It can be a computer, a tablet or a borrowed phone.' },
  { q: 'What about apps I need?', a: 'You choose what stays before anything locks: maps, banking, health, work, sign-in codes.' },
]
