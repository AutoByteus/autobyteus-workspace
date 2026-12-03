# Design Review Report — autobyteus-22 (small follow-ups batch)

## Review Round Meta

- Upstream Requirements Doc: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups/tickets/in-progress/autobyteus-22-small-follow-ups/requirements-doc.md` (SR-002)
- Upstream Investigation Notes: `…/investigation-notes.md` (adds E-A3, E-B8..E-B11)
- Upstream Solution Revision Record: `…/solution-revision-record.md` (SR-002 entry)
- Reviewed Design Spec: `…/design-spec.md` (SR-002, commit `4d3bc3d9b9`)
- Supplemental Task Artifacts Reviewed: `…/evidence/` (SD-B1..B5, SD-C1, SD-E1..E4; SD-B5 is new), `…/follow-ups.md` (FU-001..FU-003), `…/handoff-SR-002.md`
- Relevant Solution Revision IDs: `SR-001`, `SR-002`
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: `2`
- Trigger: SR-002, the Solution Designer's revision after ARCH-REV-001 (Fail, AR-001..AR-007).
- Prior Review Round Reviewed: `1` (ARCH-REV-001)
- Latest Authoritative Round: `2`
- Current-State Evidence Basis: worktree `fix/autobyteus-22-small-follow-ups` at `4d3bc3d9b9` (base `origin/personal` `4a8c53c0f4`).
  - Round 1's code reads still hold; the source code has not changed since `d7511d8b44`.
  - This round also opened `codex-thread-lifecycle-event-converter.ts` L50–100, `codex-thread-release-scope.ts`, `codex-thread-startup-gate.ts`, `codex-app-server-client.ts` L223–241 (request timeout), `configured-agent-execution-support.ts` L37–42, `configured-agent-execution-handle.ts` L175–190 and L345–365, `claude-session.ts` L490–505, `claude-turn-tracker.ts` L11–16 and L99, `claude-session-event-converter.ts` L96–102, and `claude-session-content-block-processor.ts`. Evidence: SD-B5 (probe and log).

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`. Both unchanged and still justified: A changes which setting names count as secrets, and B changes how four runtime backends handle turns and run starts.
- Independent Architecture Review required by the classification: `Yes`.
- Classification evidence or correction required: none.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`.
- Approved requirements / intended behavior understood: Yes. SR-002 refines BEH-A1, BEH-B4, REQ-B4 and AC-B5 and adds DEC-008. The Solution Designer approved these within the direction and the user was informed. DEC-008 (a) is the in-scope option that ARCH-REV-001 AR-003 offered. It adds no new product behavior beyond diagnostic text placement, so no separate user approval is needed for review.
- Relevant existing behavior and evidence confirmed: Yes.
  - E-A3 matches `server-settings-service.ts` L314–321 and `provider-relay-settings.ts` L53–77.
  - E-B8: SD-B5 shows signed-out agy started with the server's argv. It refuses at +0 s before `init`, with no URL. The 60 s prompt was `-p` only.
  - E-B9 matches `describeActivationFailure` (L37–42) and the two handle paths.
  - E-B10 matches the handler, the turn converter L72–81, `markTurnFailed`/`interrupt`, and lifecycle converter L82–96.
  - E-B11 matches the content-block processor.
- Scope guardrail confirmed: Yes. D.3 stays out of this round (DEC-005). FU-003 records the pre-existing PEER/RELAYS checks outside this ticket.
- Every prospective blocking `Design Impact` finding is traceable: N/A (no open blocking finding).
- Statements about existing code the design relies on, checked at their cited lines: all correct. Two details:
  - The lifecycle converter treats a turn-scoped terminal ERROR as the turn's end (L58–80): it closes the turn's compactions and reasoning blocks.
  - `markTurnFailed` clears `activeTurnId`. The release scope (`release()`) therefore completes without waiting for the dropped `turn/completed`, and `interrupt` is bounded by the client request timeout.

| Behavior ID | Kind | Design Alignment | Trigger / Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-A1 | User | Pass | Pass | Pass (S-A: registered normalizers owned by the relay module) | Confirmed | — |
| BEH-B1 | User | Pass | Pass | Pass (S-B1 in call order; three producers dropped) | Confirmed | — |
| BEH-B2 | User | Pass | Pass | Pass (no-credential predicate; details passed through) | Confirmed | — |
| BEH-B3 | User | Pass | Pass | Pass (start-failure path walked in 3 forms) | Confirmed | — |
| BEH-B4 | User | Pass | Pass (SD-B5) | Pass (factory maps the refusal; no process change) | Confirmed | — |
| BEH-C1 | Operational | Pass | Pass | Pass (`setImmediate` + `Date.now()` bound under the fake clock) | Confirmed | — |
| BEH-C2 | Operational | Pass | Pass | Pass | Confirmed | — |
| BEH-D1 | User | Pass | Pass | Pass | Confirmed (carried from ARCH-REV-001) | — |
| BEH-D2 | User | Pass | Pass | Pass | Confirmed (carried from ARCH-REV-001) | — |
| BEH-D3 | User | N/A this round (DEC-005) | — | — | Not reviewed | a later SR |
| BEH-E1 | Operational | Pass | Pass | Pass | Confirmed (carried from ARCH-REV-001) | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear? | Linked? | Internally Complete? | Consistent? | Status / Approval Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-B1..B4` | Pass | Pass | Pass | Pass | Pass | — |
| `evidence/SD-B5-*` (new) | Pass | Pass (E-B8, BEH-B4, S-B4) | Pass (stdout and stderr separate, server argv) | Pass | Pass | — |
| `evidence/SD-C1`, `SD-E*` | Pass | Pass | Pass | Pass | Pass | — |
| `follow-ups.md` (FU-001..003) | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | — |
| Root-cause classification evidence-backed | Pass | A Missing Invariant (now including the save-time owner); B Duplicated Policy | — |
| Refactor decision explicit | Pass | the rule moves out of `server-settings-service.ts`; the timed startup wait moves to `codex-thread-startup-gate.ts` so `codex-thread.ts` shrinks | — |
| Refactor reflected in concrete sections | Pass | file mapping, Interface Boundary Mapping (`awaitCodexThreadStartupReady`) | — |

