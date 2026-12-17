"""876 SR-011: where to cut chunks, and trimming a re-decoded window's repeated head. Synthesized audio only.

Usage: <venv>/bin/python -I chunk2.py <probe-dir> <mlx|fw> <model-dir> [short]
All variants: too short -> empty; Silero (threshold 0.5, pad 400 ms); chunks of at most 26 s; 1 s zeros each side;
timestamps on; condition_on_previous_text=False; drop cr > 2.4; segments joined in order.
  A   SR-010: min silence 2000 ms, max_speech_duration_s 26 (forced cut at the last >=98 ms pause), greedy grouping
  B   min silence 500 ms (segments end at phrase pauses), greedy grouping of whole segments up to 26 s
      (a segment longer than 26 s is still cut by max_speech_duration_s), no trim
  AT  A + the trim below
  BT  B + trim: a segment that starts a new decoding window (its seek differs from the previous segment's) loses the
      longest head (>= 6 normalized characters) that repeats the tail of the chunk's text so far
A clip is ok only when the normalized text equals the expected text in order (noise: empty).
"""
import sys, time, difflib, unicodedata
probe, kind, model_dir = sys.argv[1], sys.argv[2], sys.argv[3]
SHORT = len(sys.argv) > 4 and sys.argv[4] == "short"
exec(open(probe + "/sweep2.py").read().split("if kind ==")[0])
short_clips = clips
_n = norm
NUM = lambda t: t.replace("15", "fifteen").replace("7", "seven").replace("4", "four").replace("8", "八").replace("10", "十")
norm = lambda t: _n(NUM(t))
SENT = ["The weather report says it will rain tomorrow afternoon.", "Please book a table for four people at seven o'clock.",
        "Our team finished the quarterly report ahead of schedule.", "Remember to water the plants before you leave on Friday.",
        "The train to the airport leaves every fifteen minutes.", "Could you send me the slides from yesterday's meeting?"]
# The reference for Chinese is what the model writes for each sentence alone (会议事 for 会议室), so the check
# measures the pipeline (seams, drops, repeats), not the model's hearing.
ZHS = ["明天下午我们在三楼会议事开会", "请把上个月的销售报告发给我", "这个周末我打算去公园跑步", "晚饭想吃面条还是米饭", "下周一记得给客户打电话", "图书馆八点开门晚上十点关门"]
MAXS = 26.0
long_clips = []
for seed in (11, 12, 13, 14, 15, 16, 21):
    rng = random.Random(seed)
    fl = lambda sec: array.array("h", (int(rng.gauss(0, 3)) for _ in range(int(16000 * sec))))
    b65 = [at(load(f"b{i}.wav"), 65, 0.0, rng) for i in range(1, 7)]
    b60 = [at(load(f"b{i}.wav"), 60, 0.0, rng) for i in range(1, 7)]
    c65 = [at(load(f"c{i}.wav"), 65, 0.0, rng) for i in range(1, 7)]
    def seq(parts, gap, n):
        out = fl(0.5)
        for k in range(n): out += parts[k % len(parts)] + fl(gap)
        return out
    long_clips += [
        (f"s{seed} en varied 12 gap1.5", seq(b65, 1.5, 12), "".join(SENT * 2)),
        (f"s{seed} en varied 12 gap0.3", seq(b65, 0.3, 12), "".join(SENT * 2)),
        (f"s{seed} en varied 24 gap1.0", seq(b65, 1.0, 24), "".join(SENT * 4)),
        (f"s{seed} en varied 6 60dB", seq(b60, 1.5, 6), "".join(SENT)),
        (f"s{seed} zh varied 12 gap1.5", seq(c65, 1.5, 12), "".join(ZHS * 2)),
        (f"s{seed} zh varied 12 gap0.3", seq(c65, 0.3, 12), "".join(ZHS * 2)),
        (f"s{seed} gap 12 s mid", fl(0.5) + b65[0] + fl(12) + b65[1] + fl(0.5), "".join(SENT[:2])),
        (f"s{seed} lead 30 s", fl(30) + b65[2] + fl(1), SENT[2]),
    ]
