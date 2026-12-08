# Code Review Report: Computers for applications (autobyteus-752)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements / investigation / solution record / design reviewed as context: `requirements-doc.md` (SR-001, approved), `investigation-notes.md`, `solution-revision-record.md` (SR-003), `design-spec.md` (SR-003), read in full
- Supplemental artifacts: `prototype/`, `follow-ups.md` (FU-752-01..03)
- Design review: `design-review-report.md` (ARCH-REV-002 Pass), `architecture-review-revision-record.md`
- Implementation: `implementation-handoff.md`, `implementation-revision-record.md` (IR-001)
- Code Review Revision Record: `code-review-revision-record.md`; Current: `CRR-001`; Round 1; Review Scope: `Full Review`
- Trigger: `/implementation_engineer` IR-001. Code `c92cc8895d`, `aca4dc3851`, `3457dcf130`; docs `889178f709`; base `origin/personal` `7d7e6b621d`. Clean worktree (only untracked `*/dist`); commits read with `git show`/`git diff`.

## Round 2 — Targeted Delta Review of IR-002 (CRR-002)

- Scope: `git diff e6c968badf 623b7706bb`: three removed type-import lines in `application-backend-host.ts` and `models.ts`, nothing else.
- **CR-001 resolved.** The three unused imports are gone. IMP-12 shows the typecheck at baseline, and the unused-code check reports nothing for the two files. No behavior changed, so CRR-001's evidence stands for everything else.
- Cleanup Completeness 9.0 → 9.4; average 9.4, every category ≥ 9.2.
- Result: **Pass**.

## Routing Classification Review

- `Large` / `High`, route Implementation Review, independent review required: `Yes`. Confirmed: new public SDK contracts, a page reaching a computer screen, a backend removing computers, a lifecycle rule across five removal triggers.

## Review Scope

- Changed implementation reviewed: every changed source file of the server (`computers/` manager, lifecycle, inputs, refusal; `application-computers/`; page REST and WS routes; shared close codes; permissions; engine capability, protocol, client, worker bridge, context factory, handler maps; ingress; run control; catalog transition; platform runtime build and contracts; Studio and standalone compositions; standalone REST), the shared contracts, the frontend SDK (base URLs, computers client, screen session, screen entry, client and transport changes), the backend SDK re-exports, the demo `applications/computer-desk/`, and the developer docs' Computers section.
- Exclusions: none.

## Upstream Behavior And Production-Path Basis Confirmation

- Basis: `Confirmed`. Every design spine and the lifecycle rule traced to code:

| Item | Code |
| --- | --- |
| DS-001 page list | `application-page-computers.ts:28-38` (inside the page plugin, after the token hook; `awaitReady`) → `StudioApplicationComputerService.list` (`owned` = `listComputers` × `ownerOf`) |
| DS-002 page screen | `application-page-computer-desktop.ts:38-75`: gate → token hook → query (`mode` + token only) → `desktopOf` (owner check, then `desktopTarget` ready only) → shared `DesktopViewers.admit` → `DesktopStream` with shared closes; `onInput` → `noteControlInput` |
| DS-003/004 events | Manager announces inside the serialized step (`updateStarting:514-523`, `removeClaimed:479-482`) → relay (`application-computer-event-relay.ts`: startup gate, `ownerOf`, reported reasons only, member display name, `appendComputerEvent`) |
| DS-005 backend | worker context `computers.list/remove` → IPC `capability: "computers"` → handler binds `applicationId` (`…context-capability-handler.ts:96-103`) → service; `ApplicationComputersError` code carried both ways (engine client, worker bridge) |
| DS-006 Stop | `application-run-control-service.ts`: bindings end, then `removeAll(app, "application_stopped")`, failures into `lastFailure`, then worker stop |
| DS-007 package removal | `forgetGoneApplications`: `removeAll(app, "application_removed")`, logged |
| DS-008 standalone | `StandaloneApplicationComputerService` refuses; `/_autobyteus/computers` → 409 via the shared `sendApplicationComputerList`; `{kind: "standalone"}` passed |
| DS-009 start order | `computer-composition.ts` no longer starts the sweeps; `build-studio-server.ts:321-322` calls `computers.manager.start()` after the runtime (relay subscribed in `buildApplicationPlatformRuntime`) |
| AR-001 lifecycle | `claimRemoval` (CAS `starting\|ready → removing`, loser gets `null`), `removeClaimed` (announces iff claimed `ready`), `updateStarting` (CAS from `starting`, ready announced in the same step), `create`'s failure path (claims `start_failed`, else `COMPUTER_REMOVED_WHILE_STARTING`), start sweep (`leftRemoving`, announces only persisted `ready`) |
| O-12 / O-13 | `computer-desktop-closes.ts` shared by both routes; `listForRun` filters `listComputers` |
| C3 URLs | `application-page-base-urls.ts` from `backendBaseUrl` / `agentCommunicationWebSocketBaseUrl`; no bootstrap key |
| Permissions | `/rest/application-pages/:applicationId/:pageToken/computers` owner action (route pattern); the WS route is not a phone WebSocket route → owner |

