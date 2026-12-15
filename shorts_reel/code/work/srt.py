# words.json (script spelling + voice timings) -> captions.srt, phrase lines: break at . ? ! , or a pause > 0.35 s, max 7 words
import json, re, sys
W = json.load(open(sys.argv[1], encoding='utf8')); out = sys.argv[2]
ts = lambda t: f"{int(t//3600):02d}:{int(t%3600//60):02d}:{int(t%60):02d},{int(round((t%1)*1000)) % 1000:03d}"
lines, cur = [], []
for i, w in enumerate(W):
    cur.append(w); nxt = W[i + 1] if i + 1 < len(W) else None
    if not nxt or re.search(r'[.?!,:…]"?$', w['w']) or len(cur) >= 7 or nxt['s'] - w['e'] > 0.35:
        lines.append(cur); cur = []
with open(out, 'w', encoding='utf8') as f:
    for k, l in enumerate(lines):
        s = l[0]['s']; e = l[-1]['e'] + 0.15
        if k + 1 < len(lines): e = min(e, lines[k + 1][0]['s'] - 0.02)
        txt = ' '.join(x['w'] for x in l).replace('"', '')
        f.write(f"{k + 1}\n{ts(s)} --> {ts(max(e, s + 0.4))}\n{txt}\n\n")
print(len(lines), 'cues')
