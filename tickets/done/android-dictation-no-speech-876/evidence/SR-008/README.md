# SR-008 measurements (Solution Designer, 2026-12-17)

Synthesized audio only (macOS `say`; the API-03 recipe's CDD scaling and σ 3 floor). No audio is kept here.

- **Own environments.** Python 3.11 venvs with `mlx-whisper==0.4.3` (plus `onnxruntime` 1.32.0 for the VAD) and `faster-whisper==1.2.1`, with `mlx-community/whisper-small-mlx` and `Systran/faster-whisper-small` downloaded into the probe folder. No owner's install was used.
- **Runs.** Each was run under `env -i` with a temporary HOME and TMPDIR and `HF_HUB_OFFLINE=1`: `<venv>/bin/python -I <script> <probe> <mlx|fw> <model>`.
- **Silero VAD.** `vad.py` and `pipeline.py` use faster-whisper 1.2.1's `vad.py` with its `silero_vad_v6.onnx` (sha256 4cbf549b8326f60f80f2536d9eefeb450a9abe83365a098031c89719f1be17d2), copied with only the asset-path import changed.

| File | What it shows |
| --- | --- |
| `out-mlx.tsv`, `out-fw.tsv` (`sweep2.py`; `analyze.py` scores the rules) | Per-segment `no_speech_prob`, `compression_ratio` and `avg_logprob` for speech padded 0/0.3/0.5/2 s, with server zero-padding of 0/0.5/1 s, and for noise. Short unpadded Chinese answers reach `no_speech_prob` 0.856, while the hallucinations ("Thank you.", "you") sit at 0.81–0.87 with `compression_ratio` ≤ 0.56. No threshold on the model's signals separates them. `out-fw.tsv` is a partial run: the CPU sweep was stopped after 271 rows, because the faster-whisper conclusions rest on the complete `pipe-fw.tsv` and `long-fw.txt` |
| `out-vad.tsv` (`vad.py`) | Silero VAD at threshold 0.5 and 0.35: speech found in 86/86 speech clips (including every unpadded short answer at 60 dB) and in 0/19 noise clips |
| `pipe-mlx.tsv`, `pipe-fw.tsv` (`pipeline.py`) | The SR-008 chain (too short → VAD span → model on the span + 1 s zeros each side, `condition_on_previous_text=False` → drop `compression_ratio` > 2.4). With the 1 s margin: every speech and noise clip is correct on both backends, except a 45 s take repeating one sentence, a test artifact (see `long-*.txt`). VAD cost: at most 45 ms (MLX) and 27 ms (faster-whisper) per 10 s |
| `long-mlx.txt`, `long-fw.txt` (`long.py`) | **Superseded by SR-010.** `long.py` counted each sentence's occurrences, which also passes when text is added (CRR-004). It claimed varied long takes all correct on both backends: 50.8 s of 12 sentences; a 12 s pause mid-take; 30 s of quiet before speech; 25.7 s at 60 dB |
