"""876 SR-011: raw text (punctuation) per decode on long takes. Synthesized audio only."""
import sys
probe, kind, model_dir = sys.argv[1], sys.argv[2], sys.argv[3]
exec(open(probe + "/chunknt.py").read().split('print("backend')[0])
for name, samples, _ in long_clips:
    if not name.startswith("s11") or "gap 12" in name or "lead" in name: continue
    audio = np.frombuffer(samples.tobytes(), dtype="<i2").astype(np.float32) / 32768.0
    for d, nt in (("chunk", False), ("chunk_nt", True)):
        t = decode(audio, nt)[0]
        print(f"{kind}\t{name}\t{d}\tpunct={sum(ch in '.,?!。，？！' for ch in t)}\t{t[:160]}", flush=True)
