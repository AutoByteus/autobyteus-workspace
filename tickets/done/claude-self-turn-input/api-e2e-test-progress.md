# API/E2E Test Progress — autobyteus-695

| Time (local) | Case | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-02 13:20 | V | Started | | HEAD 5faf26657c (code 1c5bb8da07); reuse plan recorded; new live suite written (not run yet); quiet window 13:25 to about 14:15, nothing heavy until the Solution Designer ends it |
| 2026-12-03 07:12 | V-01 | Completed | Pass | typecheck at baseline with my suite; IMP-07's 8 files + live-e2e-harness 48/48 at 5faf26657c |
| 2026-12-03 07:20 | V-02 | Checkpoint | | my suite's first runs failed on my own assumptions (the wake turn's notice text, batched text, haiku once skipping Bash); fixed |
| 2026-12-03 07:05 | V-02/V-03 | Checkpoint | | STI-01/02 6/6 on head, but also 6/6 on base 45d6be03be: they don't reach the defect's window |
| 2026-12-03 07:12 | V-03 | Completed | Pass (red on base) | STI-03 on base: founder's error ("Provider input result conflicted…"), standalone 1, Team 2 |
| 2026-12-03 07:16 | V-02 | Completed | Pass | STI-03 on head twice: 6/6, 18 self-started turns during claims, 0 errors |
| 2026-12-03 07:33 | V-07 | Checkpoint | | Grok in-order case: head and base pass; late case: base fails "Provider rejected input after publishing a canonical turn start.", head passes |
| 2026-12-03 07:36 | V-02 | Completed | Pass | final file: claude-self-turn-input 9/9 |
| 2026-12-03 07:40 | V-07 | Checkpoint | | final Grok run: in-order case answered reversed once (no error); diagnostic reruns with the queue recorded keep the order; then Grok 429 free usage exhausted |
| 2026-12-03 07:41 | V-05 | Completed | Fail (pre-existing) | claude-self-started-turn-lifecycle 4/4 fail, identical on base: FU-001 urgent, sent to the Solution Designer |
| 2026-12-03 08:05 | V | Completed | Pass | report, API-REV-001; base worktree removed; FU-002 for the Grok order recheck |
