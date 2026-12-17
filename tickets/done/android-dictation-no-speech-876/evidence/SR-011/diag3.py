"""876 SR-011 diagnosis: per-chunk segments of the faster-whisper take that failed with timestamps. Synthesized audio only."""
import sys
probe, kind, model_dir = sys.argv[1], sys.argv[2], sys.argv[3]
exec(open(probe + "/chunknt.py").read().split('print("backend')[0])
name, samples, _ = [c for c in long_clips if c[0] == "s13 en varied 24 gap1.0"][0]
audio = np.frombuffer(samples.tobytes(), dtype="<i2").astype(np.float32) / 32768.0
ts = get_speech_timestamps(audio, VadOptions(max_speech_duration_s=MAXS))
chunks = []
for t in ts:
    if chunks and t["end"] - chunks[-1][0] <= MAXS * 16000: chunks[-1][1] = t["end"]
    else: chunks.append([t["start"], t["end"]])
for a, b in chunks:
    ss, _ = m.transcribe(np.concatenate([z, audio[a:b], z]), language=None, beam_size=1, condition_on_previous_text=False)
    print("chunk", round(a/16000,2), round(b/16000,2))
    for x in ss: print("  ", round(x.start,2), round(x.end,2), round(x.compression_ratio,2), x.text)
