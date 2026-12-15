# script lines (one per whisper segment) + whisper segments (from word json) -> words.json + script.txt with [shot] marks
import json, re, sys
src, wj, out_words, out_script = sys.argv[1:5]
W = json.load(open(wj, encoding='utf8'))
SEG = [(0.00, 3.56), (3.96, 6.36), (7.42, 7.74), (8.04, 8.74), (9.48, 10.92), (11.14, 14.26), (15.26, 16.64), (17.26, 19.06), (19.52, 21.62),
       (22.72, 25.08), (25.40, 26.40), (26.74, 28.60), (29.36, 32.98), (33.24, 35.62), (36.80, 40.08), (41.12, 43.32)]   # whisper segment times (voy3 run)
segs = [[{'s': a, 'e': b}] for a, b in SEG]
lines = [l.strip() for l in open(src, encoding='utf8') if l.strip()]
print(len(lines), 'script lines,', len(segs), 'whisper segments')
assert len(lines) == len(segs), [' '.join(x['w'] for x in s) for s in segs]
words, script = [], []
syl = lambda t: max(1, len(re.findall(r'[aeiouy]+', re.sub(r'[^a-z]', '', t.lower().replace('-', ' ')))))
for line, sg in zip(lines, segs):
    s0, s1 = sg[0]['s'], sg[-1]['e']; toks = line.split(); script.append(line)
    tk = [t for t in toks if not re.fullmatch(r'\[\w+\]', t) and t not in ('—',)]
    n = [syl(t) for t in tk]; tot = sum(n); c = s0
    for t, k in zip(tk, n): d = (s1 - s0) * k / tot; words.append({'w': t, 's': round(c, 3), 'e': round(c + d - 0.02, 3)}); c += d
json.dump(words, open(out_words, 'w', encoding='utf8'), ensure_ascii=False)
open(out_script, 'w', encoding='utf8').write(' '.join(t for t in ' '.join(script).split() if t != '—') + '\n')
print(len(words), 'words')
