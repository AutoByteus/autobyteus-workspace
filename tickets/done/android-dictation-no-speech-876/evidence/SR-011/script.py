"""876 SR-011: traditional characters in Chinese output, per decode; mixed English/Chinese takes incl. runtime 0.4.0. Synthesized audio only."""
import sys
probe, kind, model_dir = sys.argv[1], sys.argv[2], sys.argv[3]
src = open(probe + "/chunknt.py").read()
exec(src.split('print("backend')[0])
TRADONLY = set("對請終發給員檢飾週園飯麵還記戶電話圖書館點關門會議這個們說嗎個時間樓銷報")
def trad(t): return sum(c in TRADONLY for c in t)
zh_short = [c for c in short_clips if c[2] and any("\u4e00" <= ch <= "\u9fff" for ch in c[2])]
zh_long = [c for c in long_clips if " zh " in c[0]]
for name, samples, _ in zh_short + zh_long:
    audio = np.frombuffer(samples.tobytes(), dtype="<i2").astype(np.float32) / 32768.0
    r = {d: decode(audio, nt)[0] for d, nt in (("chunk", False), ("chunk_nt", True))}
    print(f"{kind}\ttrad\t{name}\tchunk={trad(r['chunk'])}\tchunk_nt={trad(r['chunk_nt'])}", flush=True)
rng = random.Random(21)
fl = lambda sec: array.array("h", (int(rng.gauss(0, 3)) for _ in range(int(16000 * sec))))
b = [at(load(f"b{i}.wav"), 65, 0.0, rng) for i in range(1, 7)]; c = [at(load(f"c{i}.wav"), 65, 0.0, rng) for i in range(1, 7)]
mixed = fl(0.5)
for k in range(6): mixed += b[k] + fl(1.5) + c[k] + fl(1.5)
audio = np.frombuffer(mixed.tobytes(), dtype="<i2").astype(np.float32) / 32768.0
for d, nt in (("chunk", False), ("chunk_nt", True)):
    print(f"{kind}\tmixed\t{d}\t{decode(audio, nt)[0]}", flush=True)
if kind == "mlx": old = transcribe(audio, path_or_hf_repo=model_dir)["text"]
else: old = " ".join(s.text.strip() for s in m.transcribe(audio, language=None, beam_size=1, condition_on_previous_text=False, vad_filter=True)[0])
print(f"{kind}\tmixed\tv040\t{old}", flush=True)
