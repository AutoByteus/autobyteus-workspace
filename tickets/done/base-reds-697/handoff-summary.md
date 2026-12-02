# Handoff Summary — autobyteus-697 (base-reds-697)

## Summary Meta

- Ticket: `base-reds-697` (Project Task `autobyteus-697`, requested by `/project_task_manager`: the founder's rule that a failure which appeared without a ticket is its own ticket the same day). Seven items, I-1 to I-7, from autobyteus-623's follow-ups (`source-623-follow-ups.md`): probes and tests that were red on the base, each traced to its cause, plus one TESTING.md sentence.
- Date: `2026-12-02`
- Classification: `task_size: Medium`, `architectural_risk: Low`; route: direct low-risk (no architecture, source or test-code review; the review documents are `N/A — not applicable`). API/E2E `API-REV-001` `Pass`, confidence 95 %.
- Current Status: `Verified from evidence; archived; finalized on personal; no release` (the finalization record, with the post-merge Windows run, is in `release-deployment-report.md`).
- Branch: `codex/base-reds-697` from `origin/personal` `9a77fba5bc`, which had **not moved** by delivery (the branch contains it): no merge, no rerun plan. Commits: design `5c84137438` (SR-001); I-6 `99ba1dd86f` (TESTING.md only); SR-002 `ae2df317cf`; implementation `6e53f9df7b` (9 test files); API/E2E's report `123e025d87`.
- Delivery rounds: `DR-001` (`delivery-revision-record.md`).

## Delivery Summary

**Every red was a test's, not the product's.** No product source changed (10 files outside `tickets/`, `+139 −37`, all test code, one Windows smoke and one TESTING.md sentence).

- **I-1, BTR-01** (`blocked-team-root-reason-probe.mjs`): the probe was **never green** (461's round 10 ended `Unclear`; it is red at `d5d4fc7c81`, `cb5e1c80f3` and `9a77fba5bc`). The backend answers the same at every point: the connect answers the admission's code and text and closes with 4004, and the run history's listing leaves the refused root out. The Solution Designer decided (SR-002, from 461's code review round 10, O-10a "Reject (base's behavior)") that the probe asserts that behavior: the connect's code, text and close 4004, and neither the listing nor the page offers the refused root. Listing refused roots with their reason would be new product behavior, named in SR-002 as a possible idea for the founder, not a follow-up.
- **I-2 and I-3, ARP-11 and MRP-01/02/04/05/06** (the agent-runtimes and model-routing probes): a real DeepSeek Harness `dsh` on this computer's PATH (installed 2026-11-19) added a sixth runtime row; the probes pinned every other runtime's command but not dsh's (the runtime came with autobyteus-387, 2026-11-06). Both now pin `DEEPSEEK_HARNESS_COMMAND` to a not-installed path. ARP-11 also waits for Codex's account, which it reads next (Rule 12). Neither the page nor the product changed: an isolation gap in the probes.
- **I-4, the message-sender upgrade E2E:** its gate resolved an unset `MESSAGE_SENDER_UPGRADE_BASE_APP` with `realpathSync("")`, which answers the current folder, so the gate was open in every whole E2E run (autobyteus-696's FU-002). It now reads the setting first (`builtFileSetting`, `tests/e2e/helpers/released-build-gate.ts`, with a unit spec that fails with the old logic). With the setting unset or empty the file skips; with a released build it runs as autobyteus-677 recorded.
- **I-5, LRL-001** (`large-runs-load-less-cases.mjs`): the page opens every active Team run with its coordinator by design (`reconcileDiscoveredActiveRuns`, since `4fb78f8646`, 2026-03-30). In a whole probe run, earlier cases left Teams active and their requests were counted as LRL-001's. The case now counts only its own Team's requests and keeps the others in `othersAtOpen`; every assertion about its own Team is unchanged.
- **I-6, TESTING.md:** the Docker bullet now says "Give every container, volume and image the run creates a name of its own, and remove each by that name when the run ends" (the old text said to name them after the run). One bullet, in its own commit, approved by the PM inside the Task.
- **I-7, the launchers:** the bash launcher's test asserts that no `docker run` carries `DB_TYPE` or `DATABASE_URL` in any form Docker takes an env flag, and the Windows smoke asserts the same after a new container and after the upgrade.
- Docs synced (`docs-sync-report.md`): TESTING.md's sentence is the ticket's own change, checked and kept; no other doc describes what changed; delivery edited none.

## Verification Summary

- Verified from evidence by delivery. Every acceptance criterion (AC-001 to AC-005) is proven; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 95 % (the 95 % default target met; no category below 90 %).
- What I opened or ran myself, and what it showed (`evidence/delivery/`, `DEL-K01`):
  - **AC-003:** TESTING.md's diff is that one bullet with REQ-003's sentence, wrapped like its neighbours, and `99ba1dd86f` touches nothing else.
  - **AC-002:** API/E2E's gate spec `3 passed`; the upgrade E2E `skipped` with the setting unset and empty; and **with a released build** (`v1.5.15-beta.4`, built in its own clone, which I checked is `4a9115cda3`) UP-001 and UP-002 pass with the receipt kept. I read the helper and the spec: an unset or blank setting is "", a missing file is "", a named file is its real path.
  - **AC-004:** the launcher tests `Ran 42 … OK (skipped=2)`; with `-e DB_TYPE=sqlite` added to `container-config.sh`, 3 fail with `Lists differ: [] != ['DB_TYPE=sqlite']`. I read the assertion: it catches `-e NAME=…`, `-e NAME`, `--env NAME=…`, `--env=NAME=…` and `-eNAME=…`. The Windows smoke ran under `pwsh` 7.7.0 on macOS (PASS; mutation FAIL, 2 checks), reused from the implementation; its helper returns a plain boolean, so no collection is unrolled.
  - **AC-001** (reused from the implementer's probe runs): I read every probe diff for a lost assertion of product behavior. ARP and MRP add one pin line (ARP also a wait); LRL-001's assertions about its own Team are unchanged; BTR-01 changes direction on purpose, by the Solution Designer's decision (SR-002), and adds the admission's text and close 4004 and the root's absence from both the listing and the page. I opened the red ARP-11 picture (five runtime rows plus a sixth, DeepSeek Harness, with Codex's account still "Checking…") and the green BTR-01 run list (one workspace and one agent, no team row). I checked the causes in git (`8136e251c2` and the setting's commit `d5566977b4`, 2026-11-06; `4fb78f8646`, 2026-03-30; the red commits of BTR-01). I could not diff the reuse (the work is one commit), so I read it: each changed file's modification time against its log, the keys the logs print against the final code, and a `node --check` of all four probes; this is a reading, not a rerun.
  - **AC-005:** fake Docker only, no command against the real daemon; `env -i` everywhere; API/E2E's runs started at loads of 18 to 55, one at a time, with no wait loops (the implementer's at 21 to 69, as narrow checks of what the change touches).
  - The cheap gates the implementer skipped: API/E2E ran the whole server typecheck (at baseline, 969 in 298 files) and the three web guards (all passed).
- Delivery's own checks: none that run code. The base did not move and nothing outside the ticket changed after `6e53f9df7b`, so the plan is `Not needed — already current`; delivery audited.
- **The post-merge Windows run** (`docker-launcher-windows.yml`, the one pipeline the push to `personal` triggered; run `46933271237`, head `55717c7bf0`): `success`. Its log shows the smoke's 32 checks `PASS`, none `FAIL`, including the two this ticket added (no `DB_TYPE` or `DATABASE_URL` in any `docker run` of the launcher, after `new-container` and after the upgrade) (`evidence/delivery/DEL-K02-windows-run.txt`). This is the smoke's first run on a Windows runner (before the merge it ran under `pwsh` on macOS).
- Not tested here: the four probes and the Windows smoke's other launcher steps on the committed tree by anyone but the implementer (API/E2E reused the implementer's probe runs); the probes were not rerun after the merge (the base had not moved and no code changed).

## Residual Risks For The User

- Test code only; nothing the product does changed. A probe or test could still be red in a whole run for a reason no one has seen yet: the three whole-probe failures this ticket found in `delegated-launch-defaults-probe.mjs` (DLP-006, SIR-002, G5-001) are not this ticket's and are with the PM (below).
- BTR-01 now asserts that a team root its restore admission refuses is not offered in the run list. If the founder wants refused roots listed with their reason, that is a product change, and the probe changes with it (SR-002).

## Follow-ups

`follow-ups.md`: **FU-001 (DLP-006), FU-002 (SIR-002) and FU-003 (G5-001)**, whole-probe failures of `delegated-launch-defaults-probe.mjs` that this ticket's diff does not touch (the same failures are in autobyteus-623's whole run), were found by the implementation, are urgent, and are marked **sent** to `/project_task_manager` (2026-12-02, at once). They are not open for delivery. Delivery adds none. Two proposals about the project rule files are in `release-deployment-report.md` ("Proposed guide fixes"), for the Solution Designer to put to the founder.

## Release

- No release: no release was asked for (the requirements' Scope Guardrail lists "any release" as out of scope) and `RELEASE.md` makes none the default. No `release-notes.md`: test code and one TESTING.md sentence change nothing a user of the product sees.
