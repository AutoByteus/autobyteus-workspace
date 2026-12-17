"""876 SR-008 candidate pipeline, end to end on both backends. Synthesized audio only.

too short (< 0.15 s) -> empty
Silero VAD (faster-whisper 1.2.1's defaults: threshold 0.5, 2000 ms min silence, 400 ms pad) -> no speech -> empty
model on [first speech start, last speech end] (+ optional zero pad), condition_on_previous_text False
drop segments with compression_ratio > 2.4

Usage: <venv>/bin/python -I pipeline.py <probe-dir> <mlx|fw> <model-dir>
"""
import sys, time
probe, kind, model_dir = sys.argv[1], sys.argv[2], sys.argv[3]
src = open(probe + "/sweep2.py").read().split("if kind ==")[0]
exec(src)
sys.path.insert(0, probe + "/vadsrc")
from silero import VadOptions, get_speech_timestamps

if kind == "mlx":
    from mlx_whisper import transcribe
    def run(audio):
        r = transcribe(audio, path_or_hf_repo=model_dir, condition_on_previous_text=False)
        return [(s["text"], s["no_speech_prob"], s["compression_ratio"], s["avg_logprob"]) for s in r["segments"]]
else:
    from faster_whisper import WhisperModel
    m = WhisperModel(model_dir, device="cpu", compute_type="int8")
    def run(audio):
        segs, _ = m.transcribe(audio, language=None, beam_size=1, condition_on_previous_text=False)
        return [(s.text, s.no_speech_prob, s.compression_ratio, s.avg_logprob) for s in segs]

opts = VadOptions()
print("backend\tclip\tzeropad\tresult\tvad_ms\tkept\tdropped\tsecs")
for name, samples, expect in clips:
    audio = np.frombuffer(samples.tobytes(), dtype="<i2").astype(np.float32) / 32768.0
    t = time.time(); ts = get_speech_timestamps(audio, opts); vad_ms = (time.time() - t) * 1000
    for zpad in (0.0, 1.0):
        t = time.time()
        if len(audio) < 0.15 * 16000 or not ts:
            kept, dropped, text = [], [], ""
        else:
            span = audio[ts[0]["start"]:ts[-1]["end"]]
            z = np.zeros(int(16000 * zpad), dtype=np.float32)
            segs = run(np.concatenate([z, span, z]))
            kept = [s for s in segs if s[2] <= 2.4]; dropped = [s for s in segs if s[2] > 2.4]
            text = norm("".join(s[0] for s in kept))
        dt = time.time() - t
        if expect is None: res = "ok-empty" if not text else "FAIL-text:" + text[:20]
        elif expect == "REPEAT": res = "ok" if text.count(norm(EXPECT["speech.wav"])) >= 3 else "FAIL-short"
        else: res = "ok" if text == norm(expect) else ("FAIL-empty" if not text else "FAIL-wrong")
        f = lambda ss: ";".join(f"{p:.2f},{c:.2f},{l:.2f}" for _, p, c, l in ss)
        print(f"{kind}\t{name}\t{zpad}\t{res}\t{vad_ms:.0f}\t{f(kept)}\t{f(dropped)}\t{dt:.2f}", flush=True)
