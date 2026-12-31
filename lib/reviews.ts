/**
 * What people who used DETOXX wrote, in their own words. The section stays off the homepage while this is empty.
 * Add one only with their exact words (cutting is fine, rewriting is not) and their written yes to the name shown.
 * `about` is what they really did: only someone who ran a lockdown on their own phone can speak of results.
 */
export type Review = { topic: string; quote: string; name: string; about: string }
export const reviews: Review[] = []
/** How they came to use it, such as free access or knowing the owner. Shown under the quotes, and required with them. */
export const reviewNote = ''
