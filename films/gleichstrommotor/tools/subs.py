# Subtitles from voice/align.json (script spelling, word times of the recording) → out/subs.ass, untertitel.srt
# usage: python3 films/gleichstrommotor/tools/subs.py
import json, re, difflib, pathlib
HERE = pathlib.Path(__file__).resolve().parent.parent
ALIGN = json.loads((HERE / 'voice/align.json').read_text())
EV = json.loads((HERE / 'events.json').read_text())['ev']; VO = {e['id']: e['t'] for e in EV if e['type'] == 'vo'}
MAXC = 96
cues = []
for k in VO:
  aw = ALIGN[k]['words']; words = [x[0] for x in aw]; t0 = [x[1] for x in aw]; t1 = [x[2] for x in aw]
  # chunks: sentence ends always break; long sentences break at commas, else near the middle
  sents, cur = [], []
  for i, w in enumerate(words):
    cur.append(i)
    if w[-1] in '.?!:': sents.append(cur); cur = []
  if cur: sents.append(cur)
  def split(ix):
    s = ' '.join(words[i] for i in ix)
    if len(s) <= MAXC: return [ix]
    best, bs = None, 1e9
    for n in range(1, len(ix)):
      l = len(' '.join(words[i] for i in ix[:n])); sc = abs(l - len(s) / 2) - (40 if words[ix[n - 1]][-1] == ',' else 0)
      if sc < bs: bs, best = sc, n
    return split(ix[:best]) + split(ix[best:])
  for s in sents:
    for ix in split(s): cues.append([VO[k] + t0[ix[0]], VO[k] + t1[ix[-1]], ' '.join(words[i] for i in ix)])
cues.sort()
for i, c in enumerate(cues):
  nxt = cues[i + 1][0] - .05 if i + 1 < len(cues) else c[1] + 3
  speech = c[1] - c[0]; c[1] = min(max(c[1] + .35, c[0] + max(1.8, speech + .6)), max(nxt, c[1]))
def ts(x): h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60; return f'{h}:{m:02d}:{s:05.2f}'
ass = ['[Script Info]', 'ScriptType: v4.00+', 'PlayResX: 1920', 'PlayResY: 1080', 'WrapStyle: 0', '',
  '[V4+ Styles]', 'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
  'Style: Sub,Inter Medium,40,&H00E9EFF1,&H00E9EFF1,&H00101010,&H90000000,0,0,0,0,100,100,0,0,1,1.2,2.5,2,260,260,40,1', '',
  '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text']
for a, z, s in cues: ass.append(f'Dialogue: 0,{ts(a)},{ts(z)},Sub,,0,0,0,,{s}')
(HERE / 'out').mkdir(exist_ok=True); (HERE / 'out/subs.ass').write_text('\n'.join(ass) + '\n')
srt = []
for i, (a, z, s) in enumerate(cues, 1):
  f = lambda x: f'{int(x // 3600):02d}:{int(x % 3600 // 60):02d}:{int(x % 60):02d},{int(round(x % 1 * 1000)) % 1000:03d}'
  srt += [str(i), f'{f(a)} --> {f(z)}', s, '']
(HERE / 'untertitel.srt').write_text('\n'.join(srt))
print(len(cues), 'cues; longest', max(len(c[2]) for c in cues), 'chars')
