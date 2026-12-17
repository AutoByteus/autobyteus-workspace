"""Silero VAD (faster-whisper 1.2.1's) on the sweep2 clips. Synthesized audio only."""
import sys
src = open(sys.argv[1] + "/sweep2.py").read().split("if kind ==")[0]
sys.argv = [sys.argv[0], sys.argv[1], "fw", "-"]
exec(src)
from faster_whisper.vad import VadOptions, get_speech_timestamps
for thr in (0.5, 0.35):
    opts = VadOptions(threshold=thr)
    for name, samples, expect in clips:
        audio = np.frombuffer(samples.tobytes(), dtype="<i2").astype(np.float32) / 32768.0
        ts = get_speech_timestamps(audio, opts)
        speech = sum(t["end"] - t["start"] for t in ts) / 16000
        print(f"{thr}\t{name}\t{'speech' if expect else 'noise'}\t{len(ts)}\t{speech:.2f}", flush=True)
