# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, `design-review-report.md`, round 3 (Pass) | `N/A` | `Design Impact` | `SR-004`, `ARCH-REV-003` | Steps 1 to 3 built; step 4 blocked; returned to the Solution Designer |
| IR-002 | Architecture reviewer, `design-review-report.md`, round 5 (Pass on SR-006) | `IMP-DI1`, `AR-008` | `Initial implementation completed after Design Impact` | `SR-005`, `SR-006`, `ARCH-REV-005` | Implementation complete; to source review |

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

### IR-002 — Grok end rule of SR-006, documentation and final checks

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, round 5 (Pass on SR-006).
- Triggering finding IDs: `IMP-DI1` (answered by SR-005), `AR-008` (answered by SR-006).
- Classification: completion of the initial implementation.
- Prior authoritative result: `Design Impact` (IR-001).
- Current authoritative result: implementation complete. See `implementation-handoff.md`.
- Related solution revision IDs: `SR-003`, `SR-005`, `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-004`, `ARCH-REV-005`
- Related code-review / API/E2E / delivery revision IDs: `N/A`
- Why this revision is recorded: the rule that blocked step 4 changed, and step 4, step 5 and the final checks are now done.
- Approved behavior or requirement IDs affected: `REQ-007`, `AC-009`, `UC-012`, `UC-009` on Grok; the self-started turns of autobyteus-882 and 884 are preserved.
- Implementation delta:
  - `prompt_running` says only whether Grok or the client started the prompt; `prompt_completed` carries `mayBeResentMessage` for a `remote-turn-` end.
  - `AcpTurnPrompts` keeps every prompt Grok starts in the turn while it expects a message, and counts a message settled as run-next down on such an end.
  - A `remote-turn-` queue announcement gives no note.
  - Documentation of step 5.
- Changed files or areas: commits `85252b39df`, `b56858ce7e`, `674ce66e19`, `d6b036befd`.
- Local validation and result: the final checks `IMP-09` to `IMP-17` and the real-CLI probe `IMP-08` pass, apart from one core unit case that is red on the base (`FU-004`). Three timing failures were the machine sleeping and one E2E setup failure was a vault shared between two files (`FU-005`); those cases pass when the machine stays awake and the files run apart. Details in `implementation-handoff.md`, "Checks Run".
- Module-cycle disposition: the check passes (no new reciprocal folder pair) with one "review" line: the existing server cyclic group grows from 430 to 433 files. The three are this ticket's new files (`acp-running-turn-delivery.ts`, `claude-command-backgrounding.ts`, `grok-build-running-turn-messages.ts`), which join as their neighbors do. The design review predicted the two ACP and Grok files (432); the third is Claude's, added the same way. No new break.
- Next recipient or routing: Code Reviewer.
- Remaining limitations or risks: no app, live Claude or AutoByteus, or WSL check; see "Known Risks" in the handoff.
