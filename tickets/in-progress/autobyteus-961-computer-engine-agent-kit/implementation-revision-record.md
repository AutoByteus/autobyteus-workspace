# Implementation Revision Record

The current code and `implementation-handoff.md` are authoritative. This record locates the baseline and later deltas.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-003 (Pass) | N/A | `Initial Baseline` | `SR-006`, `SR-007`, `ARCH-REV-003` | Ready for source review |
| IR-002 | Delivery Engineer, `release-deployment-report.md`, DR-001 (Blocked); Solution Designer's added base commit | N/A (six merge conflicts) | `Local Fix` | `DR-001`, `CRR-002`, `API-REV-001` | Merged; ready for source review |

## Revision Entries

### IR-001 — The computer tools and their skill move into the Computer Engine extension

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md`, round 3, Pass.
- Triggering finding IDs: N/A
- Classification: Initial Baseline
- Prior authoritative result: `N/A`
- Current authoritative result: implemented as designed, in three repositories; ready for source review.
- Related solution revision IDs: `SR-006` (reviewed design), `SR-007` (decided during implementation: how the native runtime hands on an answer that repeats its `structuredContent`)
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: initial implementation handoff.
- Approved behavior or requirement IDs affected: UC-001 to UC-010.
- Implementation delta: extension contract 10 with `ctx.computers`; applications' agents get the Computer Engine's kit and no other; the five tools and the skill move to the extension (2.0.0); AutoByteus's computer tool modules, their MCP provider and the process binding are removed; the native runtime hands on a repeated answer once; Agent Package Creator and the Computer Desk sample tick the engine.
- Changed files or areas: see "Key Files Or Areas" in the handoff.
- Local validation and result: see "Checks Run" in the handoff.
- Next recipient or routing: Code Reviewer (Large / High).
- Remaining limitations or risks: see "Known Risks" and "API / E2E / Executable Coverage" in the handoff.

### IR-002 — `personal` merged into the server branch

- Triggering role, report path, and round: Delivery Engineer, `release-deployment-report.md`, DR-001; the Solution Designer then asked for `3fb004b0a4` (autobyteus-97), which landed during the merge.
- Triggering finding IDs: N/A (merge conflicts)
- Classification: Local Fix
- Prior authoritative result: validated on `a59c485884` (`CRR-001`, `API-REV-001` Pass); delivery `Blocked` at the merge.
- Current authoritative result: `personal` `3fb004b0a4` is merged (`474f4fbf20`, `bef6cb0365`); the rerun plan passes on `bef6cb0365`, with one gated live Codex case red as it is on `personal` (autobyteus-834 `FU-834-05`). Ready for source review.
- Related solution revision IDs: `SR-006`, `SR-007` (`SR-008`, `SR-009`: evidence and release only)
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review revision IDs: `CRR-001`, `CRR-002`
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: `DR-001`
- Why this baseline or implementation revision is recorded: the merge needed source and test conflicts resolved by hand.
- Approved behavior or requirement IDs affected: none changed; AC-006 rests on the run's kind that both bootstrappers keep passing.
- Implementation delta: merge `474f4fbf20` (`origin/personal` `611f31392b`) and merge `bef6cb0365` (`3fb004b0a4`). By hand: both bootstrappers, the imports of `process-run-supervisor.ts`, one comment in `extensions-composition.ts`, the composer test, and the number of the ticket's design case (now 84).
- Changed files or areas: the six conflicted files; no other ticket file was edited.
- Local validation and result: see "Base merge (IR-002)" in the handoff.
- Next recipient or routing: Code Reviewer (Large / High, delivery's Local Fix).
- Remaining limitations or risks: see "Base merge (IR-002)" in the handoff.
