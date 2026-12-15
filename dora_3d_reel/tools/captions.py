# Builds frame-accurate word & phrase captions (JSON + SRT + ASS) pinned to the 32 measured acoustic speech islands
# of "Generated Audio December 13, 2026 - 4_04PM.wav" (duration: 87.950s).
import re, sys, json, os

# Exact acoustic speech windows measured at 10ms resolution (-37 dB threshold) + word anchors:
PHRASES = [
    (0.00, 1.92, "Godavari jillallo chala intlo,", {"chala": 1.21}),
    (2.41, 4.61, "oka British engineer photo pooja room lo untundi.", {"photo": 3.24, "pooja": 3.81}),
    (5.07, 5.71, "Devudi pakkane.", {}),
    (6.43, 6.84, "Enduku?", {}),
    (7.40, 9.04, "Oka Britisher ki intha gauravam enti?", {"Britisher": 7.56, "gauravam": 8.24, "enti?": 8.62}),
    (10.20, 13.58, "1833 lo Andhra coast lo bhayankaramaina karuvu vachindi.", {"Andhra": 11.22, "bhayankaramaina": 11.98, "karuvu": 12.96}),
    (14.14, 14.88, "Dokkala Karuvu.", {"Karuvu.": 14.48}),
    (15.59, 17.24, "Lakshala mandi aakalitho chanipoyaru.", {"aakalitho": 16.12, "chanipoyaru.": 16.74}),
    (18.58, 20.37, "Godavari nindaga pravahisthundi...", {"nindaga": 19.15, "pravahisthundi...": 19.63}),
    (21.15, 23.25, "kani aa neeru antha samudram loki vellipoyedi.", {"samudram": 22.08, "vellipoyedi.": 22.74}),
    (23.97, 25.46, "Polalaki okka chukka kooda raaledu.", {"chukka": 24.68, "raaledu.": 25.12}),
    (26.55, 28.08, "Appudu vacharu Sir Arthur Cotton.", {"Sir": 27.08, "Cotton.": 27.68}),
    (29.03, 31.24, "Gurram meeda nadi ventane tirigi, survey chesaru.", {"tirigi,": 29.92, "survey": 30.35}),
    (31.87, 34.41, "Kani problem enti ante, nadi adugu antha isuka.", {"nadi": 32.52, "antha": 33.29, "isuka.": 33.68}),
    (35.09, 36.54, "Isuka meeda anicut ela kadataru?", {"anicut": 35.70, "kadataru?": 36.06}),
    (37.48, 38.82, "Answer Tamil Nadu lo dorikindi.", {"Tamil": 37.86, "dorikindi.": 38.41}),
    (39.48, 42.05, "Karikala Chola kattina 2,000 years old Kallanai.", {"2,000": 40.65, "Kallanai.": 41.55}),
    (42.77, 44.80, "Isuka meeda kuda adi inka nilabadi undi.", {"nilabadi": 43.82}),
    (45.80, 46.66, "Ade technique tho,", {"technique": 46.08}),
    (46.95, 49.57, "1847 lo Dowleswaram daggara pani start chesaru.", {"Dowleswaram": 47.72, "start": 48.90}),
    (50.35, 52.57, "Velalla mandi kooleelu, raallu, sunnam.", {"raallu,": 51.30, "sunnam.": 51.98}),
    (53.49, 55.54, "Chala mandi officers \"idi dabbu waste\" annaru.", {"dabbu": 54.34, "waste\"": 54.74}),
    (56.11, 56.90, "Kani Cotton aagaledu.", {"Cotton": 56.30, "aagaledu.": 56.50}),
    (57.83, 59.36, "1852 ki anicut ready.", {"anicut": 58.35, "ready.": 58.95}),
    (60.25, 62.90, "Godavari neeru canals lo, polalloki parugettindi.", {"canals": 61.20, "polalloki": 61.85}),
    (63.71, 66.25, "Endipoyina bhoomi antha pachani vari polaluga maarindi.", {"pachani": 64.68, "vari": 65.10}),
    (66.90, 69.68, "Ippudu daadapu 10 lakh ekaralu ee neetitho pandutunnayi.", {"10": 67.80, "ekaralu": 68.18, "pandutunnayi.": 69.12}),
    (70.61, 73.73, "Anduke Godavari delta ni \"Rice Bowl of Andhra Pradesh\" antaru.", {"delta": 71.45, "\"Rice": 72.12, "Andhra": 72.72}),
    (74.76, 78.93, "Dowleswaram Cotton Museum lo, aayana vaadina tools, anicut model ippatiki chudochu.", {"tools,": 76.42, "anicut": 76.85, "model": 77.42, "chudochu.": 78.36}),
    (79.87, 82.19, "Raithulu aayanni ippatiki \"Cotton Dora\" ani pilustharu.", {"\"Cotton": 81.02, "Dora\"": 81.28, "pilustharu.": 81.70}),
    (83.06, 85.09, "Next time meeru annam tinetappudu gurthupettukondi...", {"annam": 83.76, "gurthupettukondi...": 84.46}),
    (85.88, 87.83, "aa annam lo konchem Cotton kastam kuda undi.", {"Cotton": 86.45, "kastam": 86.78, "undi.": 87.42}),
]

