"""876 SR-011: chunked decoding with and without timestamps, on every clip. Synthesized audio only.

Usage: <venv>/bin/python -I chunknt.py <probe-dir> <mlx|fw> <model-dir>
Decodes (both: too short -> empty; Silero chunks of at most 26 s; 1 s zeros each side; drop cr > 2.4; join in order):
  chunk     SR-010: timestamps on (the libraries' default)
  chunk_nt  without_timestamps=True: one decode per chunk, no re-decode after the last timestamp
A clip is ok only when the normalized text equals the expected text in order (noise: empty).
"""
import sys, time
probe, kind, model_dir = sys.argv[1], sys.argv[2], sys.argv[3]
exec(open(probe + "/sweep2.py").read().split("if kind ==")[0])   # clips (short answers, sentences, noise, two long)
short_clips = clips
_n = norm
norm = lambda t: _n(t.replace("15", "fifteen").replace("7", "seven").replace("4", "four").replace("8", "八").replace("10", "十"))
SENT = ["The weather report says it will rain tomorrow afternoon.", "Please book a table for four people at seven o'clock.",
        "Our team finished the quarterly report ahead of schedule.", "Remember to water the plants before you leave on Friday.",
        "The train to the airport leaves every fifteen minutes.", "Could you send me the slides from yesterday's meeting?"]
ZHS = ["明天下午我们在三楼会议室开会", "请把上个月的销售报告发给我", "这个周末我打算去公园跑步", "晚饭想吃面条还是米饭", "下周一记得给客户打电话", "图书馆八点开门晚上十点关门"]
MAXS = 26.0
long_clips = []
for seed in (11, 12, 13):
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
    def model(a, nt):
        r = transcribe(a, path_or_hf_repo=model_dir, condition_on_previous_text=False, without_timestamps=nt)
        return [(s["text"], s["compression_ratio"]) for s in r["segments"]]
else:
    from faster_whisper import WhisperModel
    m = WhisperModel(model_dir, device="cpu", compute_type="int8")
    def model(a, nt):
        segs, _ = m.transcribe(a, language=None, beam_size=1, condition_on_previous_text=False, without_timestamps=nt)
        return [(s.text, s.compression_ratio) for s in segs]
z = np.zeros(16000, dtype=np.float32)

def decode(audio, nt):
    if len(audio) < 0.15 * 16000: return "", 0
    ts = get_speech_timestamps(audio, VadOptions(max_speech_duration_s=MAXS))
    chunks = []
    for t in ts:
        if chunks and t["end"] - chunks[-1][0] <= MAXS * 16000: chunks[-1][1] = t["end"]
        else: chunks.append([t["start"], t["end"]])
    segs = [s for a, b in chunks for s in model(np.concatenate([z, audio[a:b], z]), nt)]
    return "".join(t for t, c in segs if c <= 2.4).strip(), len(chunks)

print("backend\tclip\tdecode\tchunks\tresult\tdiff\tsecs", flush=True)
for name, samples, expect in short_clips + long_clips:
    audio = np.frombuffer(samples.tobytes(), dtype="<i2").astype(np.float32) / 32768.0
    for d, nt in (("chunk", False), ("chunk_nt", True)):
        t0 = time.time(); text, n = decode(audio, nt); dt = time.time() - t0
        g = norm(text)
        if expect is None: ok = g == ""; w = ""
        elif expect == "REPEAT": ok = None; w = ""
        else: w = norm(expect); ok = g == w
        import difflib
        ops = [f"{op}:{g[j1:j2] or w[i1:i2]}"[:40] for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, w, g, autojunk=False).get_opcodes() if op != "equal"]
        res = "n/a" if ok is None else ("ok" if ok else "FAIL")
        print(f"{kind}\t{name}\t{d}\t{n}\t{res}\t{' | '.join(ops)[:200]}\t{dt:.1f}", flush=True)
