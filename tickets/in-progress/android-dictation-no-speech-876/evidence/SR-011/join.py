"""876 SR-010 residual: spacing at chunk boundaries with the design's join (raw segment texts concatenated). Synthesized audio only."""
import sys
probe, kind, model_dir = sys.argv[1], sys.argv[2], sys.argv[3]
exec(open(probe + "/long2.py").read().split("decodes = {")[0].replace("MAXS = float(sys.argv[4]) if len(sys.argv) > 4 else 26.0", "MAXS = 26.0").replace('ONLY = sys.argv[5].split(",") if len(sys.argv) > 5 else None', ""))
ZHS = ["明天下午我们在三楼会议室开会", "请把上个月的销售报告发给我", "这个周末我打算去公园跑步", "晚饭想吃面条还是米饭", "下周一记得给客户打电话", "图书馆八点开门晚上十点关门"]
c65 = [at(load(f"c{i}.wav"), 65, 0.0, rng) for i in range(1, 7)]
takes = [("en varied 12", seq(b65, 1.5, 12)), ("zh varied 12", seq(c65, 1.5, 12)), ("en+zh 12", seq([b65[0], c65[0], b65[1], c65[1], b65[2], c65[2]], 1.5, 12))]
if kind == "mlx":
    def segs(a):
        r = transcribe(a, path_or_hf_repo=model_dir, condition_on_previous_text=False)
        return [(s["text"], s["compression_ratio"]) for s in r["segments"]], r.get("language")
else:
    def segs(a):
        ss, info = m.transcribe(a, language=None, beam_size=1, condition_on_previous_text=False)
        return [(s.text, s.compression_ratio) for s in ss], info.language
for name, samples in takes:
    audio = np.frombuffer(samples.tobytes(), dtype="<i2").astype(np.float32) / 32768.0
    ts = get_speech_timestamps(audio, VadOptions(max_speech_duration_s=MAXS))
    chunks = []
    for t in ts:
        if chunks and t["end"] - chunks[-1][0] <= MAXS * 16000: chunks[-1][1] = t["end"]
        else: chunks.append([t["start"], t["end"]])
    allsegs, langs, firsts = [], [], []
    for s, e in chunks:
        sg, lang = segs(np.concatenate([z, audio[s:e], z])); langs.append(lang)
        kept = [x for x in sg if x[1] <= 2.4]
        if kept: firsts.append(repr(kept[0][0][:12]))
        allsegs += sg
    text = "".join(t for t, c in allsegs if c <= 2.4).strip()
    print(f"{kind}\t{name}\tchunks={len(chunks)}\tlangs={langs}\tchunk_first_texts={firsts}", flush=True)
    print(f"{kind}\t{name}\tTEXT\t{text}", flush=True)
