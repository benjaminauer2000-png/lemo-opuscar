# Score + foley + mix for the gear-pump training film. Reads events.json (window.EV from the page) and the timeline grid.
# usage (from the library root): .venv/bin/python films/zahnradpumpe/mix.py   → out/mix.wav, out/stems/*.wav
# 100 BPM, 4/4, bar = 2.4 s, 38 bars; one steady pulse from the first bar to the card; one gear tooth passes every two beats.
# Tuned mallets, round bass, dry kick and small percussion (STYLE.md §7); the two near-silences are two-beat stops on the grid.
import sys, json, pathlib
import numpy as np, soundfile as sf
HERE = pathlib.Path(__file__).resolve().parent
LIB = HERE.parent.parent if (HERE.parent.parent / 'core').exists() else pathlib.Path.cwd()
sys.path.insert(0, str(LIB))
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit, compress, noise, bp, lp, hp, t_, env_exp, norm, brown, whoosh, click, clack, thump

S.seed(7); np.random.seed(7)
EVJ = json.loads((HERE / 'events.json').read_text()); DUR = EVJ['dur']; EV = EVJ['ev']
BEAT = .6; BAR = 2.4
b = lambda bar, beat=0: round(bar * BAR + beat * BEAT, 3)
N = int((DUR + .5) * SR)

# ---------- score ----------
SIZE_T = [b(26, k) for k in range(4)] + [b(27, k) for k in range(3)]   # = timeline.js SIZE_T
CH = {   # chord tones (low → high)
  'Am': ['A1', 'A2', 'E3', 'A3', 'C4', 'E4', 'A4', 'C5', 'E5'],
  'F':  ['F1', 'F2', 'C3', 'F3', 'A3', 'C4', 'F4', 'A4', 'C5'],
  'C':  ['C2', 'C3', 'G3', 'C4', 'E4', 'G4', 'C5', 'E5', 'G5'],
  'G':  ['G1', 'G2', 'D3', 'G3', 'B3', 'D4', 'G4', 'B4', 'D5'],
}
PROG = ['Am', 'F', 'C', 'G']
ev = []
chord_of = lambda bar: CH[PROG[int(bar) % 4]]
STOPS = [(b(5), b(5, 2)), (b(25), b(25, 2))]          # two-beat stops: before the reassembly, before the sizes
CARD = b(34); FINAL = b(37); END = DUR
def stopped(t): return any(a - 1e-6 <= t < z - 1e-6 for a, z in STOPS) or t >= FINAL
def put(t, *x):
  if not stopped(t): ev.append((t,) + x)
def putd(**d):
  if not stopped(d['t']): ev.append(d)
def mar16(bar, vel, pat=(3, 5, 6, 5, 4, 6, 7, 6)):    # marimba ostinato in 8ths, same figure every bar
  c = chord_of(bar)
  for i, k in enumerate(pat): put(b(bar, i * .5), 'marimba', c[k], .4, vel * (1.06 if i % 2 == 0 else .88), -.25 + .06 * i)
def bass8(bar, vel=.7):
  c = chord_of(bar)
  for i in range(8): put(b(bar, i * .5), 'jazz_bass', c[1] if i != 7 else c[3], .5, vel * (1 if i % 2 == 0 else .8), 0)
def kick4(bar, vel=.72):
  for k in range(4): put(b(bar, k), 'bass_drum', None, None, vel, 0)
def hat8(bar, vel=.26):
  for i in range(8): putd(t=b(bar, i * .5), inst='hihat', pitch='closed', vel=vel * (1 if i % 2 else .55), pan=.3)
def clap(bar, vel=.4):
  for k in (1, 3): put(b(bar, k), 'claves', None, None, vel, .35)
def pad(bar, vel=.24, n=(3, 4, 5)):
  c = chord_of(bar)
  for j in n: putd(t=b(bar), inst='vibraphone_bowed', pitch=c[j], dur=BAR - .05, vel=vel, pan=-.2 + .2 * (j - 3), attack=.3)

# intro (bar 0 – 1): the shaft alone. Soft pulse + vibraphone motif
for bar in (0, 1):
  kick4(bar, .48); bass8(bar, .48); pad(bar, .2)
for t, p in [(0.3, 'E5'), (1.2, 'C5'), (2.4, 'A4'), (3.0, 'B4'), (3.6, 'C5')]: put(t, 'vibraphone', p, 1.3, .36, .15)
# explode + part names (bar 2 – 4.5): full groove
for bar in range(2, 5):
  kick4(bar); bass8(bar); hat8(bar); mar16(bar, .44)
  if bar >= 3: clap(bar)
