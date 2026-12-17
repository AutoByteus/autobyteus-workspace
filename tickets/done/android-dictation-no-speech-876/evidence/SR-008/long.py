"""876 SR-008: long takes through the candidate pipeline. Synthesized audio only."""
import sys, time
probe, kind, model_dir = sys.argv[1], sys.argv[2], sys.argv[3]
src = open(probe + "/pipeline.py").read()
gen = open(probe + "/sweep2.py").read().split("if kind ==")[0]
exec(gen)
_n = norm
norm = lambda t: _n(t.replace("15", "fifteen").replace("7", "seven").replace("4", "four"))
SENT = ["The weather report says it will rain tomorrow afternoon.", "Please book a table for four people at seven o'clock.",
        "Our team finished the quarterly report ahead of schedule.", "Remember to water the plants before you leave on Friday.",
        "The train to the airport leaves every fifteen minutes.", "Could you send me the slides from yesterday's meeting?"]
rng = random.Random(11)
b = [at(load(f"b{i}.wav"), 65, 0.0, rng) for i in range(1, 7)]
fl = lambda sec: array.array("h", (int(rng.gauss(0, 3)) for _ in range(int(16000 * sec))))
body = array.array("h")
for k in range(12): body += b[k % 6] + fl(1.5)
cases = [("body 12 sentences", fl(0.5) + body, [SENT[k % 6] for k in range(12)]),
         ("gap 12s mid", fl(0.5) + b[0] + fl(12) + b[1] + fl(0.5), SENT[:2]),
         ("lead 30s", fl(30) + b[2] + fl(1), SENT[2:3]),
         ("body 60dB", fl(0.5) + array.array("h").join([]) if False else fl(0.5) + sum((at(load(f"b{i}.wav"), 60, 0.0, rng) + fl(1.5) for i in range(1, 7)), array.array("h")), SENT)]
sys.path.insert(0, probe + "/vadsrc")
from silero import VadOptions, get_speech_timestamps
if kind == "mlx":
    from mlx_whisper import transcribe
    run = lambda a: [(s["text"], s["compression_ratio"]) for s in transcribe(a, path_or_hf_repo=model_dir, condition_on_previous_text=False)["segments"]]
else:
    from faster_whisper import WhisperModel
    m = WhisperModel(model_dir, device="cpu", compute_type="int8")
    run = lambda a: [(s.text, s.compression_ratio) for s in m.transcribe(a, language=None, beam_size=1, condition_on_previous_text=False)[0]]
for name, samples, want in cases:
    audio = np.frombuffer(samples.tobytes(), dtype="<i2").astype(np.float32) / 32768.0
    ts = get_speech_timestamps(audio, VadOptions())
    span = audio[ts[0]["start"]:ts[-1]["end"]]; z = np.zeros(16000, dtype=np.float32)
    t = time.time(); segs = run(np.concatenate([z, span, z])); dt = time.time() - t
    text = norm("".join(s for s, c in segs if c <= 2.4))
    found = sum(text.count(norm(w)) >= 1 for w in set(want)); dropped = sum(c > 2.4 for s, c in segs)
    exact = all(text.count(norm(w)) >= want.count(w) for w in set(want))
    print("   missing:", [w for w in set(want) if norm(w) not in text])
    print(f"{kind}\t{name}\t{len(audio)/16000:.1f}s\tsentences {found}/{len(set(want))}\tall-occurrences {exact}\tdropped {dropped}\t{dt:.1f}s", flush=True)
