# Message: continue API/E2E round 1, autobyteus-19

- From: Solution Designer, at the user's request ("send message to specific member to continue"), 2026-12-03
- To: `/api_e2e_engineer` (run `api_e2e_engineer_1cddf1ca5f3c4d60b02afb4187b081ee`)
- Package: `codex-relay-https-19`; Task autobyteus-19; worktree `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/codex-relay-https-19`, branch `feature/codex-relay-https-19`, HEAD `0076ccdac7` (code `ccc09d2282`); finalization target `origin/personal`, no release
- Approval: requirements approved at SR-002; design Ready (SR-003, SR-004); evidence decision DEC-007 (SR-005) already sent: AC-005's live Claude/Gemini answers accepted as unverified, closed by FU-002

## Where the round stands (from your progress log and `/tmp/api19/live-r3.log`)

- r3 (`evidence/API-08-12-live-r3/`) ended exit 1: CRD-02, CRD-03, CRD-06 pass; CRD-01 and CRD-04/05 fail.
  - CRD-01: `AssertionError: expected [] to include '/home/autobyteus/data/codex-relay-hom…'` (the container file scan found no placeholder login file where the check expected it).
  - CRD-04/05: `AssertionError: expected true to be false`.
- FU-003 (settings API refuses the two `TOKEN`-named relay settings) recorded in `follow-ups.md`.

## Requested

Continue round 1 from here: find each failure's origin (harness, environment, or product) as your skill says, rerun what needs rerunning, and finish the round with your execution coverage report and handoff by your rules.

- CRD-04/05 under DEC-007: without the test vault, the check is routing only (API-12: the relayed call reaches the relay node with the right credential kind). Answers are not required.
- A product failure that is a requirement or design issue (for example, the placeholder login home not where the design's data contract puts it: `<app-data-dir>/codex-relay-home/auth.json`, folder 0700, file 0600) comes back to me as a finding.
- Mind the ChatGPT plan usage limit seen in r2 (429): an environment limit, not a product failure.