## Data Contract Verdict

| Record / Message | Field Meaning / Writer / Reader? | Identities / Lifecycle? | Flows Walked With Examples? | Checked Against Real Dependencies? | Layers Follow Without Mappings? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Run `ERROR` (Codex, Claude) with `code: RUNTIME_NOT_SIGNED_IN` and `details` | Pass (writers `CodexSignInFailure`, `buildClaudeTurnTerminalErrorEvent`; reader `ErrorSegment`; `details` is already an `exactKeys` member) | Pass | Pass | Pass (SD-B1, SD-B2) | Pass (a one-line `details` pass-through in each converter) | Pass |
| Start failure (Grok, Antigravity): message only, DEC-008 | Pass (`RuntimeNotSignedInStartError` has no `code`, so `describeActivationFailure` returns the message unchanged, L41) | Pass | Pass (standalone, team member, delegated; two examples) | Pass (SD-B4, SD-B5) | Pass | Pass |
| Setting names / relay values (A) | Pass (normalizers' outputs are stored as today) | N/A | Pass (S-A; AC-A1 cases `codex`, `yes`) | Pass (E-A3) | Pass | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Owner? | Naming? | One Owner Per Node, In Call Order? | Off-Spine Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-A | save a setting | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| S-B1 | Codex 401 | Pass | Pass | Pass (`CodexThread` owns the state holder; `CodexSignInFailure` drives) | Pass | Pass: `reported(T)` is recorded synchronously before `await interrupt(T)`, so a `turn/completed` that arrives during the interrupt is dropped and `markTurnFailed(T)` still finds T active. A turn that ends before the reading → `passed`. An interrupt failure is logged and the sequence continues. | Pass | Pass |
| S-B2 | Claude no-credential | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| S-B3 | Grok start | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| S-B4 | agy start | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| S-D2, S-E | — | Pass | Pass | N/A | Pass | Pass | Pass | Pass (carried from ARCH-REV-001) |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `server-setting-secret-names.ts` | Pass | Pass | Pass | Pass | exemptions are imported constants |
| `provider-relay-settings.ts` (save-time and startup checks) | Pass | Pass | Pass | Pass | one shared `unknownLoginTokenRuntimeMessage` |
| `CodexThread` / `CodexSignInFailure` | Pass | Pass | Pass | Pass | the emitter closure is given at construction; `emitLocalDerivedEvent` stays private |
| `runtime-not-signed-in-error.ts` | Pass | Pass | Pass | Pass | |
| `antigravity-cli-capability.ts` matcher | Pass | Pass | Pass | Pass | one matcher for `agy models` and the start refusal |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Clear? | Forbidden Explicit? | Coherent? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| backends → domain error owner (domain → `errors.ts` only) | Pass | Pass | Pass | Pass | |
| `services/server-setting-secret-names.ts` → `credential-proxy/provider-relays/provider-relay-settings.ts` | Pass | Pass | Pass | Pass | an existing direction |
| `CodexSignInFailure` ↔ `CodexThread` | Pass | Pass | Pass | Pass | The back reference is the same shape the notification handler already uses. The sequence has one driver, and the thread supplies only mechanisms (`interrupt`, `markTurnFailed`) and a notification emitter. |

Collaborators come from construction, with no new lookup and no silent fallback: `Pass`.

## Interface Boundary Verdict

| Interface | Subject Clear? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `normalizeLoginTokenRuntimesForPersistence`, `normalizeLoginTokensForPersistence` | Pass | Pass | Pass | Low | Pass |
| `isSensitiveSettingName`, `ACTIVE_CONTEXT_TOKENS_OVERRIDE_KEY` | Pass | Pass | Pass | Low | Pass |
| `runtimeNotSignedInText`, `RuntimeNotSignedInStartError` | Pass | Pass | Pass | Low | Pass |
| `CodexSignInFailure` (`observeUnauthorized`, `isReported`, `isChecking`) | Pass | Pass | Pass (turn ID) | Low | Pass |
| `readCodexAccountSignIn`, `isCodexUnauthorizedError` | Pass | Pass | Pass | Low | Pass |
| `isClaudeNoCredential`, `buildClaudeTurnTerminalErrorEvent(turnId, failure)` | Pass | Pass | Pass | Low | Pass |
| `isSignInRequired?`, `isAgySignInRefusal` | Pass | Pass | Pass | Low | Pass |
| `awaitCodexThreadStartupReady(gate, runId)` | Pass | Pass | Pass | Low | Pass (moves code into the gate's own module; not a wrapper) |
| `recognizeNodeKind({…, thisComputerAddresses})` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`.

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked? | Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| relay value check | Pass | Pass (`normalizeForPersistence` mechanism; precedent `model-routing-settings.ts` L79–82) | N/A | Pass | |
| start-failure display | Pass | Pass (existing path, unchanged) | N/A | Pass | |
| everything else | Pass | Pass | Pass | Pass | carried from ARCH-REV-001 |

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation Clear? | Decision Sound? | Supports Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| settings / relay settings | Pass | Pass | Pass | Pass | |
| agent-execution backends | Pass | Pass | Pass | Pass | each runtime and each start-failure form traced |
| web, isolated launch | Pass | Pass | Pass | Pass | carried |

## Reusable Owned Structures Verdict

| Structure / Logic | Evaluated? | Shared File Sound? | Ownership Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| not-signed-in text; `account/read` interpretation; agy matcher; relay runtime rule and message; Claude no-credential predicate; exemption constants | Pass | Pass | Pass | Pass | AR-006 resolved |

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field? | Redundancy Removed? | Overlap Controlled? | Core Vs Variant? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ClaudeTurnFailure` + optional `details` | Pass | Pass | Pass | N/A | Pass | readers listed (session, compaction tracker: code only) |
| `runtimeNotSignedIn` text / start error | Pass | Pass | Pass | N/A | Pass | |

Derived consumers listed with a decision for each: `Pass`. One vocabulary: `Pass`.

## File Responsibility Mapping Verdict

| File | Singular? | Matches Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `codex-sign-in-failure.ts` (new) | Pass | Pass | N/A | Pass | |
| `codex-thread.ts` (561) | Pass | Pass | N/A | Pass | net shrink: the timed wait moves to the gate module |
| `codex-thread-startup-gate.ts` | Pass | Pass | N/A | Pass | the wait times the gate's own promise |
| `claude-session.ts` (525) | Pass | Pass | N/A | Pass | same line count |
| `claude-session-event-converter.ts` (490 → 491) | Pass | Pass | N/A | Pass | stays under 500 |
| `server-settings-service.ts` (539) | Pass | Pass | N/A | Pass | net shrink |
| others | Pass | Pass | N/A | Pass | |

## Subsystem / Folder / File Placement Verdict

| Path | Placement Clear? | Folder Matches? | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| all files in existing folders | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| inline sensitive rule and constant | Pass | Pass | Pass | Pass | |
| timed wait body in `codex-thread.ts` | Pass | Pass | Pass | Pass | |
| counted waits in the watcher test (50/20/200 turns) | Pass | Pass (`until` with `setImmediate` and a `Date.now()` bound) | Pass | Pass | |
| no-login codes (`CLAUDE_RUNTIME_AUTHENTICATION_FAILED`, `AGY_STARTUP_REFUSED: authentication…`, `Grok Build: Authentication required…`) | Pass | Pass | Pass | Pass | other failures keep their codes |
| SR-001's planned `AgyStreamProcess` change | Pass | N/A (dropped, SD-B5) | Pass | Pass | |

## Legacy / Backward-Compatibility Verdict

| Area | Legacy Retention? | Clean-Cut Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| all items | No | Pass | Pass | |

## Persisted-Data Transition Verdict (When Applicable)

| Area | Decision | Evidence? | Proportionate? | Migration Safety? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| node `.env` settings (A) | Not Affected | Pass | Pass | N/A | Pass | The save-time checks apply to new writes only. The startup reader is unchanged; `relayLoginTokensEnabled` still reads `true` case-insensitively. |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic? | Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| commits 1–6 (one per item; D.3 later) | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present? | Bad Shape? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| run ERROR example | Yes | Pass | Pass | Pass | |
| start-failure examples (Grok, Antigravity) | Yes | Pass | Pass ("RUNTIME_NOT_SIGNED_IN: …" prefix avoided) | Pass | |
| S-B1 producer table | Yes | Pass | N/A | Pass | |
| C wait shape in the fake-timer block | Yes | Pass | Pass (`vi.waitFor` excluded and why) | Pass | |
| D.1 text, E doc outline | Yes | Pass | N/A | Pass | carried |

## Material Premise Validation (Only When Needed)

### P-001 — Codex ends the turn itself as `failed` after the interrupt was requested

- Status this round: no longer material. Under S-B1, both `turn/completed` outcomes (`failed` → `CODEX_TURN_FAILED`, `interrupted` → TURN_INTERRUPTED) are dropped for a reported turn by the handler. The handler sees `reported(T)` because it is recorded before the interrupt is sent. Whichever answer Codex gives, the user sees one error. Reachability stays `Unclear`, and the design no longer depends on it.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

None open. All seven ARCH-REV-001 findings are resolved; see the prior-finding table in ARCH-REV-002.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 10 | — (AR-004 resolved) |
| 2 | Data Contract And Persisted-Data Transition | 10 | — (AR-003 resolved) |
| 3 | Data-Flow Spine Inventory and Clarity | 10 | — (AR-002 resolved) |
| 4 | Ownership Clarity and Boundary Encapsulation | 10 | — (AR-001 resolved) |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — (AR-006 resolved) |
| 7 | Separation of Concerns and File Placement | 10 | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 10 | — (AR-005, AR-007 resolved) |

- Overall: `10/10`.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation engineer (primary). Informational notice to the Solution Designer.

## Residual Risks

- E: `CHROME_DEVEL_SANDBOX` also reaches the embedded server's children in isolated instances. This is harmless and contributor-only.
- Codex `codexErrorInfo` shape and agy wording may change on upgrades. These are covered by recorded-payload tests. An unrecognised agy wording keeps today's `AGY_STARTUP_REFUSED`.
- The agy matcher treats "authentication failed or timed out" as not signed in. SD-B5 shows this is agy's own signed-out answer with the server argv, so it meets REQ-B2.
- A signed-in Codex with a transient 401 hides its retry notices while `account/read` runs (about 100 ms). Accepted in Key Tradeoffs; REQ-B2 permits it.
- D.3 is unreviewed and waits for DEC-005. The merge hold and the Mac conditions CON-001..005 still apply.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10/10`; no category below 9.
- Notes: ready for implementation of A, B, C, D.1, D.2 and E. Not D.3.
