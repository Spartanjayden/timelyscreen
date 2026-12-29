/**
 * The homepage headline. `a` is shown unless the HERO setting names another, and an ad's link can ask for
 * one with ?utm_content=hero-b, for everyone who follows it. Each line has the width that makes them equally
 * long, and a smaller size if even the narrowest letters are too wide.
 */
type Line = [text: string, stretch: number, size?: number]
export const heroes = {
  a: [['Block *porn*.', 73.7], ['Make it hard', 68.7], ['to unblock.', 74]],
  b: [['The porn', 113.7, .885], ['blocker that’s', 65.2, .885], ['harder to quit.', 65, .885]],
  c: [['Decide at 1 PM.', 62], ['Stick to it', 88.2], ['at 1 AM.', 125]],
} satisfies Record<string, Line[]>
export type Hero = keyof typeof heroes
const is = (v: unknown): v is Hero => typeof v === 'string' && Object.hasOwn(heroes, v)
export function heroFor(content?: unknown): Hero {
  const asked = typeof content === 'string' ? content.match(/^hero-(\w)$/)?.[1] : null, set = process.env.HERO?.trim().toLowerCase()
  return is(asked) ? asked : is(set) ? set : 'a'
}
