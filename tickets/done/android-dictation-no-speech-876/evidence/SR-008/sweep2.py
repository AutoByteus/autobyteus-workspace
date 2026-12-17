"""876 SR-008 sweep: padding, server-side padding, long takes, both backends. Synthesized audio only.

Usage: <venv>/bin/python -I sweep2.py <probe-dir> <mlx|fw> <model-dir> > out.tsv
One TSV row per (clip, server pad, option): segment signals (no_speech_prob, compression_ratio, avg_logprob)
and the text, which is the model's reading of synthesized clips only.
"""
import array, math, random, sys, time, unicodedata, wave
import numpy as np

probe, kind, model_dir = sys.argv[1], sys.argv[2], sys.argv[3]

def load(n):
    w = wave.open(f"{probe}/audio/{n}")
    return array.array("h", w.readframes(w.getnframes()))

def rms(f):
    return math.sqrt(sum(x * x for x in f) / len(f)) if len(f) else 0

def at(a, spl, pause, rng):
    """The API-03 recipe: speaking RMS at the CDD level for spl, a sigma-3 floor, `pause` s of floor each side."""
    e = [rms(a[i:i + 320]) for i in range(0, len(a) - 319, 320)]
    m = max(e); act = [v for v in e if v > 0.1 * m]
    base = math.sqrt(sum(v * v for v in act) / len(act))
    k = (2500 / 10 ** ((90 - spl) / 20)) / base
    n = int(16000 * pause)
    pad = lambda: array.array("h", (int(rng.gauss(0, 3)) for _ in range(n)))
    return pad() + array.array("h", (max(-32768, min(32767, int(x * k) + int(rng.gauss(0, 3)))) for x in a)) + pad()

def white(s, sec, rng): return array.array("h", (max(-32768, min(32767, int(rng.gauss(0, s)))) for _ in range(int(16000 * sec))))
def brown(s, sec, rng):
    v = 0; out = array.array("h")
    for _ in range(int(16000 * sec)):
        v = 0.98 * v + rng.gauss(0, s * 0.2); out.append(max(-32768, min(32767, int(v))))
    return out
def hum(s, sec, rng): return array.array("h", (int(s * math.sin(2 * math.pi * 50 * i / 16000) + rng.gauss(0, 3)) for i in range(int(16000 * sec))))
def bumps(sec, rng):
    a = white(5, sec, rng)
    for c in range(1, int(sec)):
        for i in range(c * 16000, c * 16000 + 2400): a[i] = max(-32768, min(32767, int(rng.gauss(0, 600))))
    return a

EXPECT = {
    "yes.wav": "yes", "no.wav": "no", "zhhao.wav": "好", "zhshi.wav": "是的", "zhdui.wav": "对可以",
    "speech.wav": "please send the final text to the operator and check the demo this evening",
    "zh.wav": "请把最终文本发给操作员今天晚上检查演示",
}
TRAD = str.maketrans({"對": "对", "請": "请", "終": "终", "發": "发", "給": "给", "員": "员", "晚": "晚", "檢": "检", "査": "查", "掩": "演", "飾": "示", "饰": "示", "演": "演", "嗎": "吗", "這": "这", "個": "个", "們": "们", "說": "说"})

def norm(t):
    t = unicodedata.normalize("NFKC", t).lower().translate(TRAD)
    return "".join(c for c in t if c.isalnum())

rng = random.Random(9)
clips = []  # (name, samples, expected or None)
for n in ("yes.wav", "no.wav", "zhhao.wav", "zhshi.wav", "zhdui.wav", "speech.wav", "zh.wav"):
    src = load(n)
    for spl in (60, 65, 70):
        for pause in (0.0, 0.3, 0.5, 2.0):
            clips.append((f"speech {n} {spl}dB p{pause}s", at(src, spl, pause, rng), EXPECT[n]))
for s in (5, 20, 60, 150):
    for sec in (2, 7, 12): clips.append((f"noise white s{s} {sec}s", white(s, sec, rng), None))
for s in (20, 100): clips.append((f"noise brown s{s} 7s", brown(s, 7, rng), None))
clips += [("noise hum50 7s", hum(300, 7, rng), None), ("noise bumps 7s", bumps(7, rng), None),
          ("noise zeros 5s", array.array("h", [0]) * 80000, None)]
r5 = random.Random(5)
bump = array.array("h", (int(r5.gauss(0, 10)) for _ in range(80000)))
for i in range(40000, 44800): bump[i] = int(r5.gauss(0, 400))
breath = array.array("h", (int(r5.gauss(0, 10) * (1 + 6 * math.sin(math.pi * ((i % 32000) / 32000)) ** 8)) for i in range(80000)))
clips += [("noise bump300ms 5s", bump, None), ("noise breath 5s", breath, None)]
# Long takes: 30 s of floor, then the English sentence; and about 45 s of the sentence repeated with 1 s gaps.
sent = at(load("speech.wav"), 65, 0.0, rng)
floor = lambda sec: array.array("h", (int(rng.gauss(0, 3)) for _ in range(int(16000 * sec))))
clips.append(("long end 65dB", floor(30) + sent + floor(1), EXPECT["speech.wav"]))
body = array.array("h")
while len(body) < 16000 * 43: body += sent + floor(1)
clips.append(("long body 65dB", body, "REPEAT"))

if kind == "mlx":
    from mlx_whisper import transcribe
    def run(audio, cond):
        r = transcribe(audio, path_or_hf_repo=model_dir, condition_on_previous_text=cond)
        return [(s["text"], s["no_speech_prob"], s["compression_ratio"], s["avg_logprob"]) for s in r["segments"]]
    options = (("cond", True), ("nocond", False))
else:
    from faster_whisper import WhisperModel
    m = WhisperModel(model_dir, device="cpu", compute_type="int8")
    def run(audio, cond):
        segs, _ = m.transcribe(audio, language=None, beam_size=1, condition_on_previous_text=cond)
        return [(s.text, s.no_speech_prob, s.compression_ratio, s.avg_logprob) for s in segs]
    options = (("nocond", False),)

print("backend\tclip\tserverpad\toption\traw\tsegments\tsecs")
for name, samples, expect in clips:
    for spad in (0.0, 0.5, 1.0):
        if name.startswith("long") and spad == 1.0: continue
        z = np.zeros(int(16000 * spad), dtype=np.float32)
        audio = np.concatenate([z, np.frombuffer(samples.tobytes(), dtype="<i2").astype(np.float32) / 32768.0, z])
        for oname, cond in options:
            if oname == "cond" and not name.startswith("long") and spad != 0.0: continue
            t = time.time(); segs = run(audio, cond); dt = time.time() - t
            text = norm("".join(s[0] for s in segs))
            if expect is None: raw = "empty" if not text else "text"
            elif expect == "REPEAT": raw = "match" if text.count(norm(EXPECT["speech.wav"])) >= 3 else "short"
            else: raw = "match" if text == norm(expect) else ("empty" if not text else "wrong")
            sig = ";".join(f"{p:.3f},{c:.2f},{l:.2f}{'' if expect is not None or not s.strip() else ':' + norm(s)[:12]}" for s, p, c, l in segs)
            print(f"{kind}\t{name}\t{spad}\t{oname}\t{raw}\t{sig}\t{dt:.2f}", flush=True)
