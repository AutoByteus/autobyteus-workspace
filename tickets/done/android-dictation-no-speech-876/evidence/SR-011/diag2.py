"""876 SR-010 diagnosis: segments of the chunk that repeated its last words (faster-whisper). Synthesized audio only."""
import sys
probe, kind, model_dir = sys.argv[1], sys.argv[2], sys.argv[3]
exec(open(probe + "/join.py").read().split("for name, samples in takes:")[0])
audio = np.frombuffer(takes[0][1].tobytes(), dtype="<i2").astype(np.float32) / 32768.0
ts = get_speech_timestamps(audio, VadOptions(max_speech_duration_s=MAXS))
print("vad", [(round(t["start"]/16000,2), round(t["end"]/16000,2)) for t in ts])
s, e = ts[0]["start"], ts[0]["end"]
for margin in (1.0, 0.5, 0.0):
    zz = np.zeros(int(16000*margin), dtype=np.float32)
    ss, info = m.transcribe(np.concatenate([zz, audio[s:e], zz]), language=None, beam_size=1, condition_on_previous_text=False)
    for x in ss: print(margin, round(x.start,2), round(x.end,2), round(x.compression_ratio,2), round(x.no_speech_prob,2), round(x.avg_logprob,2), x.text[:70])
