# SR-010 evidence: long takes, full ordered text (CRR-004)

- **Audio:** synthesized only (`say` sentences, scaled to the CDD level, from the probe's `audio/` folder; the same recipe as SR-008). There are no recordings of people.
- **Environments:** the Solution Designer's own venvs and models, the same as SR-008, run under `env -i` with a temporary HOME and `HF_HUB_OFFLINE=1`: `<venv>/bin/python -I long2.py <probe> <mlx|fw> <model> [max_chunk_s] [decodes]`.
- **Check:** a result is `ok` only when the normalized text equals the normalized expected text **in order** (NFKC, lower case, letters and digits only, digits read as words). `diff` shows what was inserted or deleted.

| File | What it shows |
| --- | --- |
| `long2-mlx.tsv`, `long2-fw.tsv` | Four decodes per take. `v040` (runtime 0.4.0 as released) fails the 50.8 s varied take on MLX (638 vs 544 characters). `sr008` (one decode over the speech span) adds 21 characters at the 30 s seam on both backends, matching API-03/04, and on MLX loses "remember" in a 44 s take with 0.3 s pauses. `sr008w` (word timestamps) fixes the seam but adds "Thank you for watching" at 60 dB on faster-whisper. `chunk` (at most 26 s per chunk, each decoded alone) is exact on every varied take on both backends. The identical-repeat takes (one sentence × 10; Chinese × 7) fail with every decode, 0.4.0 included |
| `long2-maxs.tsv` | `chunk` with limits of 15, 20 and 28 s: the same results, with every varied take exact on both backends |
| `diag.py` | The faster-whisper chunk timing: about 2 s per 26 s chunk at temperature 0 with no fallback. The 108 s in `long2-fw.tsv` came from the machine's load during the parallel run, not from the decode |
