import sys, json
from faster_whisper import WhisperModel
m = WhisperModel(sys.argv[2] if len(sys.argv)>2 else "small", device="cpu", compute_type="int8")
import subprocess, numpy as np
aud=np.frombuffer(subprocess.run(["ffmpeg","-loglevel","error","-i",sys.argv[1],"-ac","1","-ar","16000","-f","f32le","-"],capture_output=True).stdout,dtype=np.float32)
segs, info = m.transcribe(aud, language="en", word_timestamps=True, vad_filter=False, beam_size=5)
out=[]
for s in segs:
    for w in s.words: out.append([round(w.start,2), round(w.end,2), w.word.strip()])
json.dump(out, open(sys.argv[3] if len(sys.argv)>3 else "words.json","w"), ensure_ascii=False)
print(len(out)); print(" ".join(f"{a}:{t}" for a,b,t in out))
