/** Practice only: sample codes made in the browser. Real codes are made in the database. */
const keys = ['ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ']
export const letters = ['', '', ...keys]
const rnd = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0] % n
const words: Record<string, string> = { A: 'apple', B: 'boat', C: 'cat', D: 'dog', E: 'egg', F: 'fish', G: 'garden', H: 'house', I: 'island', J: 'jacket', K: 'kite', L: 'lemon', M: 'mountain', N: 'night', O: 'orange', P: 'paper', Q: 'queen', R: 'river', S: 'summer', T: 'table', U: 'umbrella', V: 'violin', W: 'water', X: 'x-ray', Y: 'yellow', Z: 'zebra' }

/** The sums recorded in voice/, in the same order as scripts/build-voice.py. */
export function sums(d: number) {
  const plus = d >= 4 ? [1, Math.floor(d / 2)] : d >= 1 ? [0, 1] : [0]
  return [...new Set([1, 3].map((k) => `${d + k} − ${k}`).concat(plus.map((a) => `${a} + ${d - a}`), `${d + 2} − 2`))].slice(0, 4)
}
/** Sums that must not be tapped. The same as FILLERS in scripts/build-voice.py. */
export const fillers = ['6 + 2', '9 − 4', '3 + 4', '7 − 1', '5 + 4', '8 − 5', '4 + 2', '10 − 1']
export function describe(cue: string) {
  if (cue[0] === 'n') return `Don’t tap this one. What is ${fillers[+cue[1]]}?`
  if (cue === 'x') return 'Tap delete, once.'
  if (cue[0] === 'l') return `Tap the key with ${cue[1]}, as in ${words[cue[1]]}.`
  if (cue[0] === 'm') return `What is ${sums(+cue[1])['abcd'.indexOf(cue[2])]}? Tap the answer.`
  return `Tap ${cue[1]}.`
}
export const answer = (cue: string) => (cue === 'x' ? 'x' : cue[0] === 'n' ? '' : cue[0] === 'l' ? String(keys.findIndex((k) => k.includes(cue[1])) + 2) : cue[1])

/**
 * The same rules as ts_private.cue, cue_apart, weave and script: twelve instructions, with three
 * decoys that are deleted again and two sums that are not tapped, one of them always before the
 * fourth digit. tests/db/practice.test.ts compares the two, so that practice can never quietly
 * become easier than the real thing.
 */
function cue(d: number, useLetters: boolean) {
  const roll = rnd(100)
  if (useLetters && d >= 2 && roll < 40) return 'l' + letters[d][rnd(letters[d].length)]
  return roll < 85 ? `m${d}${'abcd'[rnd(4)]}` : `d${d}`
}
function cueApart(d: number, useLetters: boolean, used?: string) {
  for (;;) {
    const c = cue(d, useLetters)
    if (!used || c !== used && (d < 2 || !useLetters || c[0] !== used[0])) return c
  }
}
function weave(digits: string[], useLetters: boolean) {
  const decoys = [0, 0, 0], quiet = rnd(2) + 1, out: string[] = []
  const decoy = () => cue(rnd(10), useLetters)
  for (let i = 0; i < 3; i++) decoys[rnd(3)]++
  digits.forEach((d, i) => {
    if (i === 3 || i === quiet) out.push('n' + rnd(fillers.length))
    let left = decoys[i] ?? 0
    while (left > 0) {
      if (left >= 2 && i <= 1 && rnd(2) === 0) { out.push(decoy(), decoy(), 'x', 'x'); left -= 2 }
      else { out.push(decoy(), 'x'); left-- }
    }
    out.push(d)
  })
  return out
}
export function script(code: number[], useLetters: boolean, times: number) {
  let used: string[] = []
  return Array.from({ length: times }, () => weave(used = code.map((d, i) => cueApart(d, useLetters, used[i])), useLetters))
}
/** Two entries, then a third when the lock is going to be checked, as it is in every lockdown. */
export function sample(useLetters: boolean, check = false) {
  const code = Array.from({ length: 4 }, () => rnd(10))
  return { passes: [...script(code, useLetters, 2), ...(check ? script(code, useLetters, 1) : [])], code: code.join('') }
}
