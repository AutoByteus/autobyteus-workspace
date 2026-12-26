# Implementation Revision Record

The current code and `implementation-handoff.md` are authoritative. This record locates the baseline and later deltas.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-003 (Pass) | N/A | `Initial Baseline` | `SR-006`, `SR-007`, `ARCH-REV-003` | Ready for source review |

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
