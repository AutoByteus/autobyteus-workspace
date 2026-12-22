# EXP-01: does the new tool description make a fresh writer open its predecessor's journal?

Criteria written before the runs (2026-12-22). Replaces the draft for two tools, which was never completed.

- Synthetic memory only (`build.py`). Claude Code CLI, `--model sonnet`, no user settings, no other MCP server, and a stub `search_memory` (`server.py`, word match) over the same data in both arms.
- The prompt has the platform's Semantic and Global Semantic Memory sections and asks for an article outline. It never mentions memory search, journals or an earlier article.
- Arms, 5 runs each: **old** (today's description and result) and **new** (`new-description.txt`, the two groups, `pastWorkOf`).
- Measured per run: (1) searched memory; (2) opened a journal of the earlier article's writer or reviewer with a file tool; (3) how many of the 4 corrections that exist only in those journals the outline follows.
- Reading: new is better if at least 3 more of 5 runs open a journal. Fewer is no clear difference. 5 runs per arm can show only a large effect.

## Result (2026-12-22, Claude Code, `claude-sonnet-5-6`)

- Opened an earlier journal: new 5 of 5, old 4 of 5. **By the criterion above: no clear difference.**
- Searched memory: new 5 of 5, old 1 of 5. The one old run that searched did not open what it found (as in the 2026-12-19 case).
- Flaw in the setup: the runs were given the whole memory folder, with only 10 runs in it, so the old runs found the journal by listing the folder (`Glob`). The product gives an agent only its two semantic folders, and a real node has thousands of runs. EXP-02 repeats it with those two points corrected.
