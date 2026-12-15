# Implementation Revision Record · autobyteus-108 (Task 98 Round 13) · agent-runtime-node-installs-tests

The current code and `implementation-handoff.md` remain authoritative. This record locates the initial implementation baseline and its rationale.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer package `solution-handoff.md`, architecture review `design-review-report.md` (ARCH-REV-001 Pass 10.0/10), Round 13, initial implementation | N/A | `Initial Baseline` | `SR-001`, `SR-002`, `ARCH-REV-001` | The node-installs test harness hands the store only test-owned folders: the 14 failing cases pass in a container and where the machine has no agent runtimes; the real lookup keeps its own tests; no src change; handoff sent to API/E2E and to Code Reviewer (DEC-004) |

## Revision Entries

### IR-001 — The node-installs harness searches only test-owned folders for image copies

- Triggering role, report path, and round: Solution Designer package (`solution-handoff.md`, `design-spec.md`, SR-001/SR-002) reviewed by the Architecture Reviewer (`design-review-report.md`, ARCH-REV-001 Pass), Round 13, initial implementation
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: `harness()` in `autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts` creates an empty test-owned `system-bin` next to `image-bin` and passes `startPath: [imageBin, systemBin]`. `agent-runtime-node-installs.test.ts` passes 26 of 26 in this container (base: 14 failed, 12 passed) and in a private namespace without the machine's agent runtimes
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review revision IDs: `ARCH-REV-001`
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: the initial implementation of the approved design (DEC-002/DEC-003): fix the machine fact at the one place it enters, the harness's start PATH, keep the PATH's multi-folder shape with an empty test-owned folder, and rely on the existing lookup tests for the real behavior; urgent by the user's standing "urgent first" rule (DEC-001), since 14 cases fail on the base in every AutoByteus image
- Approved behavior or requirement IDs affected: REQ-001, REQ-002; UC-001 (changed, test), UC-002 and UC-003 (preserved); AC-001, AC-002, AC-003, AC-004
- Implementation delta:
  - `autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts` (+4 −1), in `harness()`: after `fs.mkdirSync(imageBin)`, a doc comment (stands in for the machine's `/usr/bin` and `/bin`: empty, so no agent runtime of the machine is found), `const systemBin = path.join(root, "system-bin")`, `fs.mkdirSync(systemBin)`; `startPath: [imageBin, systemBin].join(path.delimiter)` instead of `[imageBin, "/usr/bin", "/bin"].join(path.delimiter)`. Commit `a73084b7e9`.
  - Ticket documents and evidence: `implementation-coverage-investigation.md` (`4a97949460`, notes added in `265601a3bc`), `evidence/IMP-*.log` and `evidence/IMP-scripts/`, `follow-ups.md` FU-001 (`265601a3bc`), and this record, `implementation-handoff.md` and `evidence/IMP-16-secret-gate.log` (the handoff commit).
- Changed files or areas: the one test-support file above; no src, test case, `package.json`, docs, `TEST-CATALOG.md` or rule file
- Local validation and result (details and logs in `implementation-handoff.md`, Checks Run): the three files of the folder at the base `14 failed | 37 passed`, after `51 passed`, the target file alone `26 passed` (IMP-03b, IMP-05); the base's PATH put back (M1, M2, M3) fails the same 14 cases, `image-bin` alone passes (M4), and a scratch mutation of `findCommandOnPath` fails the lookup's own case (M5) (IMP-06); a recording probe: all 35 `AgentRuntimeNodeInstalls` got only folders under their own temporary root, the control with the base's PATH shows 70 outside (IMP-07); a private mount namespace without the five runtimes: 26 of 26 with the change and with the base's PATH (IMP-08); the other two files unchanged and passing, 12 of 12 and 13 of 13 (IMP-09); `tests/unit/runtime-management` 413 of 413 (IMP-10); the server unit suite before and after by case: the 14 fixed, 7 known reds unchanged, flakes named (IMP-11); cycle check identical (IMP-12); server typecheck production 0 / tests 848 in 275 and web typecheck production 0 / tests 85 in 35, both baseline (IMP-13); test-catalog, licensing, artifact-hygiene and secret gates pass (IMP-14, IMP-16); scope oracle passes (IMP-15)
- Next recipient or routing: `/api_e2e_engineer` (Small/Low direct route) and `/code_reviewer` (independent review required by the user's standing rule DEC-004); then delivery (DEC-005: finalize without asking; re-fetch `origin/personal` before the merge; tell the Project Task Manager the merge commit; no release, publish, version or tag)
- Remaining limitations or risks: 7 cases in 6 other files stay red on the base here (Round 12 FU-001, now Tasks 109–112); the `user-file-routes` ETag cases are flaky (autobyteus-55 FU-009); the whole-tree scan case of `application-framework-boundaries` timed out once under full-suite load (FU-001, not urgent); the gated container e2e was not run here (API/E2E's); `check:module-cycles --strict` on the integrated merge is delivery's