## Supported Product Scenario And Reachability Gate (Mandatory)

SCN-001..010 from the approved requirements (Supported Normal; SCN-003 Supported Explicit Edge, security). Use for every candidate below.

### Candidate Finding And Mechanism Gate

| ID | Observation | Scenario / contract | Path / consequence | Evidence | Disposition | Reason |
| --- | --- | --- | --- | --- | --- | --- |
| C-01 | Unused type imports remain in two files this change edits: `application-engine/worker/application-backend-host.ts:11` `ApplicationWorkerContextCapabilityInput` and `:21` `ApplicationWorkerNotificationParams`; `application-orchestration/domain/models.ts:3` `ApplicationExecutionProducer` (pre-existing at base, files touched here) | Principle 7 (dead code in touched files is this ticket's) | Dead imports | `tsc --noUnusedLocals --noUnusedParameters --rootDir ..` filtered to changed files: only these three (semantic errors present, so the check ran) | Promote → CR-001 | Team rule; the handoff says touched-file dead code was removed |
| C-02 | Put-back on a failed removal of a `ready` computer (implementation decision) | AR-001, REQ-006, REQ-010 (Stop's Try again) | Without it a failed `docker rm` leaves `removing` invisible and unretriable until node start | `removeClaimed:470-477`; test "puts the ready record back … announces once" | Reject as finding; decision holds | Keeps "ready ⇔ announced" and makes destroy, idle and Try again retry; a `starting` claim is not put back (never visible as ready) |
| C-03 | A crash or quit during a removal (between the claim's `removing` write and the record's deletion) of a `ready` computer: the start sweep claims it `leftRemoving` with state `removing` and announces nothing, so the backend never gets `COMPUTER_REMOVED` for a computer it saw ready | QR-004 | Seconds-wide window (one `docker rm`) during an interrupted execution | `sweepAtStart:331-337`, `removeClaimed:471` | Reject (no mechanism) | Interrupted execution in a seconds-wide window; fixing it needs a persisted field, which the design forbids (escalation trigger). The backend can reconcile with `list()` (REQ-008). Noted as a residual risk; the design's "a ready with no removed cannot happen" holds except in this window |
| C-04 | Two removers of one computer while a put-back is pending (destroy during Stop's failing `docker rm`): the loser returns as if removed | — | Contradictory concurrent actions | `remove:235-238` | Reject | Two individually supported actions do not make a supported concurrent workflow (Principle 6) |
| C-05 | Run lookup rows exist before an application run's first turn | REQ-001 | `persist` writes lookups right after `createAgentRun`, and `initialInput` is posted after the binding (`application-orchestration-host-service.ts:232-239`) | code | Reject (no gap) | A computer created on the first turn is owned |
| C-06 | The public skill `autobyteus-computers` (skills repo) lists the refusal codes and lacks `COMPUTER_REMOVED_WHILE_STARTING` | design: "listed wherever the 739 refusal codes are listed" | Doc drift in another repository | skill refusal table (739 review) | Reject as source finding; doc line | Delivery's doc sync (skills PR) |
| C-07 | `computer-manager.ts` 495 effective lines after moving input resolution to `computer-inputs.ts`; `studio-application-services.ts` moved out of `build-studio-server.ts` (500 → 436) | Size rule | — | measured | Reject; moves hold | Behavior-neutral moves; both architecture tests that pin the composition read both files |
| C-08 | Backend SDK re-exports `ApplicationComputersError` and the computer types (not named by the design) | C5 | — | `autobyteus-application-backend-sdk/src/index.ts` | Reject; decision holds | Same as `ApplicationConfigurationError`; lets a backend catch `COMPUTER_NOT_FOUND` |
| C-09 | SDK close listener registered before `new RFB` (3457dcf130) | C4 end reasons | noVNC sets `onclose` in its constructor | `computer-screen.ts:25-30`, session test models browser order | Reject; fix holds | Correct ordering, proven in the rendered check |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health preserved | Pass | Feature by extension; only the designed moves plus two size-driven moves | — |
| Matches approved supplements | Pass | C1–C5 as built | — |
| Spine clarity | Pass | Table above | — |
| Ownership boundaries | Pass | `ownerOf` only in the Studio service; routes, capability, run control, catalog depend on the service; manager knows no application (`onLifecycle` listener) | — |
| Off-spine concerns / reuse | Pass | Journal, `DesktopStream`, `DesktopViewers`, run lookup, capability IPC reused | — |
| Shared-structure tightness | Pass | One `ApplicationComputer`; payloads `{computerId, kind[, reason]}` | — |
| Repeated coordination | Pass | One removal path (claim → removeClaimed) for six triggers | — |
| Empty indirection | Pass | `ApplicationComputerService` has two host implementations | — |
| Dependency direction | Pass | `computers` imports no application code; relay → service, not lookup | — |
| Visible dependencies | Pass | Host value passed by the roots; no new process binding | — |
| Authoritative boundary | Pass | No page route or capability calls the manager | — |
| Interface clarity | Pass | Compound identities; `null`/`COMPUTER_NOT_FOUND` for unknown and foreign alike (REQ-011) | — |
| Naming | Pass | "screen" vs "desktop stream" deviation recorded in the design | — |
| Dead code in touched files | Fail | CR-001 | Remove three unused imports |
| Tests requirement-aligned | Pass | Every lifecycle test the design requires is present (manager test lines 476–618), plus Studio service, relay, routes, engine, run control, catalog, permissions, SDK session and URL tests | — |
| No stale tests | Pass | Architecture pins updated to read both composition files | — |
| API/E2E readiness | Pass | Committed, clean; handoff names AC-001–AC-010 for API/E2E | — |

## Source File Size And Structure Audit

| File | Base | After | `>500` | Note |
| --- | --- | --- | --- | --- |
| `computers/computer-manager.ts` | 446 | 495 | Pass | Near the limit; input resolution moved out |
| `compositions/build-studio-server.ts` | 500 | 436 | Pass | `createStudioApplicationServices` moved out |
| `application-platform/runtime/build-application-platform-runtime.ts` | 383 | 406 | Pass | — |
| `autobyteus-application-frontend-sdk/src/create-application-backend-mount-transport.ts` | 383 | 388 | Pass | — |
| Other changed files | ≤ 371 | — | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No compatibility mechanisms | Pass | Old pages work because nothing they validate changed |
| Dead code removed | Fail | CR-001 |
| Persisted-data decision | Pass | Records unchanged; journal gets two new family values |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item | Type | Evidence | Required Action |
| --- | --- | --- | --- |
| `application-engine/worker/application-backend-host.ts:11` `ApplicationWorkerContextCapabilityInput`, `:21` `ApplicationWorkerNotificationParams` | DeadCode (unused type imports) | TS6196 with `--noUnusedLocals`; present at base, file edited here | Remove |
| `application-orchestration/domain/models.ts:3` `ApplicationExecutionProducer` | DeadCode (unused type import) | TS6196; file edited here | Remove |

## Docs-Impact Verdict

- Docs impact: `Yes`. The developer docs, the iframe contract, `computers.md`, the module docs, the NAS rows, the SDK READMEs and GLOSSARY are updated. Lines for delivery's sync:
  - the public skill `autobyteus-computers` (skills repository) refusal table: add `COMPUTER_REMOVED_WHILE_STARTING` (C-06);
  - `docs/custom-application-development.md` "Events": optionally say that after a crash during a removal a `COMPUTER_REMOVED` can be missing, so reconcile with `list()` after a restart (C-03).

## Additional Material Premise Validation

None new; ARCH-REV-002's premises hold in code.

## Review Scorecard (Mandatory)

- Overall: 9.4 / 10

| Priority | Category | Score | Why | Weak | Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine | 9.5 | Every spine traced | — | — |
| 2 | Ownership / Boundaries | 9.5 | One owner per fact (O-1..O-16) | — | — |
| 3 | Interfaces | 9.4 | Compound identities, one answer for unknown and foreign | — | — |
| 4 | Separation / Placement | 9.3 | New area clear | Manager at 495 | Keep future additions out of it |
| 5 | Shared-Structure Tightness | 9.5 | One `ApplicationComputer` | — | — |
| 6 | Naming | 9.4 | Recorded two-word deviation | — | — |
| 7 | API/E2E Readiness | 9.3 | Committed, rendered check done | AC-001..010 still live | API/E2E |
| 8 | Runtime Correctness | 9.3 | Lifecycle CAS, put-back, start order | C-03 residual window | — |
| 9 | No Legacy | 9.5 | — | — | — |
| 10 | Cleanup Completeness | 9.0 | — | Three dead imports in touched files (CR-001) | Remove |

## Findings

### CR-001 — Unused type imports in two touched files (Local Fix, low)

- Contract: Principle 7 (dead code in files a change touches is that change's work, pre-existing or not).
- Evidence: `application-backend-host.ts:11,21` and `models.ts:3`, reported by the unused-code typecheck; no other hit in the changed files.
- Required action: remove the three imports; rerun the server typecheck.

## Follow-ups

- Follow-ups this review added: None.

## Classification

- `Local Fix` (implementation): CR-001.

## Recommended Recipient

- `/implementation_engineer`. The next round is a Targeted Delta Review of the two files.

## Residual Risks

- C-03: an interrupted process during a removal of a ready computer loses its `COMPUTER_REMOVED`; the backend reconciles with `list()`.
- The shared limits (4 computers, 4 screens) per node (DEC-007); a starting computer whose removal fails stays `removing` until node start (counts toward the limit); FU-752-03 (start-sweep race, pre-existing).
- AC-001..AC-010 with a real computer in Studio, AC-009's agent refusal, AC-010 with Brief Studio on SDK 0.1.2, and the phone refusal are API/E2E's. Server E2E not run by implementation.
- DEC-006 (npm publication) at delivery.

## Latest Authoritative Result

- Review Decision: **Pass** (round 2, CRR-002). CR-001 is resolved. The design is implemented faithfully, and the implementation's decisions hold.
- Entry Point: Implementation Review (Targeted Delta Review); Scenario Gate: Pass; Material-Premise Gate: Pass
- Score Summary: 9.4 average, every category ≥ 9.2
- Recommended Recipient: `/api_e2e_engineer`
- Notes: Residual Risks above (C-03, shared limits, FU-752-03); doc lines for delivery in the Docs-Impact Verdict.