sys.path.insert(0, probe + "/vadsrc")
from silero import VadOptions, get_speech_timestamps
if kind == "mlx":
    from mlx_whisper import transcribe
    def model(a):
        r = transcribe(a, path_or_hf_repo=model_dir, condition_on_previous_text=False)
        return [(s["text"], s["compression_ratio"], s["seek"]) for s in r["segments"]]
else:
    from faster_whisper import WhisperModel
    m = WhisperModel(model_dir, device="cpu", compute_type="int8")
    def model(a):
        segs, _ = m.transcribe(a, language=None, beam_size=1, condition_on_previous_text=False)
        return [(s.text, s.compression_ratio, s.seek) for s in segs]
z = np.zeros(16000, dtype=np.float32)

def keyed(raw):
    """Normalized characters of raw text, each with the raw index just after it."""
    out, ends = [], []
    for i, ch in enumerate(raw):
        for c in unicodedata.normalize("NFKC", ch).lower():
            if c.isalnum(): out.append(c); ends.append(i + 1)
    return "".join(out), ends

MIN_OVERLAP = 6
trims = []
def trim_head(kept, text):
    k, _ = keyed(kept); h, ends = keyed(text)
    for L in range(min(len(k), len(h)), MIN_OVERLAP - 1, -1):
        if h[:L] == k[-L:]:
            rest = text[ends[L - 1]:]
            trims.append((h[:L], rest.strip()[:30]))
            rest = rest.lstrip(" .,?!。，？！、")
            return (" " + rest if text.startswith(" ") and rest else rest)
    return text

def chunks_of(audio, min_sil):
    ts = get_speech_timestamps(audio, VadOptions(min_silence_duration_ms=min_sil, max_speech_duration_s=MAXS))
    chunks = []
    for t in ts:
        if chunks and t["end"] - chunks[-1][0] <= MAXS * 16000: chunks[-1][1] = t["end"]
        else: chunks.append([t["start"], t["end"]])
    return chunks

def decode(audio, min_sil, trim):
    if len(audio) < 0.15 * 16000: return "", 0
    chunks = chunks_of(audio, min_sil)
    out = ""
    for a, b in chunks:
        kept, seek = "", None
        for text, cr, sk in model(np.concatenate([z, audio[a:b], z])):
            if cr > 2.4: seek = sk; continue
            if trim and seek is not None and sk != seek and kept: text = trim_head(kept, text)
            kept += text; seek = sk
        out += kept
    return out.strip(), len(chunks)

variants = (("A", 2000, False), ("B", 500, False), ("BT", 500, True), ("AT", 2000, True))
import os
if os.environ.get("ONLY"): variants = tuple(v for v in variants if v[0] in os.environ["ONLY"].split(","))
print("backend\tclip\tvariant\tchunks\tresult\tdiff\ttrims\tsecs", flush=True)
for name, samples, expect in (short_clips if SHORT else long_clips):
    audio = np.frombuffer(samples.tobytes(), dtype="<i2").astype(np.float32) / 32768.0
    for v, ms, trim in variants:
        trims.clear(); t0 = time.time(); text, n = decode(audio, ms, trim); dt = time.time() - t0
        g = norm(text)
        if expect is None: ok, w = g == "", ""
        elif expect == "REPEAT": ok, w = None, ""
        else: w = norm(expect); ok = g == w
        ops = [f"{op}:{g[j1:j2] or w[i1:i2]}"[:40] for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, w, g, autojunk=False).get_opcodes() if op != "equal"]
        res = "n/a" if ok is None else ("ok" if ok else "FAIL")
        print(f"{kind}\t{name}\t{v}\t{n}\t{res}\t{' | '.join(ops)[:160]}\t{trims}\t{dt:.1f}", flush=True)
