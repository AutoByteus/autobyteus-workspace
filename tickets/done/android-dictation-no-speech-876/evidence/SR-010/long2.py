"""876 SR-010: long takes, full ordered text, four decodes on one backend. Synthesized audio only.

Usage: <venv>/bin/python -I long2.py <probe-dir> <mlx|fw> <model-dir>
Decodes:
  v040    runtime 0.4.0 as released (MLX defaults; faster-whisper vad_filter=True, beam 1, no conditioning)
  sr008   the SR-008 chain: Silero span, 1 s zeros each side, condition_on_previous_text=False, drop cr > 2.4
  sr008w  sr008 with word_timestamps=True (seek follows the last word)
  chunk   Silero speech segments (max_speech_duration_s=MAXS) grouped into chunks of at most MAXS s,
          each decoded alone with 1 s zeros each side (so no chunk crosses the 30 s window), joined in order
A result is correct only when the normalized text equals the normalized expected text, in order.
"""
import difflib, sys, time
probe, kind, model_dir = sys.argv[1], sys.argv[2], sys.argv[3]
exec(open(probe + "/sweep2.py").read().split("if kind ==")[0].split("rng = random.Random(9)")[0])
_n = norm
norm = lambda t: _n(t.replace("15", "fifteen").replace("7", "seven").replace("4", "four"))
SENT = ["The weather report says it will rain tomorrow afternoon.", "Please book a table for four people at seven o'clock.",
        "Our team finished the quarterly report ahead of schedule.", "Remember to water the plants before you leave on Friday.",
        "The train to the airport leaves every fifteen minutes.", "Could you send me the slides from yesterday's meeting?"]
SPEECH = "Please send the final text to the operator and check the demo this evening."
ZH = "请把最终文本发给操作员今天晚上检查演示"
MAXS = float(sys.argv[4]) if len(sys.argv) > 4 else 26.0
ONLY = sys.argv[5].split(",") if len(sys.argv) > 5 else None
rng = random.Random(11)
fl = lambda sec: array.array("h", (int(rng.gauss(0, 3)) for _ in range(int(16000 * sec))))
b65 = [at(load(f"b{i}.wav"), 65, 0.0, rng) for i in range(1, 7)]
b60 = [at(load(f"b{i}.wav"), 60, 0.0, rng) for i in range(1, 7)]
sp = at(load("speech.wav"), 65, 0.0, rng)
zh = at(load("zh.wav"), 65, 0.0, rng)

def seq(parts, gap, n):
    out = fl(0.5)
    for k in range(n): out += parts[k % len(parts)] + fl(gap)
    return out

body = array.array("h"); reps = 0
while len(body) < 16000 * 43: body += sp + fl(1); reps += 1
zbody = array.array("h"); zreps = 0
while len(zbody) < 16000 * 40: zbody += zh + fl(1); zreps += 1
cases = [
    ("varied 12 gap1.5 (API-03 take)", seq(b65, 1.5, 12), [SENT[k % 6] for k in range(12)]),
    ("varied 12 gap0.3", seq(b65, 0.3, 12), [SENT[k % 6] for k in range(12)]),
    ("varied 24 gap1.0 (~100 s)", seq(b65, 1.0, 24), [SENT[k % 6] for k in range(24)]),
    ("varied 6 at 60dB", seq(b60, 1.5, 6), SENT),
    ("one sentence x%d, 45 s" % reps, body, [SPEECH] * reps),
    ("zh x%d, 40 s" % zreps, zbody, [ZH] * zreps),
    ("gap 12 s mid", fl(0.5) + b65[0] + fl(12) + b65[1] + fl(0.5), SENT[:2]),
    ("lead 30 s", fl(30) + b65[2] + fl(1), SENT[2:3]),
    ("short sentence", fl(0.3) + b65[3] + fl(0.3), SENT[3:4]),
]
sys.path.insert(0, probe + "/vadsrc")
from silero import VadOptions, get_speech_timestamps
if kind == "mlx":
    from mlx_whisper import transcribe
    def model(a, cotp=False, words=False, raw=False):
        if raw: return [(transcribe(a, path_or_hf_repo=model_dir)["text"], 0.0)]
        r = transcribe(a, path_or_hf_repo=model_dir, condition_on_previous_text=cotp, word_timestamps=words)
        return [(s["text"], s["compression_ratio"]) for s in r["segments"]]
else:
    from faster_whisper import WhisperModel
    m = WhisperModel(model_dir, device="cpu", compute_type="int8")
    def model(a, cotp=False, words=False, raw=False):
        segs, _ = m.transcribe(a, language=None, beam_size=1, condition_on_previous_text=cotp, word_timestamps=words, vad_filter=raw)
        return [(s.text, s.compression_ratio) for s in segs]
z = np.zeros(16000, dtype=np.float32)
keep = lambda segs: " ".join(t.strip() for t, c in segs if c <= 2.4 and t.strip())

def span_decode(audio, words):
    ts = get_speech_timestamps(audio, VadOptions())
    if not ts: return "", 0
    return keep(model(np.concatenate([z, audio[ts[0]["start"]:ts[-1]["end"]], z]), words=words)), 1

def chunk_decode(audio):
    ts = get_speech_timestamps(audio, VadOptions(max_speech_duration_s=MAXS))
    chunks = []
    for t in ts:
        if chunks and t["end"] - chunks[-1][0] <= MAXS * 16000: chunks[-1][1] = t["end"]
        else: chunks.append([t["start"], t["end"]])
    texts = [keep(model(np.concatenate([z, audio[s:e], z]))) for s, e in chunks]
    return " ".join(t for t in texts if t), len(chunks)

decodes = {
    "v040": lambda a: (" ".join(t.strip() for t, _ in model(a, raw=True) if t.strip()) if kind == "mlx" else keep([(t, 0) for t, _ in model(a, raw=True)]), 1),
    "sr008": lambda a: span_decode(a, False),
    "sr008w": lambda a: span_decode(a, True),
    "chunk": chunk_decode,
}
print("backend\tcase\tseconds\tdecode\tchunks\tresult\tgot_chars\twant_chars\tdiff\tsecs", flush=True)
for name, samples, want in cases:
    audio = np.frombuffer(samples.tobytes(), dtype="<i2").astype(np.float32) / 32768.0
    w = norm("".join(want))
    for d, f in decodes.items():
        if ONLY and d not in ONLY: continue
        t0 = time.time(); text, n = f(audio); dt = time.time() - t0
        g = norm(text)
        ops = [f"{op}:{g[j1:j2] or w[i1:i2]}"[:40] for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, w, g, autojunk=False).get_opcodes() if op != "equal"]
        print(f"{kind}\tMAXS={MAXS:g}\t{name}\t{len(audio)/16000:.1f}\t{d}\t{n}\t{'ok' if g == w else 'FAIL'}\t{len(g)}\t{len(w)}\t{' | '.join(ops)[:300]}\t{dt:.1f}", flush=True)
