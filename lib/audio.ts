import 'server-only'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import index from '@/voice/clips.json'
import { paces, type Pace } from './pace'

const RATE = index.rate
const clips = index.clips as unknown as Record<string, [number, number]>
let pcm: Promise<Buffer> | undefined


/**
 * Joins the two instruction sequences into one recording on our own server. The browser receives
 * sound only, so neither the code nor a readable list of instructions reaches the page. The
 * countdown is part of the recording, because a phone pauses page timers behind another app.
 */
export async function compose(passes: string[][], pace: Pace, lead = 0) {
  const source = await (pcm ??= readFile(path.join(process.cwd(), 'voice/clips.pcm')))
  const gap = paces[pace]
  const seconds = (key: string) => clips[key][1] / RATE
  const cues: [string, number][] = lead ? [['open', 0], ['ten', lead - 10], ['five', lead - 5]] : []
  cues.push(['first', lead])
  let t = lead + seconds('first') + 0.6
  for (const cue of passes[0]) { cues.push([cue, t]); t += gap }
  const secondAt = t + 0.8
  cues.push(['second', secondAt])
  t = secondAt + seconds('second') + 0.6
  for (const cue of passes[1]) { cues.push([cue, t]); t += gap }
  cues.push(['done', t])
  const length = t + seconds('done') + 0.3

  const data = Buffer.alloc(Math.ceil(length * RATE) * 2)
  for (const [key, at] of cues) {
    const [from, count] = clips[key]
    source.copy(data, Math.round(at * RATE) * 2, from * 2, (from + count) * 2)
  }
  const head = Buffer.alloc(44)
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8)
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22)
  head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34)
  head.write('data', 36); head.writeUInt32LE(data.length, 40)
  return { wav: Buffer.concat([head, data]), secondAt, length }
}
