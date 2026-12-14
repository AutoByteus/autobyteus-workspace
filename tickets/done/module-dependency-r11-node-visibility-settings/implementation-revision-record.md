# Implementation Revision Record · autobyteus-106 (Task 98 Round 11) · module-dependency-r11-node-visibility-settings

The current code and `implementation-handoff.md` remain authoritative. This record locates the initial implementation baseline and its rationale.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer package `solution-handoff.md`, architecture review `design-review-report.md` (ARCH-REV-001 Pass 10.0/10), Round 11, initial implementation | N/A | `Initial Baseline` | `SR-001`, `SR-002`, `ARCH-REV-001` | `NodeVisibility` states the two settings it uses in a local type; `private-network/` imports nothing from `services/`; `private-network ↔ services` gone at depths 1–3, none added; emitted JavaScript identical; four direct tests added; handoff sent to API/E2E and to Code Reviewer (DEC-004) |

## Revision Entries

### IR-001 — NodeVisibility states the two settings it uses instead of importing the settings service type

- Triggering role, report path, and round: Solution Designer package (`solution-handoff.md`, `design-spec.md`, SR-001/SR-002) reviewed by the Architecture Reviewer (`design-review-report.md`, ARCH-REV-001 Pass), Round 11, initial implementation
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: `autobyteus-server-ts/src/private-network/node-visibility.ts` no longer imports `services/`; its `settings` input is the non-exported local type `VisibilitySettings` (two methods). `private-network ↔ services` is gone at depths 1, 2 and 3 in the 98 module-cycle check, with 0 new pairs; the emitted JavaScript is unchanged
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review revision IDs: `ARCH-REV-001`
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: the initial implementation of the approved design (DEC-002/DEC-003): narrow the one `services` type import to the two methods actually used (Cause T), so the folder pair `private-network ↔ services` stops existing without moving any code
- Approved behavior or requirement IDs affected: REQ-001, REQ-002, REQ-003; UC-001 (changed), UC-002 and UC-003 (refactored, behavior preserved); AC-001, AC-002, AC-003, AC-004
- Implementation delta:
  - `autobyteus-server-ts/src/private-network/node-visibility.ts` (+7 −3): the line-1 `import type { ServerSettingsService }` and its blank line removed; a doc comment and the non-exported `type VisibilitySettings = Readonly<{ getBooleanSetting(key: string): boolean | null; setBooleanSetting(key: string, enabled: boolean): void }>`; `settings: Pick<ServerSettingsService, …>` becomes `settings: VisibilitySettings`. Commit `e846f0ec03`.
  - `autobyteus-server-ts/tests/unit/private-network/node-info.test.ts` (+48 −3): `settingsStore` can hold `null` and logs its writes; four cases added to the `NodeVisibility` describe: (a) stored `null` reads as off and the state is frozen; (b) `null` or omitted switches are not written and the change is still announced with the unchanged state; (c) a refused local switch writes nothing (not even a private switch given with it) and announces nothing; (d) the local network check is asked only when the local switch is turned on. Committed first and run against the unchanged module (IMP-04); commit `3ea53532c4`.
  - Ticket documents and evidence: `implementation-coverage-investigation.md` (`2089eccfb0`), `evidence/IMP-*.log` and `evidence/IMP-scripts/`, `follow-ups.md` FU-001 (`5152f96fcc`), and this record, `implementation-handoff.md` and `evidence/IMP-08-counts-vs-sd01.log`, `evidence/IMP-12-secret-gate.log` (the handoff commit).
- Changed files or areas: the two files above, under `autobyteus-server-ts`; nothing else under `src`, no `package.json`, docs or rule file; the composition and the settings service are unedited
- Local validation and result (details and logs in `implementation-handoff.md`, Checks Run): the unit tests in the private-network folder and the two settings tests: 112 pass and the same 2 known container failures as on the base (`private-network-resolver` NAS-08, FU-001), with the four new cases passing on both the old and the new module (IMP-04, IMP-05a); emitted JavaScript: 0 of 2378 files differ, only `node-visibility.d.ts` differs (IMP-05b); 11 mutants of `node-visibility.ts` all killed (IMP-06); 3 type-drift probes all caught at the composition or the tests (IMP-07); cycle check `83/673/77 → 83/672/76`, `306/1944/114 → 306/1943/113`, `397/2485/134 → 397/2484/133`, totals `91/226/260 → 90/225/259`, `private-network ↔ services` gone at D1–D3, 0 new, identical to the designer's SD-01 (IMP-08); typechecks: server production 0 errors, tests 848 in 275 files (baseline), web production 0 errors, tests 85 in 35 (baseline) (IMP-09); test-catalog, licensing, artifact-hygiene and secret gates pass (IMP-10, IMP-12); scope oracle passes (IMP-11)
- Next recipient or routing: `/api_e2e_engineer` (Small/Low direct route) and `/code_reviewer` (independent review required by the user's standing rule DEC-004); then delivery (DEC-005: finalize without asking; re-fetch `origin/personal` before the merge; no release, publish, version or tag)
- Remaining limitations or risks: the two NAS-08 `private-network-resolver` tests are red on the base commit in this container (FU-001, already sent to the Solution Designer); the two-server e2e and the gated mDNS integration test were not run here (API/E2E's); part of case (a) overlaps with the existing "both switches are off by default" test (the frozen state is new); `check:module-cycles --strict` on the integrated merge is delivery's
