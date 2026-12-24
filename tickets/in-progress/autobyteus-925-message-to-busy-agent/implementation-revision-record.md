# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, `design-review-report.md`, round 3 (Pass) | `N/A` | `Design Impact` | `SR-004`, `ARCH-REV-003` | Steps 1 to 3 built; step 4 blocked; returned to the Solution Designer |

## Revision Entries

### IR-001 — Initial implementation; Grok's `remote-turn-` rule does not hold

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, round 3.
- Triggering finding IDs: `N/A`
- Classification: `Design Impact`
- Prior authoritative result: `N/A`
- Current authoritative result: not implementation-complete. See "The Design Impact" in `implementation-handoff.md`.
- Related solution revision IDs: `SR-003`, `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review / API/E2E / delivery revision IDs: `N/A`
- Why this revision is recorded: initial baseline. Building step 4 showed that Grok announces its own wake-ups with the same `remote-turn-` prefix the design reads as a resent message.
- Approved behavior or requirement IDs affected by the finding: `UC-012`, `UC-009` (Grok), `REQ-007`, `AC-009`; the existing Grok self-started turns (autobyteus-882, 884).
- Implementation delta: shared admission and watch; native and Claude command moves; ACP delivery and Grok profile as work in progress.
- Changed files or areas: commits `eafb854c66`, `1dd9f87b4b`, `9e0aa1e199`, `154fdaca48`, `cb8285c01a` on top of `ef0fee9692`.
- Local validation and result: steps 1 to 3 pass their focused tests; at `cb8285c01a` 13 of 22 Grok replay tests fail and 9 test-file type errors wait for the design (`evidence/IMP-DI1-grok-remote-turn-ids.log`).
- Next recipient or routing: Solution Designer.
- Remaining limitations or risks: step 4 tests, docs (step 5) and all final checks are open. No live, app or WSL check.
