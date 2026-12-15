# Builds word-timed captions (ASS) for the narration.
# Phrase windows are the measured speech islands of the WAV (ffmpeg silencedetect -38 dB / 0.25 s);
# inside a window words are spread by syllable weight, pinned to measured keyword cue times.
import re, sys, json

PHRASES = [
    (0.00, 4.63, "Godavari jillallo chala intlo, oka British engineer photo pooja room lo untundi.", {"British": 2.34, "photo": 3.24, "pooja": 3.54}),
    (5.08, 5.72, "Devudi pakkane.", {}),
    (6.24, 9.06, "Enduku? Oka Britisher ki intha gauravam enti?", {"Oka": 7.25, "Britisher": 7.48, "gauravam": 8.24, "enti?": 8.60}),
    (10.21, 13.65, "1833 lo Andhra coast lo bhayankaramaina karuvu vachindi.", {"Andhra": 11.22, "karuvu": 12.96}),
    (14.12, 14.89, "Dokkala Karuvu.", {}),
    (15.25, 17.31, "Lakshala mandi aakalitho chanipoyaru.", {"chanipoyaru.": 16.74}),
    (18.51, 20.43, "Godavari nindaga pravahisthundi...", {}),
    (21.11, 23.33, "kani aa neeru antha samudram loki vellipoyedi.", {"samudram": 22.08}),
    (23.96, 25.54, "Polalaki okka chukka kooda raaledu.", {"chukka": 24.68}),
    (26.01, 31.26, "Appudu vacharu Sir Arthur Cotton. Gurram meeda nadi ventane tirigi, survey chesaru.", {"Sir": 27.00, "Cotton.": 27.68, "Gurram": 28.55, "survey": 30.30}),
    (31.83, 34.47, "Kani problem enti ante, nadi adugu antha isuka.", {"adugu": 32.90, "isuka.": 33.70}),
    (35.04, 36.59, "Isuka meeda anicut ela kadataru?", {"anicut": 35.70, "kadataru?": 36.05}),
    (37.11, 38.85, "Answer Tamil Nadu lo dorikindi.", {"Tamil": 37.86}),
    (39.23, 42.09, "Karikala Chola kattina 2,000 years old Kallanai.", {"2,000": 40.30, "Kallanai.": 41.55}),
    (42.65, 44.86, "Isuka meeda kuda adi inka nilabadi undi.", {"nilabadi": 43.80}),
    (45.32, 49.65, "Ade technique tho, 1847 lo Dowleswaram daggara pani start chesaru.", {"1847": 46.90, "Dowleswaram": 47.70, "start": 48.90}),
    (49.90, 52.63, "Velalla mandi kooleelu, raallu, sunnam.", {"raallu,": 51.20, "sunnam.": 51.95}),
    (53.05, 55.55, "Chala mandi officers \"idi dabbu waste\" annaru.", {"dabbu": 54.30, "waste\"": 54.72}),
    (56.10, 56.96, "Kani Cotton aagaledu.", {"aagaledu.": 56.50}),
    (57.44, 59.37, "1852 ki anicut ready.", {"ready.": 58.95}),
    (60.26, 63.03, "Godavari neeru canals lo, polalloki parugettindi.", {"canals": 61.20, "polalloki": 61.85}),
    (63.59, 66.26, "Endipoyina bhoomi antha pachani vari polaluga maarindi.", {"pachani": 64.75}),
    (66.55, 69.68, "Ippudu daadapu 10 lakh ekaralu ee neetitho pandutunnayi.", {"10": 67.70}),
    (70.18, 73.75, "Anduke Godavari delta ni \"Rice Bowl of Andhra Pradesh\" antaru.", {"delta": 71.40, "\"Rice": 72.10}),
    (74.34, 78.94, "Dowleswaram Cotton Museum lo, aayana vaadina tools, anicut model ippatiki chudochu.", {"tools,": 76.40, "model": 77.40}),
    (79.56, 82.27, "Raithulu aayanni ippatiki \"Cotton Dora\" ani pilustharu.", {"\"Cotton": 80.80}),
    (83.07, 85.10, "Next time meeru annam tinetappudu gurthupettukondi...", {"annam": 83.75}),
    (85.45, 87.75, "aa annam lo konchem Cotton kastam kuda undi.", {"kastam": 86.70}),
]
KEYS = {"cotton", "godavari", "dowleswaram", "anicut", "1833", "1847", "1852", "kallanai", "isuka", "10", "lakh", "rice", "bowl",
        "dokkala", "karuvu", "dora", "british", "britisher", "survey", "waste", "2,000", "museum", "canals", "pachani", "kastam", "samudram"}

