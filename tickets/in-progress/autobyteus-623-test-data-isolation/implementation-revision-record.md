# Implementation Revision Record — autobyteus-623

The current code and `implementation-handoff.md` are authoritative; this record locates each round's delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, ARCH-REV-002 (`design-review-report.md`): design ready | N/A | Initial Baseline | SR-001, SR-002, ARCH-REV-001, ARCH-REV-002 | Implemented; to code review |

## Revision Entries

### IR-001 — the four guards against the founder's live data

- Triggering role, report path, and round: `/architecture_reviewer`, `design-review-report.md` (ARCH-REV-002, pass), 2026-12-02.
- Triggering finding IDs: N/A.
- Classification: Initial Baseline.
- Prior authoritative result: N/A.
- Current authoritative result: implemented on `codex/autobyteus-623-test-data-isolation` (base `fb5ee68322`), commit `78c968b28a`.
- Related solution revision IDs: SR-001, SR-002.
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002.
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline is recorded: the initial implementation of design-spec DS-1…DS-4.
- Approved behavior or requirement IDs affected: BEH-001…006; REQ-001…009; AC-001…009.
- Implementation delta:
  - DS-1: the server refuses to start when a root is inside `<account home>/.autobyteus` while its data directory is outside (`liveDataFolderRefusal`, called by `AppConfig.initialize()` before the logger).
  - DS-2: the vitest setup removes the live-data variables outside the isolated folders and keeps `TEST_KNOBS`.
  - DS-3: `startBuiltTestServer` refuses `TEST_SERVER_LIVE_DATA_REFUSED` before anything is materialized or spawned.
  - DS-4: the isolated Electron main gets only the baseline (one list, `isolatedBaselineEnv.json`, now with `CLAUDE_CONFIG_DIR`); the e2e profile protects the account home's production folders and applies the secret-store switch before ready.
  - Docs: one paragraph each in the server's startup design doc and the web packaging doc.
- Changed files or areas: listed in the handoff's Key Files.
- Local validation and result: the handoff's Checks Run table (IMP-01…).
- Next recipient or routing: `/code_reviewer` (Medium / High).
- Remaining limitations or risks: the handoff's Known Risks.
