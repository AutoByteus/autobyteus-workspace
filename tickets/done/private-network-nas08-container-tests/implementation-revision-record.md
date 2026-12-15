# Implementation Revision Record · autobyteus-107 (Task 98 Round 12) · private-network-nas08-container-tests

The current code and `implementation-handoff.md` remain authoritative. This record locates the initial implementation baseline and its rationale.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer package `solution-handoff.md`, architecture review `design-review-report.md` (ARCH-REV-001 Pass 9.9/10), Round 12, initial implementation | N/A (AR-001, a Low wording finding of the review, is applied in the first implementation commit) | `Initial Baseline` | `SR-001`, `SR-002`, `ARCH-REV-001` | The resolver test file stands in for container detection: the two NAS-08 cases pass in a container and on an ordinary machine; the `container` state keeps its own untouched test; no src change; handoff sent to API/E2E and to Code Reviewer (DEC-004) |

## Revision Entries

### IR-001 — The private-network resolver tests stand in for container detection

- Triggering role, report path, and round: Solution Designer package (`solution-handoff.md`, `design-spec.md`, SR-001/SR-002) reviewed by the Architecture Reviewer (`design-review-report.md`, ARCH-REV-001 Pass), Round 12, initial implementation
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: `autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts` has a file-wide `vi.mock` of `src/server-addressing/runs-in-container.js` answering `false`, with a comment worded for the whole file. In this container (`/.dockerenv` present) all 6 cases pass; at the base two fail (`container` where `notRouted` is expected). With `/.dockerenv` absent for the process the file passes with and without the stand-in
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review revision IDs: `ARCH-REV-001`
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: the initial implementation of the approved design (DEC-002/DEC-003): stand in the one machine fact at the test file's boundary, keep the composition's real wiring under test, and rely on the role test for the `container` state; urgent by the user's standing "urgent first" rule (DEC-001), since the two cases fail on the base in every container
- Approved behavior or requirement IDs affected: REQ-001, REQ-002; UC-001 (changed, test), UC-002 and UC-003 (preserved); AC-001, AC-002, AC-003, AC-004
- Implementation delta:
  - `autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts` (+5 −0), after the imports: a three-line comment (AR-001 wording: the VPN overview, the admission facts and the peer directory ask the module; these tests are about the resolver, not the machine, so the whole file runs as on an ordinary machine; the container state has its own test, `private-network-role.test.ts`), one `vi.mock("../../../src/server-addressing/runs-in-container.js", () => ({ runsInContainer: () => false }))` line and one blank line. Commit `0529a7fe98`.
  - Ticket documents and evidence: `implementation-coverage-investigation.md` (`c8acf93153`, notes added in `196b01001b`), `evidence/IMP-*.log` and `evidence/IMP-scripts/`, `follow-ups.md` FU-001 (`196b01001b`), and this record, `implementation-handoff.md` and `evidence/IMP-16-secret-gate.log` (the handoff commit).
- Changed files or areas: the one test file above; no src, other test, `package.json`, docs, `TEST-CATALOG.md` or rule file
- Local validation and result (details and logs in `implementation-handoff.md`, Checks Run): the file in this container: base `2 failed | 4 passed`, after `6 passed` (IMP-03b, IMP-05); mutants M1 (stand-in removed) and M2 (stand-in answers `true`) each fail exactly the two NAS-08 cases (IMP-06); a recording stand-in shows only the VPN overview asks in these cases today, and the real `/.dockerenv` check never runs while the stand-in is in place (IMP-07); marker absent (private mount namespace): 6 of 6 with and without the stand-in (IMP-08); `private-network-role.test.ts` unchanged, 9 of 9 (IMP-09); the private-network unit folder 58 of 58 (IMP-10); the server unit suite before and after by case: the two cases fixed, 21 known-red cases unchanged, one known flake (IMP-11); cycle check identical (IMP-12); server typecheck production 0, tests 848 in 275 (baseline); web typecheck production 0, tests 85 in 35 (baseline) (IMP-13); test-catalog, licensing, artifact-hygiene and secret gates pass (IMP-14, IMP-16); scope oracle passes (IMP-15)
- Next recipient or routing: `/api_e2e_engineer` (Small/Low direct route) and `/code_reviewer` (independent review required by the user's standing rule DEC-004); then delivery (DEC-005: finalize without asking; re-fetch `origin/personal` before the merge; tell the Project Task Manager the merge commit; no release, publish, version or tag)
- Remaining limitations or risks: 21 cases in 7 other server unit files are red on the base here (FU-001, the container family 98 FU-009, outside this Task); the `user-file-routes` ETag cases are flaky (3 to 5 per run, autobyteus-55 FU-009); the composition's wiring of the real `runsInContainer` into the role is asserted nowhere (98 FU-009); a later case in this file that needs the container state must override the stand-in; the two-server e2e and the gated mDNS integration test were not run here (API/E2E's); `check:module-cycles --strict` on the integrated merge is delivery's
