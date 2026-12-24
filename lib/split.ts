/**
 * Splits a recovery password in the browser, so that the server never holds more than half.
 * Each half is random on its own; only both together give the password.
 */
const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
export function encode(bytes: Uint8Array) {
  let bits = 0, n = 0, out = ''
  for (const b of bytes) { bits = bits << 8 | b; n += 8; while (n >= 5) { n -= 5; out += abc[bits >> n & 31] } bits &= (1 << n) - 1 }
  return out
}
export function decode(text: string) {
  let bits = 0, n = 0
  const out: number[] = []
  for (const c of text.toUpperCase().replace(/[^A-Z2-7]/g, '')) { bits = bits << 5 | abc.indexOf(c); n += 5; if (n >= 8) { n -= 8; out.push(bits >> n & 255); bits &= (1 << n) - 1 } }
  return Uint8Array.from(out)
}
const xor = (a: Uint8Array, b: Uint8Array) => a.map((x, i) => x ^ b[i])
const group = (s: string) => s.match(/.{4}/g)!.join('-')
/** The fixed start satisfies Apple's rule for a capital, a small letter and a digit. */
const asPassword = (b: Uint8Array) => 'Dx7-' + group(encode(b).toLowerCase())
export function make() {
  const [secret, mine] = [0, 1].map(() => crypto.getRandomValues(new Uint8Array(10)))
  return { password: asPassword(secret), mine: group(encode(mine)), ours: encode(xor(secret, mine)) }
}
export function join(mine: string, ours: string) {
  const [a, b] = [decode(mine), decode(ours)]
  return a.length === 10 && b.length === 10 ? asPassword(xor(a, b)) : null
}