# reassembly, dive inside (bar 5.5 – 6)
for bar in (5, 6):
  kick4(bar, .66); bass8(bar, .64); hat8(bar, .22); mar16(bar, .36)
# inside: drive, suction, carrying, displacement, sealing, pressure (bar 7 – 24.5): same pulse, lighter top, bowed pad
for bar in range(7, 25):
  kick4(bar, .6); bass8(bar, .6); hat8(bar, .18); pad(bar, .22); mar16(bar, .28 if bar < 22 else .34)
  if bar >= 22: clap(bar, .3)   # pressure builds: a little more drive
# sizes (bar 25.5 – 27): groove + one glockenspiel note per size, rising
for bar in (25, 26, 27):
  kick4(bar); bass8(bar); hat8(bar); clap(bar); mar16(bar, .42)
for t, n in zip(SIZE_T, ['A5', 'C6', 'D6', 'E6', 'G6', 'A6', 'C7']): put(t, 'glockenspiel', n, .8, .4, .3)
# formula, close, direction of rotation (bar 28 – 33)
for bar in range(28, 34):
  kick4(bar, .7); bass8(bar, .68); hat8(bar, .25); clap(bar); mar16(bar, .42)
# summary card (bar 34 – 36): pulse drops to bass + pad + soft marimba, then the resolve at bar 37
for bar in range(34, 37):
  bass8(bar, .5); pad(bar, .22); mar16(bar, .26); kick4(bar, .4)
for i, p in enumerate(['C4', 'E4', 'G4', 'C5']): ev.append(dict(t=FINAL + i * .02, inst='vibraphone_bowed', pitch=p, dur=END - FINAL, vel=.32, pan=-.3 + .2 * i, attack=.1))
ev.append((FINAL, 'jazz_bass', 'C2', 2.5, .66, 0)); ev.append((FINAL, 'bass_drum', None, None, .6, 0))
for i, p in enumerate(['C5', 'E5', 'G5', 'C6']): ev.append((FINAL + i * .3, 'marimba', p, .6, .42, -.2 + .13 * i))

music = S.render(ev, dur=DUR + .5)
music = S.room(music, size=.38, mix=.14)
music = np.stack([hp(music[:, c], 44) for c in (0, 1)], 1)

# ---------- foley from the picture's events ----------
fol = np.zeros((N, 2))
def ring(fs, d=.5, taus=(.18, .12, .08, .05)):   # inharmonic ring for machined metal
  tt = t_(d); return norm(sum(np.sin(2 * np.pi * f * tt + k) * env_exp(d, tau) for k, (f, tau) in enumerate(zip(fs, taus))))
def metal_land(v=1):   # aluminium block / fittings seating: transient + ring
  tr = hp(noise(.03), 2000) * env_exp(.03, .002)
  r = ring([1870, 2960, 4410, 6230], .6) * .5
  x = np.zeros(int(.6 * SR)); x[:len(tr)] += tr; x += r; x[:int(.35 * SR)] += thump(.5, 110)[:int(.35 * SR)]
  return norm(x) * v
def _unused_plastic_thud(v=1):   # hollow HDPE tank: low hollow body + soft clack
  d = .5; tt = t_(d)
  body = sum(a * np.sin(2 * np.pi * f * tt) * env_exp(d, tau) for f, a, tau in [(142, 1, .09), (231, .6, .06), (390, .35, .04)])
  return norm(body + lp(noise(d), 900) * env_exp(d, .015) * .6 + np.pad(clack(.7, .4), (0, int(d * SR) - len(clack(.7, .4))))) * v
def motor_thud(v=1):
  return norm(thump(1, 62) + np.pad(ring([980, 1530, 2210], .3, (.05, .04, .03)) * .25, (0, int(.35 * SR) - int(.3 * SR)))) * v
def liquid(d=1.6, v=1):   # oil moving: band-limited noise with a slow sweep and bubbling AM
  tt = t_(d); n = noise(d); out = np.zeros_like(n)
  for i in range(0, len(n), 960):
    hi = min(len(n), i + 960); f = 380 + 900 * (i / len(n)); out[i:hi] = bp(n[max(0, i - 4000):hi], f * .6, f * 1.5)[-(hi - i):]
  am = .65 + .35 * np.sin(2 * np.pi * 7.3 * tt) * np.sin(2 * np.pi * 2.1 * tt)
  return norm(out * am * np.sin(np.pi * tt / d) ** 1.2) * v
