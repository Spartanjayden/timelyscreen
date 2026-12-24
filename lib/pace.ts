/** Seconds between spoken instructions. */
export const paces = { normal: 4, slow: 5.5 } as const
export type Pace = keyof typeof paces
/** Seconds of countdown, so there is time to reach the passcode screen. */
export const leads = [20, 30, 60]
