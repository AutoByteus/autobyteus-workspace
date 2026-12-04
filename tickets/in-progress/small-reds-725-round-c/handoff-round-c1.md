# Round C, phase C-1 — small-reds-725-round-c (Project Task autobyteus-725)

- From: Solution Designer, 2026-12-03 · To: `/implementation_engineer`
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/small-reds-725-round-c` · Branch: `codex/small-reds-725-round-c` · Base: `origin/personal` @ `464bda0e9b`
- Ticket folder: `tickets/in-progress/small-reds-725-round-c/` — requirements (C-1 Approved), design spec (C1 Draft), revision record

## Phase C-1 (now; no heavy or live runs; no product change merged)

1. **C1 unit tests, red first** (design spec "C-1 Work" 1): both idle owners with injectable timers: not-quiet fire re-arms; quiet after quiet does not restart; task end arms; failed shutdown does not arm. Do NOT change product source yet (C1 is a Draft until RC-12 is understood; architecture review follows, DEC-C4).
2. **RC-12 diagnostics patch** (DEC-C2), log-only, never committed; build both servers with it so the window is only runs.
3. **D1:** `skill-update-notice-live.e2e.test.ts` L200, L341 to the current inline-code wording (`skill-update-notice-builder.ts:52`); its live run waits for the window or a load ≤ 40.
4. **Headers:** the four live-gate headers cite 701 DEC-005 instead of TESTING.md for the start bound of 40 (comments only).
5. **FU-002 note:** `evidence/design-note-turn-started-origin.md` per DEC-C3.

Report when C-1 is ready for the window (what is built, what each run needs, the minutes). Then stop: the PM arranges the window and I relay it. One result; background tasks stopped; evidence in `evidence/`; no rule file.

## Route

- 2026-12-03: Round C phase C-1 → `/implementation_engineer` (design draft; review after RC-12).

## Addition: D3 (the PM, 2026-12-03)

- `agy-actual-solution-designer-skill-org-probe.mjs`: its precondition looks for the two principle links in the skill folder; they are now in `references/` (still links into `shared/`). Check them there; keep every other assertion (verify the expected Team member counts against today's package). Live run with the shared AGY model at load ≤ 40 AFTER the freeze, not in RC-12's quiet window. Requirements REQ-C6; source evidence `evidence/D3-source-evidence.json`.
