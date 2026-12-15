# usage: python transcribe.py voice.wav words.json <lang: en|te|...> [prompt.txt]   (ffmpeg must be on PATH)
import sys, json
from faster_whisper import WhisperModel
wav, out, lang = sys.argv[1], sys.argv[2], sys.argv[3]
m = WhisperModel("medium", device="cpu", compute_type="int8")
prompt = open(sys.argv[4], encoding='utf8').read() if len(sys.argv) > 4 else None
import subprocess, numpy as np
pcm = np.frombuffer(subprocess.check_output(["ffmpeg","-v","error","-i",wav,"-f","s16le","-ac","1","-ar","16000","-"]), np.int16).astype(np.float32)/32768
segs, info = m.transcribe(pcm, language=lang, word_timestamps=True, initial_prompt=prompt, vad_filter=False)
W, SG = [], []
for s in segs:
    SG.append([round(s.start, 2), round(s.end, 2)])
    print(f"[{s.start:6.2f}-{s.end:6.2f}] {s.text}")
    for w in s.words: W.append({"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)})
json.dump(W, open(out, 'w', encoding='utf8'), ensure_ascii=False)
json.dump(SG, open(out.rsplit('.', 1)[0] + '.segs.json', 'w'))   # segment times for seg_align.py
print(len(W), 'words')
