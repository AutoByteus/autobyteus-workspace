# Requirements Document

## Document Status

- Status: `Approved` · SR: `SR-001` · Package: `agy-lost-conversation-718` · Task: `autobyteus-718` (urgent FU-007 of autobyteus-706; a product defect)
- Requested by: `/project_task_manager` · Owner: Solution Designer · Date: 2026-12-03
- Approved by: Solution Designer within the direction (user informed, 2026-12-03); baseline REQ-001..007, AC-001..009
- Supplement: autobyteus-599's approved renewal behavior (`tickets/done/` of 599: a run whose saved runtime session is gone continues on a fresh session of the same runtime and model behind the lost-session marker), unchanged here

## Problem And Desired Outcome

- Problem: with the installed `agy` 1.5.22, restoring an Antigravity run whose CLI conversation is gone fails with a generic error; the autobyteus-599 renewal never starts. agy 1.5.22 answers `--conversation <unknown id>` at once, before `init`, with `{"event":"result","result":{"conversation_id":"<id>","status":"ERROR","response":"","error":"conversation \"<id>\" not found",…}}` on stdout, `error: conversation "<id>" not found` on stderr, exit 1 (Measured, `evidence/IMP-agy-unknown-conversation-probe-706.txt`). `AgyStreamProcess` fails on any pre-`init` event with `AGY_STREAM_BEFORE_INIT` (`agy-stream-process.ts:188`), so the factory's not-found branch (`agy-agent-run-backend-factory.ts:118-124`, written for agy 1.5.14, which opened a new conversation and warned) is never reached and no `SavedRuntimeSessionMissingError` is raised (Read).
- Desired outcome: on agy 1.5.22 (and still on the older shape), a restore of a conversation the CLI no longer has raises `SavedRuntimeSessionMissingError` for exactly that conversation, so the standalone and Team-member renewals run and the person sees the 599 lost-session notice and gets an answer; any other startup refusal fails with the CLI's own reason instead of a generic code.

## Behaviors

| ID | Kind | Current | Desired | Preserved | Evidence |
| --- | --- | --- | --- | --- | --- |
| BEH-001 | System | agy 1.5.22 not-found → `AGY_STREAM_BEFORE_INIT`; no renewal | Renewal (standalone, member) with the 599 notice | 599 behavior on agy 1.5.14's shape (LS-01..LS-03) | probe; code |
| BEH-002 | System | Any pre-init `result` → generic `AGY_STREAM_BEFORE_INIT` | A pre-init `result` is a startup refusal carrying the CLI's status and reason; other pre-init event kinds stay `AGY_STREAM_BEFORE_INIT` | — | code |
| BEH-003 | System | Not-found for another ID, or a conflict without the warning | Still a failure (conflict), never a renewal | 599 AC-003 (LS-03) | code |

## Scope Guardrail

- In scope: UC-001 renewal on agy 1.5.22 (standalone, member); UC-002 startup refusals report the CLI's reason; UC-003 tests (unit, scripted, live); UC-004 the answers asked (what the person sees before/after; other pre-init drift listed); release-note line.
- Out of scope: other runtimes' renewal; the renewal mechanism itself (599); AGY versions' feature work; 706's other tests.
- Non-goals: a minimum agy version gate.
- Preserved: 599 LS-01..LS-03 on the older shape; BEH-003.
- Prerequisites: none. Base: autobyteus-706's held branch (`agy-restore-live` and the shared live model are there); merges after 706.

## Requirements

