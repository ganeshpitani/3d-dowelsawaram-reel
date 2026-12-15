# usage: python seg_align.py script_segs.txt words.json words_out.json script_out.txt [segs.json]
# use when whisper translates instead of transcribing (Telugu -> English): one script line per whisper segment, words spread by syllables
# script lines (one per whisper segment) + whisper segments (from word json) -> words.json + script.txt with [shot] marks
import json, re, sys
src, wj, out_words, out_script = sys.argv[1:5]
W = json.load(open(wj, encoding='utf8'))
SEG = json.load(open(sys.argv[5] if len(sys.argv) > 5 else wj.rsplit('.', 1)[0] + '.segs.json'))   # whisper segment times written by transcribe.py (edit by hand to merge/split)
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
