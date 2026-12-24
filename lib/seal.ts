import { roundAt, timelockEncrypt, type ChainClient } from 'tlock-js'
import { answer } from './practice'

/**
 * drand "quicknet", a public randomness service run by a group of independent organizations.
 * Sealing needs only these published values, so no request leaves our server.
 */
export const chain = {
  public_key: '83cf0f2896adee7eb8b5f01fcad3912212c437e0073e911fb90022d3e760183c8c4b450b6a0a6c3ac6a5776a2d1064510d1fec758c921cc22b0e17e63aaf4bcb5ed66304de9cf809bd274ca73bab4af5a6e9c76a4bc09e76eae8991ef5ece45a',
  period: 3, genesis_time: 1692803367,
  hash: '52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971',
  groupHash: 'f477d5c89f21a17c863a7f937c6a6d15859414d2be09cd448d4279af331c5d3e',
  schemeID: 'bls-unchained-g1-rfc9380', metadata: { beaconID: 'quicknet' },
}
const offline = { chain: () => ({ baseUrl: '', info: async () => chain }) } as unknown as ChainClient
/** Days between the end date and the moment the copy opens by itself. */
export const margin = 14

/** Types the spoken instructions out, the way the device would. */
export function typed(cues: string[]) {
  return cues.reduce((s, c) => (c === 'x' ? s.slice(0, -1) : s + answer(c)), '')
}
/** Nobody can open the result before `opens`: not the customer, and not us. */
export async function seal(code: string, opens: number, account?: string | null) {
  const round = roundAt(opens, chain)
  return { round, text: await timelockEncrypt(round, Buffer.from('Your Screen Time passcode is ' + code + (account ? '\nThe password of your second Apple Account is ' + account : '')), offline) }
}