def syl(w):
    w = re.sub(r"[^A-Za-z0-9]", "", w).lower()
    if w.isdigit(): return 3 if len(w) >= 4 else 2
    return max(1, len(re.findall(r"[aeiouy]+", w)))

def time_words(t0, t1, text, anchors):
    words = text.split()
    wts = [syl(w) for w in words]
    # cumulative syllable position of each word start
    pos = [0.0]
    for w in wts: pos.append(pos[-1] + w)
    pins = [(0, t0)]
    for i, w in enumerate(words):
        if w in anchors: pins.append((i, anchors[w]))
    pins.append((len(words), t1))
    pins.sort()
    starts = []
    for i in range(len(words)):
        for (ia, ta), (ib, tb) in zip(pins, pins[1:]):
            if ia <= i <= ib and ib > ia:
                if i == ia: starts.append(ta); break
                u = (pos[i] - pos[ia]) / (pos[ib] - pos[ia])
                starts.append(ta + (tb - ta) * u); break
    return list(zip(words, starts))

def chunks(timed, phrase_end):
    out = []; cur = []
    for k, (w, t) in enumerate(timed):
        cur.append((w, t))
        text = " ".join(x for x, _ in cur)
        punct = re.search(r"[,.?!]$|\.\.\.$|\"$", w) is not None
        nxt = timed[k + 1][0] if k + 1 < len(timed) else None
        if punct or len(cur) == 3 or len(text) >= 13 or (nxt and len(text) + len(nxt) > 16):
            out.append(cur); cur = []
    if cur: out.append(cur)
    res = []
    for i, c in enumerate(out):
        st = c[0][1]
        en = out[i + 1][0][1] if i + 1 < len(out) else phrase_end + 0.25
        res.append((st, en, [w for w, _ in c]))
    return res

def ass_time(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"

def clean(w):
    return w.replace('"', '').replace('...', '').rstrip(',.')

def main(out_ass, out_json):
    events = []; allw = []
    for (t0, t1, text, anchors) in PHRASES:
        timed = time_words(t0, t1, text, anchors)
        allw += [(clean(w), round(t, 3)) for w, t in timed]
        for st, en, ws in chunks(timed, t1):
            parts = []
            for w in ws:
                c = clean(w)
                if not c: continue
                key = re.sub(r"[^a-z0-9,]", "", c.lower()) in KEYS
                parts.append(("{\\c&H3FD2FF&}" if key else "{\\c&HFFFFFF&}") + c.upper())
            if parts: events.append((st, min(en, st + 2.2), " ".join(parts)))
    # never overlap
    for i in range(len(events) - 1):
        if events[i][1] > events[i + 1][0]: events[i] = (events[i][0], events[i + 1][0], events[i][2])
    hdr = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Segoe UI Black,86,&H00FFFFFF,&H00FFFFFF,&H00101010,&H96000000,-1,0,0,0,100,100,1,0,1,7,4,2,60,60,540,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    with open(out_ass, "w", encoding="utf-8") as f:
        f.write(hdr)
        for st, en, txt in events:
            pop = "{\\fscx72\\fscy72\\t(0,110,\\fscx106\\fscy106)\\t(110,190,\\fscx100\\fscy100)\\fad(40,60)}"
            f.write(f"Dialogue: 0,{ass_time(st)},{ass_time(en)},Cap,,0,0,0,,{pop}{txt}\n")
    json.dump(allw, open(out_json, "w"), indent=0)
    print(len(events), "caption events")

main(sys.argv[1], sys.argv[2])
