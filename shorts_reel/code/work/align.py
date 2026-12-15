# script tokens + whisper words -> words.json (script spelling, whisper timings). Fuzzy DP alignment, many-to-one aware.
import json, re, sys, difflib
scr, wj, out = sys.argv[1:4]
norm = lambda s: re.sub(r"[^a-z0-9]", '', s.lower())
toks = [t for t in open(scr, encoding='utf8').read().split() if not re.fullmatch(r'\[\w+\]', t)]
W = json.load(open(wj, encoding='utf8'))
a = [norm(t) for t in toks]; b = [norm(w['w']) for w in W]
sim = lambda x, y: difflib.SequenceMatcher(None, x, y).ratio()
n, m = len(a), len(b); NEG = -1e9
S = [[NEG] * (m + 1) for _ in range(n + 1)]; P = [[None] * (m + 1) for _ in range(n + 1)]
S[0][0] = 0
for i in range(n + 1):
    for j in range(m + 1):
        if S[i][j] == NEG: continue
        if i < n and j < m:
            v = S[i][j] + (sim(a[i], b[j]) - 0.45) * 2
            if v > S[i + 1][j + 1]: S[i + 1][j + 1] = v; P[i + 1][j + 1] = (i, j, 'm')
        if i < n and S[i][j] - 0.4 > S[i + 1][j]: S[i + 1][j] = S[i][j] - 0.4; P[i + 1][j] = (i, j, 'a')   # script token w/o whisper word
        if j < m and S[i][j] - 0.4 > S[i][j + 1]: S[i][j + 1] = S[i][j] - 0.4; P[i][j + 1] = (i, j, 'b')   # extra whisper word
res = [None] * n; i, j = n, m; extra = {}
while (i, j) != (0, 0):
    pi, pj, k = P[i][j]
    if k == 'm': res[pi] = [W[pj]['s'], W[pj]['e']]
    elif k == 'b': extra.setdefault(pi, []).append(pj)   # whisper word between script tokens: glue onto neighbour
    i, j = pi, pj
for i in range(n):   # unmatched script tokens: split the time of the previous matched token
    if res[i] is None:
        p = res[i - 1] if i else [0, 0.2]; nx = next((res[k][0] for k in range(i + 1, n) if res[k]), p[1] + 0.3)
        res[i] = [p[1], max(p[1] + 0.05, min(nx, p[1] + 0.35))]
for i, js in extra.items():   # extend the token before an extra whisper word to cover it
    if i - 1 >= 0: res[i - 1][1] = max(res[i - 1][1], max(W[j]['e'] for j in js))
json.dump([{"w": t, "s": round(s, 3), "e": round(e, 3)} for t, (s, e) in zip(toks, res)], open(out, 'w', encoding='utf8'), ensure_ascii=False)
print(n, 'tokens,', sum(1 for r in res if r), 'timed,', sum(len(v) for v in extra.values()), 'extra whisper words')
