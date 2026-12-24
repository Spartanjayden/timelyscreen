"""Builds the spoken instruction clips. Run offline; the app never sends text to a speech service.

  pip install kokoro-onnx soundfile
  python scripts/build-voice.py <kokoro-v1.0.onnx> <voices-v1.0.bin>

Writes voice/clips.pcm (16 kHz mono s16le, read by the server), voice/clips.json (offsets in
samples) and public/voice.mp3 (the same clips, for countdown and practice in the browser).
"""
import json, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from kokoro_onnx import Kokoro

RATE = 16000
NUM = "zero one two three four five six seven eight nine ten eleven twelve".split()
# Every phrase names a common word, because letters such as B, D and P sound alike.
WORDS = dict(A="apple", B="boat", C="cat", D="dog", E="egg", F="fish", G="garden", H="house", I="island",
  J="jacket", K="kite", L="lemon", M="mountain", N="night", O="orange", P="paper", Q="queen", R="river",
  S="summer", T="table", U="umbrella", V="violin", W="water", X="x-ray", Y="yellow", Z="zebra")

def sums(d):
    """Four different ways to ask for the digit d, all using small numbers."""
    out = [f"{NUM[d + k]} minus {NUM[k]}" for k in (1, 3)]
    out += [f"{NUM[a]} plus {NUM[d - a]}" for a in ((1, d // 2) if d >= 4 else (0, 1) if d >= 1 else (0,))]
    out += [f"{NUM[d + k]} minus {NUM[k]}" for k in (2,)]
    return list(dict.fromkeys(out))[:4]

lines = {
  "test": "If you can hear this clearly, your sound is ready.",
  "open": "Open the passcode screen on your device now. Leave the keypad empty.",
  "ten": "Ten seconds.",
  "five": "Five seconds. Get ready.",
  "first": "Let's begin. Follow each instruction as you hear it.",
  "second": "Well done. Your device should ask for the passcode again. Keep going with these new instructions.",
  "done": "That's everything. Look back at this screen for the next step.",
  "x": "Tap delete, once.",
  # Spoken straight after the last digit, so that it is not the last thing in anyone's ear.
  "own": "Good. Your device now asks for an Apple Account. Sign in with your own. When that is finished, look back at this screen for the next step.",
  "partner": "Good. Your device now asks for an Apple Account. Hand it to the person you trust, and look away while they sign in. Then come back to this screen.",
  "skip": "Good. Your device now asks for an Apple Account. Don't sign in. Tap Cancel, and then tap Skip. When that is finished, look back at this screen for the next step.",
  "openproof": "Open the setting shown on this screen now. Stop when the keypad appears.",
  "proof": "Let's check the lock. Follow each instruction once more.",
  "proofdone": "That's the whole passcode. If the keypad closed and the setting opened, the lock is right. Look back at this screen and tell us what happened.",
}
# Must match "fillers" in lib/practice.ts. "Don't tap" comes first, so nobody taps before hearing it.
FILLERS = [(6, 2), (9, -4), (3, 4), (7, -1), (5, 4), (8, -5), (4, 2), (10, -1)]
for i, (a, b) in enumerate(FILLERS):
    lines[f"n{i}"] = f"Don't tap this one. What is {NUM[a]} {'plus' if b > 0 else 'minus'} {NUM[abs(b)]}?"
for d in range(10):
    lines[f"d{d}"] = f"Tap {NUM[d]}."
    for i, s in enumerate(sums(d)):
        lines[f"m{d}{'abcd'[i]}"] = f"What is {s}? Tap the answer."
for l, w in WORDS.items():
    lines[f"l{l}"] = f"Tap the key with {l}, as in {w}."

model = None
def speak(text):
    global model
    model = model or Kokoro(sys.argv[1], sys.argv[2])
    audio, sr = model.create(text, voice="af_heart", speed=1.0, lang="en-us")
    loud = np.where(np.abs(audio) > 0.01)[0]
    audio = audio[max(0, loud[0] - sr // 50): loud[-1] + sr // 12]
    return subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-",
        "-af", "loudnorm=I=-18:TP=-2,aresample=16000", "-ar", str(RATE), "-f", "s16le", "-"],
        input=audio.astype("<f4").tobytes(), capture_output=True, check=True).stdout

with ProcessPoolExecutor(3) as pool:
    spoken = list(pool.map(speak, lines.values()))
pcm, index, at = [], {}, 0
for key, raw in zip(lines, spoken):
    n = len(raw) // 2
    pcm.append(raw + b"\0" * 640); index[key] = [at, n]; at += n + 320
data = b"".join(pcm)
open("voice/clips.pcm", "wb").write(data)
json.dump({"rate": RATE, "clips": index}, open("voice/clips.json", "w"), separators=(",", ":"))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "voice/clips.pcm",
    "-b:a", "48k", "public/voice.mp3"], check=True)
print(len(index), "clips", round(at / RATE), "s; longest", max((v[1] / RATE, key) for key, v in index.items()))
