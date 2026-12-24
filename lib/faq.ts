/** Questions a careful buyer asks. Every answer has to stay true for someone who sets this up alone. */
export const faq: { q: string; a: string; link?: [string, string] }[] = [
  { q: 'Can I just uninstall it?', a: 'There is nothing to uninstall. The limits are Apple’s own, on your device, and they ask for a code you don’t have.' },
  { q: 'Could I remember the code?', a: 'Possibly. It is built to be hard to follow, not impossible to remember. You can also write it down as you hear it. That part is on you.' },
  { q: 'Can I reset it through Apple?', a: 'That depends on the mode. In Standard, yes, with your own Apple Account. In Accountability, you have to ask the person you chose. We show you how each one can be undone before you pick.', link: ['/guides/recovery', 'Compare the modes'] },
  { q: 'Can I do it without telling anyone?', a: 'Yes. But in Standard, your own Apple Account can undo the code, so it slows you down rather than stops you. Strict is made for doing this alone. We only offer it on versions where we’ve tested that it holds, and we tell you before you pay.', link: ['/guides/recovery', 'See how each mode can be undone'] },
  { q: 'What if there’s an emergency?', a: 'Phone calls always work, and so does every app you choose to allow. If something is wrong, tell us and a person looks at it. If nobody has answered after 24 hours, your first request opens by itself.' },
  { q: 'What if I just change my mind?', a: 'You can, but not on the spot. In the first hour you can undo a setup mistake. After that there’s a three day wait, and you can cancel it at any time.' },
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
