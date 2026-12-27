# API/E2E Revision Record: configure-switches-running-98

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md`, round 1 | SR-009, ARCH-REV-007, IR-003, CRR-002 | N/A | `Fail` / 73% |
| API-REV-002 | Code Reviewer, round 2; stopped by the Solution Designer (the user changed `REQ-003` / `DEC-001`) | SR-013, ARCH-REV-011, IR-005, CRR-005 | `Fail` / 73% | stopped before its end; no result, no score |
| API-REV-003 | Code Reviewer, round 3 (CRR-006) | SR-016, SR-017, ARCH-REV-015, IR-006, CRR-006 | stopped, no score | `Pass` / 94% |

## Revision Entries

### API-REV-001 — Baseline: Configure switches the conversations of an application

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` (CRR-002 passed), validation round 1
- Triggering finding or case IDs: `N/A`
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-009, ARCH-REV-007, IR-003, CRR-002
- Why this baseline or coverage/execution revision was recorded: first completed validation result
- Coverage decisions or durable test paths changed: `SV-07` added and `SV-06` corrected in `application-agent-conversation-switch.e2e.test.ts`; phone case `MSP-98-1` added (`mobile-applications-98-cases.mjs`, run by `mobile-shell-probe.mjs`)
- Cases added, changed, removed, or rechecked: `API-01` to `API-42`; `API-08` rerun after its reuse of `IMP-01` proved wrong; `API-12` and `API-37` not run (next round)
- Commands, environment, fixture, or broader-validation delta: server suites on the built server; web app with Chrome, a paired phone, real Codex, Claude and Antigravity programs, an old-build to new-build run; the probes in `probes/api-e2e/` are the rerun scripts

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`
- Prior result and confidence (`N/A` for `API-REV-001`): `N/A`
- Current result and confidence: `Fail`, 73%
- New or remaining failure IDs:
  - `F-1` (`API-23`, `API-23b`; AC-004, REQ-007): after a model picked in a single agent's application chat, the open chat stops following the conversation
  - `F-2` (`API-32`; AC-003): a Save ends a Codex agent's background command
  - `F-3` (`API-08`; AC-016 b): a conversation nobody has spoken in gets a hand-over after a model change on AutoByteus's own runtime
- Recommended owner: Solution Designer (`Design Impact` for all three), after failure-origin review; observation `O-1` for the same owner
- Remaining risks, blocked evidence, or untested scope: no answer from the real Antigravity model (`API-37`, quota); no fresh-start build (`API-12`, waits for the fixed code); one unexplained node shutdown error seen once

### API-REV-002 — Round 2, stopped before its end: the user changed what a Save does to a working agent

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` (CRR-005 passed), validation round 2
- Triggering finding or case IDs: round 1's `F-1`, `F-2`, `F-3`
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-013, ARCH-REV-011, IR-005, CRR-005
- Why this baseline or coverage/execution revision was recorded: the Solution Designer paused the round; this keeps what ran and what it is still worth
- Coverage decisions or durable test paths changed: `SV-09` added (`166ef48ef6`); the web configuration probe fixed in two places at the user's request (`7823a81c02`, `FU-006` done)
- Cases added, changed, removed, or rechecked: `API-43` to `API-55` added (`API-52` to `API-55` after the user allowed the Grok runtime); the reused `API-08` set and round 1's journeys rerun; `API-12`, `API-53` to `API-55` not run
- Commands, environment, fixture, or broader-validation delta: Codex with a scripted model (`probes/api-e2e/codex-standin.mjs`); real Grok through `live-host.mjs --grok`; released SDK 0.7.0; a node from before the ticket

#### Prior Failure Resolution

