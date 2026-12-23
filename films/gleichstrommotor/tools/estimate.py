# Placeholder word times from the script (until the customer's recording arrives) → voice/align.json {take: {len, words: [[word, t0, t1]…]}}
import re, json, pathlib
H = pathlib.Path(__file__).resolve().parent.parent
p = re.split(r'=== (S\d\d) · .*? ===', (H / 'sprecherskript.txt').read_text()); out = {}
for i in range(1, len(p), 2):
  t = 0; W = []
  for para in p[i + 1].strip().split('\n'):
    if not para.strip(): t += .25; continue
    for w in para.split():
      d = (len(w) + 1) / 17.5; W.append([w, round(t, 3), round(t + d, 3)]); t += d
      if w[-1] in '.?:': t += .55
      elif w[-1] == ',': t += .22
  out[p[i]] = {'len': round(t, 2), 'words': W}
(H / 'voice/align.json').write_text(json.dumps(out, ensure_ascii=False))
print({k: v['len'] for k, v in out.items()}, sum(v['len'] for v in out.values()) / 60)
