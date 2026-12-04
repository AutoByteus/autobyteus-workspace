# API/E2E Coverage Investigation — release v1.5.15-beta.9 (autobyteus-730): the pre-tag release smoke failure

## Meta

- Handed by `/delivery_engineer` (2026-12-04): RELEASE.md's release smoke (`python3 scripts/release_smoke.py`) fails every Team and Org member case on `origin/personal` `1fd5d418833dafe5e1fa28c57ba7573cfec3bdbc`; nothing tagged. Delivery's note: `evidence/delivery/pretag-release-smoke-BLOCKED.md`; its proof: `evidence/delivery/pretag-release-smoke-diagnostic-team-member-own-stream.txt`.
- The PM's conditions (through delivery, 2026-12-04): one test-only change (test code and test-support only: no `src`, no rule file, no `scripts/public`, no migration) in the 730 carrier; members read from their own stream (`/ws/agent/<run>?root_kind=agent_team|agent_org&root_run_id=<root>`), every assertion kept, the Team-view status and token assertions kept; every smoke consumer reached; every other stale wait listed, those the smoke or the release reaches fixed, the rest one list for carrier 725. Grok scenarios do not run (its free quota is exhausted).
- Guidelines: TESTING.md ("Choosing the path": "A behavior removed or replaced…"; Release smoke row), RELEASE.md (Release smoke check), the skill's "A release failure delivery hands you" and project-documents "When a later stage catches a problem".

## Plan

| Case | Need | How |
| --- | --- | --- |
| API-730-01 | Reproduce from a fresh start | A fresh clone of `1fd5d41883`, `pnpm install --frozen-lockfile`, the server build; the smoke's antigravity step in its own environment (`release_smoke.py` `step_environment`: PATH, TMPDIR, a scratch HOME, `RUN_AGY_FAILURE_E2E=1`, the scripted AGY fixture), the whole `agy-linked-skills-transport` file as the step runs it |
| API-730-02 | The live step's team-member case | The same clone, `workspace-skill-links-live` `-t "team member"`, Claude only (`RUN_CLAUDE_E2E=1`, the real HOME/USER/LOGNAME as the live step gives them). Codex the same code; Grok never runs |
| API-730-03 | Origin | A fresh clone of `464bda0e9b` (the first parent of 688's merge `03d32aac3d`), its own install and build; the same AGY step |
| API-730-04 | Every other stale wait | Search: tests opening `/ws/agent-team/` or `/ws/agent-org/` that read conversation frames (`team-org-socket-files.txt`); 688's own list (`tickets/done/conversation-order-688/evidence/IMP-18-e2e-suites-for-api-e2e.txt`) and its note that its live suites were only compiled; the scripted ones run on the release head (`scripts/suspects.sh`), the live ones read |
| API-730-05 | Why 688's sweep missed the smoke's files | 688's records |
| API-730-06 | The durable local check | The check the earliest stage could have run (project-documents); proposed as a follow-up, because the PM's conditions keep rule files out of the 730 carrier |