| Prior ID | Resolution | Evidence |
| --- | --- | --- |
| `F-1` | fixed in this worktree's SDK; applications on the released SDK keep the stated gap | `API-23`, `API-23b`, `API-45` |
| `F-2` | fixed as the requirement then stood (the switch waited for the command); that requirement is now changing | `API-32`, `API-43`, `API-44` |
| `F-3` | fixed | `API-08`, `API-50`, `API-51` |

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `follow-ups.md`
- Prior result and confidence (`N/A` for `API-REV-001`): `Fail`, 73%
- Current result and confidence: none (stopped); no score
- New or remaining failure IDs: none
- Recommended owner: Solution Designer (revising requirements and design)
- Remaining risks, blocked evidence, or untested scope: everything about a working agent is to be validated afresh under the new behaviour; no fresh-start build; no Codex model answers until the account's quota returns

### API-REV-003 — A Save stops a working agent, switches it and tells it to go on

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` (CRR-006 passed), validation round 3
- Triggering finding or case IDs: `N/A`
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-016, SR-017, ARCH-REV-015, IR-006, CRR-006
- Why this baseline or coverage/execution revision was recorded: first completed result on the revised requirements
- Coverage decisions or durable test paths changed: `SV-12` and `SV-13` added to `application-agent-conversation-switch.e2e.test.ts`; `codex-usage-limit-app-server.mjs` can ignore an interrupt; phone case `MSP-86-1` corrected to `REQ-005`'s sentence (`37e6c36c23`); one exact `.gitleaks.toml` entry for a probe's made-up key (`59aaea7285`)
- Cases added, changed, removed, or rechecked: `API-56` to `API-66` added; `API-47`, `API-48` removed (`AC-018`, `AC-019` withdrawn); `API-12` run for the first time
- Commands, environment, fixture, or broader-validation delta: real Codex (scripted model), Claude Code (stand-in), Antigravity and Grok programs; web app and phone; data of the base build; a fresh-clone release build

#### Prior Failure Resolution

| Prior ID | Resolution | Evidence |
| --- | --- | --- |
| `F-1` | fixed in this worktree's SDK; applications on the released SDK keep the stated gap (`FU-009`) | `API-23`, `API-23b`, `API-45` |
| `F-2` | superseded by SR-016: a Save stops the agent, and the agent is told and goes on | `API-32`, `API-34`, `API-44` |
| `F-3` | fixed | `API-08`, `API-50`, `API-51` |

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `follow-ups.md`
- Prior result and confidence (`N/A` for `API-REV-001`): round 2 stopped, no score (round 1 `Fail`, 73%)
- Current result and confidence: `Pass`, 94%
- New or remaining failure IDs: none
- Recommended owner: Implementation Engineer (merge of `origin/personal`), by the Solution Designer's decision
- Remaining risks, blocked evidence, or untested scope: no real Codex or Claude model; no macOS, Windows or Linux ARM build; the story `§5.1` beyond `S19`; DeepSeek Harness

### API-REV-004 — Rerun after the merge of `origin/personal`

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` (CRR-007 passed), validation round 4
- Triggering finding or case IDs: `N/A`
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: IR-007, CRR-007
- Why this baseline or coverage/execution revision was recorded: rerun where the merge of autobyteus-979, -978 and -204 meets this ticket
- Coverage decisions or durable test paths changed: none durable. `live-host.mjs` `API-59` now reads the journals each hand-over names; `upgrade.mjs` starts from a build of the released version and checks the folder move
- Cases added, changed, removed, or rechecked: `API-59` and `API-39` rerun; `IMP-58` to `IMP-62` reused
- Commands, environment, fixture, or broader-validation delta: merged server build; real Codex and Claude Code programs with scripted models; data made by the release `v1.5.22-beta.1`

#### Prior Failure Resolution

| Prior ID | Resolution | Evidence |
| --- | --- | --- |
| none open | — | — |

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (Round 4 plan), `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`
- Prior result and confidence (`N/A` for `API-REV-001`): `Pass`, 94%
- Current result and confidence: `Pass`, 94%
- New or remaining failure IDs: none
- Recommended owner: Code Reviewer (proportional test-code review)
- Remaining risks, blocked evidence, or untested scope: no real Codex or Claude model; the released version built from source, not installed; no macOS, Windows or Linux ARM build; the story `§5.1` beyond `S19` (`FU-019`)