KEYS = {
    "cotton", "arthur", "sir", "godavari", "dowleswaram", "anicut",
    "1833", "1847", "1852", "kallanai", "karikala", "chola", "isuka",
    "10", "lakh", "ekaralu", "rice", "bowl", "andhra", "pradesh",
    "dokkala", "karuvu", "dora", "british", "britisher", "survey",
    "waste", "2,000", "museum", "canals", "pachani", "kastam", "samudram", "annam"
}

def syl(w):
    c = re.sub(r"[^A-Za-z0-9]", "", w).lower()
    if c.isdigit(): return 3 if len(c) >= 4 else 2
    return max(1, len(re.findall(r"[aeiouy]+", c)))

def time_words(t0, t1, text, anchors):
    words = text.split()
    wts = [syl(w) for w in words]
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
                if i == ia:
                    starts.append(ta)
                else:
                    u = (pos[i] - pos[ia]) / max(1e-6, pos[ib] - pos[ia])
                    starts.append(ta + (tb - ta) * u)
                break
    ends = [starts[i + 1] if i + 1 < len(words) else t1 for i in range(len(words))]
    return list(zip(words, starts, ends))

def group_chunks(timed, phrase_end):
    out = []; cur = []
    for k, item in enumerate(timed):
        w, st, en = item
        cur.append(item)
        txt = " ".join(x[0] for x in cur)
        punct = re.search(r"[,.?!]$|\.\.\.$|\"$", w) is not None and len(cur) >= 2
        nxt = timed[k + 1][0] if k + 1 < len(timed) else None
        if punct or len(cur) == 4 or len(txt) >= 18 or (nxt and len(txt) + 1 + len(nxt) > 22):
            out.append(cur); cur = []
    if cur:
        if out and len(cur) == 1 and len(" ".join(x[0] for x in out[-1])) + len(cur[0][0]) <= 23:
            out[-1].extend(cur)
        else:
            out.append(cur)
    res = []
    for i, c in enumerate(out):
        st = c[0][1]
        en = out[i + 1][0][1] if i + 1 < len(out) else min(87.92, phrase_end + 0.22)
        words_out = []
        for w, wst, wen in c:
            clean_key = re.sub(r"[^a-z0-9,]", "", w.lower())
            disp = w.replace("...", "")
            words_out.append({
                "text": disp,
                "start": round(wst, 3),
                "end": round(wen, 3),
                "key": clean_key in KEYS
            })
        res.append({"start": round(st, 3), "end": round(en, 3), "words": words_out})
    return res

def srt_time(t):
    ms = int(round((t % 1) * 1000))
    s = int(t) % 60
    m = (int(t) // 60) % 60
    h = int(t) // 3600
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

def ass_time(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"

def main(out_dir):
    chunks = []
    for (t0, t1, text, anchors) in PHRASES:
        timed = time_words(t0, t1, text, anchors)
        chunks.extend(group_chunks(timed, t1))
    for i in range(len(chunks) - 1):
        if chunks[i]["end"] > chunks[i + 1]["start"]:
            chunks[i]["end"] = round(chunks[i + 1]["start"] - 0.01, 3)

    json_path = os.path.join(out_dir, "captions.json")
    srt_path  = os.path.join(out_dir, "captions.srt")
    ass_path  = os.path.join(out_dir, "captions.ass")

    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(chunks, f, indent=2, ensure_ascii=False)

    with open(srt_path, "w", encoding="utf-8") as f:
        for idx, ch in enumerate(chunks, 1):
            line = " ".join(w["text"] for w in ch["words"])
            f.write(f"{idx}\n{srt_time(ch['start'])} --> {srt_time(ch['end'])}\n{line}\n\n")

    hdr = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Segoe UI Black,64,&H00F4F8FA,&H00F4F8FA,&H0012100E,&HB40C0A08,-1,0,0,0,100,100,1,0,1,6,3,2,72,72,310,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    with open(ass_path, "w", encoding="utf-8") as f:
        f.write(hdr)
        for ch in chunks:
            parts = []
            for w in ch["words"]:
                col = "{\\c&H4CD2FF&}" if w["key"] else "{\\c&HF4F8FA&}"
                parts.append(col + w["text"])
            f.write(f"Dialogue: 0,{ass_time(ch['start'])},{ass_time(ch['end'])},Cap,,0,0,0,,{' '.join(parts)}\n")

    print(f"Generated {len(chunks)} caption chunks -> {json_path}, {srt_path}, {ass_path}")

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ".")
