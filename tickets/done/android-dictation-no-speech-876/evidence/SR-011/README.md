# SR-011 evidence: restarts inside a chunk (ARCH-REV-005 residual risk)

- **Audio:** synthesized only. English: `say` sentences `b1..b6`. Chinese: six new sentences `c1..c6` from the system voice Tingting. Each is scaled to the CDD level, with a σ 3 floor between sentences, and noise seeds 11–16 and 21. There are no recordings of people.
- **Environments:** the same own venvs and models as SR-008, run under `env -i`.
- **Check:** text compared in order after normalization. The Chinese reference is the model's own reading of each sentence alone (it writes 会议事 for 会议室), so the check measures the pipeline, not the model's hearing.

| File | What it shows |
| --- | --- |
| `join.py`, `join.txt` | Spacing at chunk joins is right: English chunks start with whisper's space, and Chinese has none. faster-whisper wrote "yesterday's meeting." twice at the end of a 26 s chunk. A take mixing English and Chinese lost the English |
| `diag2.py` | That repeat: the first window's timestamps drift (4 s steps, ending at 24.0 for speech ending near 25.4), and faster-whisper decodes 24.0–26.45 again |
| `chunknt.py`, `chunknt-*.tsv` | All short clips, noise and long takes with SR-010's chunks, with and without timestamps. Without timestamps the restarts are gone |
| `punct.py`, `punct.txt`; `script.py`, `script.txt` | Without timestamps, long Chinese takes with 1.5 s pauses lose all punctuation (12 → 0 on both backends); with 0.3 s pauses, 2 of 6 takes come out in traditional characters. Mixed-language takes lose the English on every decode, runtime 0.4.0 included |
| `chunk2.py`, `chunk2-*.tsv`, `chunk2-AT-*.tsv` | 56 long takes per backend. A = SR-010; B = chunks cut at 0.5 s pauses; BT/AT = B or A plus trimming a new window's opening words that repeat the chunk's text (≥ 6 letters or digits). AT: MLX 56/56, faster-whisper 55/56. The trim fired only on the real repeat (BT, s21 60 dB). The remaining miss (`diag3.py`) is one word, "it" heard as "that", where a second window starts mid-sentence |
