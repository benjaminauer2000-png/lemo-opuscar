# Voice + score + foley + mix for the DC-motor training film. Voice: the customer's takes, cut to voice/takes/S01.wav … S14.wav.
# Without takes the mix is music and effects only (for the timing preview).
# usage (from the library root): .venv/bin/python films/gleichstrommotor/mix.py   → out/mix.wav, out/stems/*.wav
# The voice is on top; a calm mallet bed (100 BPM, Am–F–C–G) runs under it and ducks about 10 dB while the voice speaks.
import sys, json, pathlib, subprocess, os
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

# ---------- voice: the customer's 9 takes at their place in the film ----------
VO = {e['id']: e['t'] for e in EV if e['type'] == 'vo'}
FILES = {k: HERE / 'voice' / 'takes' / f'{k}.wav' for k in VO}
FF = os.environ.get('FFMPEG', 'ffmpeg')
def load(path):
  raw = subprocess.run([FF, '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
  return np.frombuffer(raw, np.float32).astype(np.float64)
voice = np.zeros(N)
for k, f in FILES.items():
  if not f.exists(): print('no take', k); continue
  x = load(f)
  x = hp(x, 75)
  act = x[np.abs(x) > .02]; x = x * (.1 / np.sqrt(np.mean(act ** 2)))   # every take at the same speech level
  x = compress(x, thr=.2, ratio=2.2)
  i = int(VO[k] * SR); voice[i:i + len(x)] += x[:N - i]
# envelope for the ducking: voice active (fast attack, slow release)
env = np.abs(voice); k = int(.02 * SR); env = np.convolve(env, np.ones(k) / k, 'same')
act = (env > .01).astype(float)
rel = int(.6 * SR); a = np.zeros(N); cur = 0
for i in range(0, N, 240):   # 5 ms steps
  tgt = act[i:i + 240].max(); cur = max(tgt, cur - 240 / rel); a[i:i + 240] = cur
duck = 1 - .68 * np.convolve(a, np.ones(2400) / 2400, 'same')   # −10 dB under speech

# ---------- score: one calm bed for the whole film ----------
SEC = [('S01', .75), ('S02', .9), ('S03', .6), ('S04', .8), ('S05', .6), ('S06', .75), ('S07', .9), ('S08', .55), ('S09', .7), ('S10', .8), ('S11', .55), ('S12', .55), ('S13', .85), ('S14', .85)]
LOGO = [e['t'] for e in EV if e['type'] == 'card'][0]
def level(t):
  lv = .7
  for k, v in SEC:
    if t >= VO[k] - .4: lv = v
  return lv
CH = {
  'Am': ['A1', 'A2', 'E3', 'A3', 'C4', 'E4', 'A4', 'C5', 'E5'],
  'F':  ['F1', 'F2', 'C3', 'F3', 'A3', 'C4', 'F4', 'A4', 'C5'],
  'C':  ['C2', 'C3', 'G3', 'C4', 'E4', 'G4', 'C5', 'E5', 'G5'],
  'G':  ['G1', 'G2', 'D3', 'G3', 'B3', 'D4', 'G4', 'B4', 'D5'],
}
PROG = ['Am', 'F', 'C', 'G']
ev = []
chord_of = lambda bar: CH[PROG[int(bar) % 4]]
FINAL = round(LOGO / BAR) * BAR
NB = int(FINAL / BAR)
for bar in range(NB):
  t0 = b(bar); lv = level(t0); c = chord_of(bar)
  for j in (3, 4, 5): ev.append(dict(t=t0, inst='vibraphone_bowed', pitch=c[j], dur=BAR - .05, vel=.2 * lv + .06, pan=-.2 + .2 * (j - 3), attack=.3))
  for i, kk in enumerate((3, 5, 6, 5, 4, 6, 7, 6)): ev.append((b(bar, i * .5), 'marimba', c[kk], .4, (.3 * lv) * (1.06 if i % 2 == 0 else .86), -.25 + .06 * i))
  for i in range(4): ev.append((b(bar, i), 'jazz_bass', c[1] if i != 3 else c[3], .55, .5 * lv + .1, 0))
  if lv >= .75:
    for k2 in range(4): ev.append((b(bar, k2), 'bass_drum', None, None, .42 * lv, 0))
    for i in range(8): ev.append(dict(t=b(bar, i * .5), inst='hihat', pitch='closed', vel=.16 * lv * (1 if i % 2 else .55), pan=.3))
END = DUR
for i, p in enumerate(['C4', 'E4', 'G4', 'C5']): ev.append(dict(t=FINAL + i * .02, inst='vibraphone_bowed', pitch=p, dur=END - FINAL, vel=.32, pan=-.3 + .2 * i, attack=.1))
ev.append((FINAL, 'jazz_bass', 'C2', 2.5, .62, 0)); ev.append((FINAL, 'bass_drum', None, None, .5, 0))
for i, p in enumerate(['C5', 'E5', 'G5', 'C6']): ev.append((FINAL + i * .3, 'marimba', p, .6, .4, -.2 + .13 * i))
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
def spark(d=.5, v=1):   # contact arc: random crackle bursts
  x = np.zeros(int(d * SR))
  for p in np.random.rand(int(46 * d)) ** 1.6 * (d - .02):
    i = int(p * SR); g = hp(noise(.012), 2600) * env_exp(.012, .002) * np.random.uniform(.3, 1); x[i:i + len(g)] += g[:len(x) - i]
  return norm(x) * v
def shimmer(d=1.4, v=1):   # magnetic field building up: soft beating fifth
  tt = t_(d); return norm(sum(np.sin(2 * np.pi * f * tt) * a for f, a in ((220, 1), (221.3, .8), (330.6, .5), (441, .25))) * np.sin(np.pi * tt / d) ** 1.5) * v
def spring(v=1):
  d = .45; tt = t_(d); return norm(np.sin(2 * np.pi * (520 + 260 * np.exp(-tt / .06)) * tt + 1.5 * np.sin(2 * np.pi * 38 * tt)) * env_exp(d, .09)) * v
def motor_bed(v, dt):   # hum and brush noise; pitch and level follow the picture's rotor speed
  sp = np.interp(np.arange(N) / SR, np.arange(len(v)) * dt, v); on = np.clip(sp / .25, 0, 1)
  ph = 2 * np.pi * np.cumsum(46 + 95 * sp) / SR
  tone = np.sin(ph) + .5 * np.sin(2 * ph) + .22 * np.sin(4 * ph + .4) + .1 * np.sin(16 * ph / 2)
  return (tone * .5 + bp(noise(N / SR)[:N], 900, 3200) * .10) * on * (.5 + .5 * np.minimum(1, sp / .6))

for e in EV:
  t, ty = e['t'], e['type']; pan = e.get('pan', 0); d = e.get('d')
  if ty == 'rise': add(fol, whoosh(1.0, 1), t, .12, 0)
  elif ty == 'launch': add(fol, whoosh(.5, 1), t, .13, pan)
  elif ty == 'dive': add(fol, whoosh(1.4, 1), t, .18, 0)
  elif ty == 'seat': add(fol, metal_land(.6), t, .12, pan)
  elif ty == 'label': add(fol, tick(), t, .035, .4)
  elif ty == 'field': add(fol, shimmer(1.8), t, .06, 0)
  elif ty == 'current': add(fol, hum(.6), t, .07, 0)
  elif ty == 'springs': add(fol, spring(), t, .06, -.1)
  elif ty == 'spark': add(fol, spark(d or .5), t, .12, -.1)
  elif ty in ('switch', 'clack'): add(fol, clack(.8, .6), t, .12, pan)
  elif ty == 'stall': add(fol, motor_thud(.9), t, .16, 0)
  elif ty == 'weight': add(fol, motor_thud(.9), t, .2, -.3); add(fol, metal_land(.4), t, .05, -.3)
  elif ty == 'thrust': add(fol, whoosh(.45, 1), t, .12, .2)
  elif ty == 'morph': add(fol, whoosh(.9, 1), t, .1, .3); add(fol, pen(.9), t + .2, .05, .3)
  elif ty == 'write': add(fol, pen(.6), t, .045, -.3)
  elif ty == 'press': x = lp(noise(d or 1.6), 420); add(fol, norm(x * np.sin(np.linspace(0, np.pi, len(x)))), t, .1, .2)
  elif ty == 'flow': add(fol, liquid(d or 1.6), t, .13, .2)
  elif ty == 'warn': add(fol, S.render([(0, 'marimba', 'A3', .5, .5, 0), (.16, 'marimba', 'E3', .6, .5, 0)], dur=1.2)[:, 0], t, .5, .2)
  elif ty == 'chime': add(fol, S.render([(0, 'marimba', 'E5', .5, .4, 0), (.14, 'marimba', 'A5', .7, .4, 0)], dur=1.3)[:, 0], t, .35, .2)
  elif ty == 'short': add(fol, spark(1.1), t, .3, -.2); add(fol, motor_thud(1), t, .22, -.2)
  elif ty == 'card': add(fol, metal_land(.5), t, .1, 0)
  elif ty == 'speed': bed = motor_bed(np.array(e['v']), e['dt']) * .016; fol[:, 0] += bed; fol[:, 1] += bed
  elif ty != 'vo': print('no sound for', ty)
# room tone under everything
rt = lp(brown(DUR + .5), 260) * .006
fol[:len(rt), 0] += rt; fol[:len(rt), 1] += rt * .97
fol = np.stack([hp(fol[:, c], 36) for c in (0, 1)], 1)

# ---------- mix ----------
m = np.zeros((N, 2)); m[:len(music)] = music[:N]
m *= duck[:, None]
mix = m * 2.6 + fol * 1.6 + voice[:, None] * 1.6
mix = np.stack([compress(mix[:, c], thr=.35, ratio=2.5) for c in (0, 1)], 1)
mix = np.stack([limit(mix[:, c], .9) for c in (0, 1)], 1)
(HERE / 'out' / 'stems').mkdir(parents=True, exist_ok=True)
sf.write(HERE / 'out' / 'stems' / 'music.wav', m.astype(np.float32), SR)
sf.write(HERE / 'out' / 'stems' / 'foley.wav', fol.astype(np.float32), SR)
sf.write(HERE / 'out' / 'stems' / 'voice.wav', voice.astype(np.float32), SR)
sf.write(HERE / 'out' / 'mix.wav', mix[:int(DUR * SR)].astype(np.float32), SR)
print('mix', DUR, 's · peak', float(np.abs(mix).max()))
(HERE / 'CREDITS.music').write_text('\n'.join(S.credits(sorted({x[1] if isinstance(x, tuple) else x['inst'] for x in ev}))) + '\n')
