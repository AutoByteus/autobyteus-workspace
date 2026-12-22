# evidence harness, autobyteus-39 API/E2E, 2026-12-22, commit a33b82c655; run from the scratch folder (node step.mjs <cdp port> <file>)
# Speaks one English sentence to a mono 16-bit WAV with the system's libespeak-ng (no program or package installed).
import ctypes, sys, wave
lib = ctypes.CDLL("libespeak-ng.so.1")
samples = []
CB = ctypes.CFUNCTYPE(ctypes.c_int, ctypes.POINTER(ctypes.c_short), ctypes.c_int, ctypes.c_void_p)
def cb(wav, n, events):
    if wav and n > 0: samples.extend(wav[:n])
    return 0
keep = CB(cb)
rate = lib.espeak_Initialize(1, 0, None, 0)  # AUDIO_OUTPUT_RETRIEVAL
assert rate > 0
lib.espeak_SetSynthCallback(keep)
assert lib.espeak_SetVoiceByName(b"en-us") == 0
lib.espeak_SetParameter(1, 140, 0)  # rate, words per minute
text = sys.argv[1].encode()
lib.espeak_Synth(text, len(text) + 1, 0, 0, 0, 1, None, None)
lib.espeak_Synchronize()
silence = [0] * int(rate * 0.6)
with wave.open(sys.argv[2], "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
    data = silence + samples + silence
    w.writeframes((ctypes.c_short * len(data))(*data))
print(rate, round(len(data) / rate, 2), "s")
