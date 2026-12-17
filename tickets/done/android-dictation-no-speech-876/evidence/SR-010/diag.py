"""876 SR-010 diagnosis: per-chunk time and segment temperature for the slow faster-whisper chunk case. Synthesized audio only."""
import sys, time
probe, kind, model_dir = sys.argv[1], sys.argv[2], sys.argv[3]
src = open(probe + "/long2.py").read().split("decodes = {")[0]
exec(src)
audio = np.frombuffer(cases[2][1].tobytes(), dtype="<i2").astype(np.float32) / 32768.0
ts = get_speech_timestamps(audio, VadOptions(max_speech_duration_s=MAXS))
print("segments", [(round(t["start"]/16000,1), round(t["end"]/16000,1)) for t in ts])
chunks = []
for t in ts:
    if chunks and t["end"] - chunks[-1][0] <= MAXS * 16000: chunks[-1][1] = t["end"]
    else: chunks.append([t["start"], t["end"]])
for rep in range(2):
  for s, e in chunks:
    a = np.concatenate([z, audio[s:e], z]); t0 = time.time()
    segs, info = m.transcribe(a, language=None, beam_size=1, condition_on_previous_text=False)
    segs = list(segs)
    print(rep, round(s/16000,1), round(e/16000,1), f"{time.time()-t0:.1f}s", [(round(x.temperature,1), round(x.compression_ratio,2), round(x.avg_logprob,2)) for x in segs], flush=True)