def hum(d=.7, v=1):   # solenoid pulling in: click + 100 Hz buzz
  tt = t_(d); bz = np.sign(np.sin(2 * np.pi * 100 * tt)) * .3 + np.sin(2 * np.pi * 200 * tt) * .2
  return norm(lp(bz, 1800) * np.minimum(1, tt / .02) * np.exp(-tt / .35)) * v
def pen(d=.55, v=1):
  tt = t_(d); return norm(bp(noise(d), 3500, 7500) * np.sin(np.pi * tt / d) ** .6) * v
def tick(v=1): return click(2.2, v)
def suck(d=.6, v=1):   # breath in before the hush
  tt = t_(d); return norm(bp(noise(d), 500, 2500) * (tt / d) ** 2 * (1 - tt / d) * 4) * v

def mesh(v=1):   # one tooth entering mesh: short dull steel tick
  r = ring([2650, 4100], .12, (.025, .018)) * .4; r[:int(.02 * SR)] += hp(noise(.02), 1500) * env_exp(.02, .003); return norm(r) * v

for e in EV:
  t, ty = e['t'], e['type']; pan = e.get('pan', 0)
  if ty == 'rise': add(fol, whoosh(1.0, 1), t, .12, 0)
  elif ty == 'title': add(fol, tick(), t, .05, 0)
  elif ty == 'launch': add(fol, whoosh(.5, 1), t, .16, pan)
  elif ty == 'seat': add(fol, metal_land(.6), t, .14, pan)
  elif ty == 'dive': add(fol, whoosh(1.2, 1), t, .3, 0)
  elif ty == 'run':   # the gears turn: one quiet mesh tick per tooth (= per beat) until the close slows them
    k = 0
    while t + k * 2 * BEAT < b(34):
      tt0 = t + k * 2 * BEAT
      if not any(a <= tt0 < z for a, z in STOPS): add(fol, mesh(), tt0, .05, .05)
      k += 1
  elif ty == 'flow': add(fol, liquid(e.get('d', 1.6)), t, .2, -.1)
  elif ty == 'size': add(fol, ring([2400 + 250 * e['i'], 3700, 5200], .4), t, .1, -.1)
  elif ty == 'sizeBack': add(fol, whoosh(.6, 1), t, .16, 0)
  elif ty == 'label': add(fol, tick(), t, .06, .5)
  elif ty == 'hush': add(fol, suck(), t + .4, .08, 0)
  elif ty == 'pull': add(fol, whoosh(.9, 1), t, .22, 0)
  elif ty == 'card': add(fol, metal_land(.5), t, .1, 0)
  elif ty == 'press':   # pressure building in the line: low rising hiss
    d = e.get('d', 3); tt = t_(d); add(fol, norm(bp(noise(d), 300, 1400) * (tt / d) ** 1.5 * np.exp(-np.maximum(0, tt - d + .4) * 6)), t, .07, .3)
# room tone under everything
rt = lp(brown(DUR + .5), 260) * .006
fol[:len(rt), 0] += rt; fol[:len(rt), 1] += rt * .97
fol = np.stack([hp(fol[:, c], 36) for c in (0, 1)], 1)

# ---------- mix: music ducked in the two hushes; foley on top of the music ----------
tt = np.arange(N) / SR
duck = np.ones(N)
for a, z in STOPS:   # the two stops: ringing tails cut quickly, room tone only, back on the downbeat
  duck *= 1 - np.clip((tt - a) / .06, 0, 1) * np.clip((z - .01 - tt) / .02, 0, 1)
m = np.zeros((N, 2)); m[:len(music)] = music[:N]
m *= duck[:, None]
mix = m * .8 + fol * 1.0
mix = np.stack([compress(mix[:, c], thr=.35, ratio=2.5) for c in (0, 1)], 1)
mix = np.stack([limit(mix[:, c], .9) for c in (0, 1)], 1)
(HERE / 'out' / 'stems').mkdir(parents=True, exist_ok=True)
sf.write(HERE / 'out' / 'stems' / 'music.wav', m.astype(np.float32), SR)
sf.write(HERE / 'out' / 'stems' / 'foley.wav', fol.astype(np.float32), SR)
sf.write(HERE / 'out' / 'mix.wav', mix[:int(DUR * SR)].astype(np.float32), SR)
print('mix', DUR, 's · peak', float(np.abs(mix).max()))
(HERE / 'CREDITS.music').write_text('\n'.join(S.credits(sorted({x[1] if isinstance(x, tuple) else x['inst'] for x in ev}))) + '\n')