| ID | Requirement | BEH | Priority |
| --- | --- | --- | --- |
| REQ-001 | A restore whose CLI answers that exactly the restored conversation is not found raises `SavedRuntimeSessionMissingError(antigravity_cli, <that id>)`, for agy 1.5.22's pre-init result and for agy 1.5.14's warning-and-new-conversation shape | BEH-001 | Must |
| REQ-002 | The standalone and Team-member renewals then run as 599 defined: a fresh session of the same runtime and model, the lost-session notice, the message answered, the renewed session restored after a server restart | BEH-001 | Must |
| REQ-003 | A pre-init `result` fails the start as a startup refusal that carries the CLI's status and `error` text (shown in the error the person sees); any other pre-init event kind stays `AGY_STREAM_BEFORE_INIT` | BEH-002 | Must |
| REQ-004 | A not-found for a different conversation ID, or a different conversation without the not-found signal, stays a failure (no renewal) | BEH-003 | Must |
| REQ-005 | Red first: unit and scripted cases fail on the base before the fix | — | Must |
| REQ-006 | Live once on the installed agy: `agy-restore-live`'s last step expects `SavedRuntimeSessionMissingError` for its unknown ID (green on the shared model), and one server-level live renewal (an AGY case in `lost-session-renewal-live`) | BEH-001 | Must |
| REQ-007 | The answers: what the person sees today and after (the run's error text vs the 599 notice), for standalone and member; other CLI-version drift of this kind in the AGY backend (events or refusals that now arrive before `init`), listed from cheap probes without inference; a plain release-note line | — | Must |

## Acceptance Criteria

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | REQ-001, 005 | Unit: the factory maps a 1.5.22 refusal for the restored ID to `SavedRuntimeSessionMissingError`; red on base | Unit |
| AC-002 | REQ-003, 005 | Unit: a pre-init `result` → startup refusal with the CLI's reason; another pre-init event → `AGY_STREAM_BEFORE_INIT` | Unit |
| AC-003 | REQ-004 | Unit: not-found for another ID → failure, not a renewal | Unit |
| AC-004 | REQ-002, 005 | Scripted built server, agy 1.5.22 shape: standalone and member renewed behind the notice (like LS-01, LS-02); red on base | Scripted e2e |
| AC-005 | REQ-001 (preserved) | LS-01..LS-03 on the 1.5.14 shape still green | Scripted e2e |
| AC-006 | REQ-006 | `agy-restore-live` green with `AGY_LIVE=1` on the shared model (its last step expects the missing-session error) | Live |
| AC-007 | REQ-006 | One live server-level AGY renewal: era 1 answers; its conversation is unknown to the CLI; the next message is answered behind the notice | Live |
| AC-008 | REQ-007 | Handoff: before/after text, member path, drift list | Report |
| AC-009 | all | Server typecheck at baseline; existing AGY unit suites green | Commands |

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Keep agy 1.5.14's shape? | Yes. The product has no minimum agy version and already detects CLI features by version (`antigravity-cli-capability.ts:126-131`); users and Docker nodes may run either CLI. This is an external dependency's behavior, not compatibility between our own software versions (DESIGN.md rule 9) | Solution Designer | Decided |
| DEC-002 | Map only "not found", or every pre-init result? | Every pre-init `result` becomes a startup refusal with the CLI's reason (one rule in the stream owner: the CLI refused before starting); only the factory, which knows the restored ID, decides that a refusal for exactly that ID is a missing session. A person then sees the CLI's reason for any refusal instead of a generic code | Solution Designer | Decided |
| DEC-003 | How is a lost conversation made live without touching the user's `agy` folder? | The CLI answers an ID it never had exactly as one it lost (probe), and deleting a conversation would write into the user's real `~/.gemini/antigravity-cli`. So: `agy-restore-live` restores a never-used ID (as it already does); the server-level live case replaces its own run's saved conversation ID with a never-used one in the test-owned data root after era 1 (no public API can lose a CLI conversation), stated in the header | Solution Designer | Decided |
| DEC-004 | Live runs | Two (restore-live, one renewal), each adds conversations to the user's agy history (stated); only outside the release's pre-tag smoke (PM), load ≤ 40, one at a time | PM / Solution Designer | Decided |

## Release-note line (draft)

"Antigravity: a run whose saved Antigravity conversation is gone (for example after the CLI's history was cleared) continues again in a fresh session, as it did before Antigravity CLI 1.5.22; you see the usual note that the earlier session was no longer available."
