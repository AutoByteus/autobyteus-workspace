# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in the execution coverage report.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` at SR-006 (REQ-001…REQ-011, AC-001…AC-020)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001…SR-006)
- Design Spec (required on every route): `design-spec.md` at SR-006 (D-1…D-6)
- Supplemental Task Artifacts: `follow-ups.md` (FU-001, out of this ticket's scope)
- Design Review Report: `design-review-report.md` (ARCH-REV-005, Pass; N-1…N-4, R-7, Behavior note, MP-001…MP-004)
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-002…ARCH-REV-005)
- Implementation Handoff: `implementation-handoff.md` (IR-005, IR-006)
- Implementation Revision Record: `implementation-revision-record.md` (IR-001…IR-006)
- Code Review Report: `code-review-report.md` (CRR-002, round 2, Pass; CRR-003, failure-origin review; CRR-004, targeted re-review, Pass)
- Code Review Revision Record: `code-review-revision-record.md` (CRR-001…CRR-004)
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002`
- Current Investigation Round: 2
- Trigger: round 1 — `/code_reviewer` handoff, CRR-002 (Implementation Review, round 2, Pass) — the whole PFU-001…PFU-005 package is ready for API/E2E and executable coverage. Round 2 — `/code_reviewer` handoff, CRR-004 (targeted re-review, Pass) — rerun `API-01` against IR-006's fix for round 1's `Fail`.
- Prior Investigation Reviewed: Round 1 (this same document, `API-REV-001`, `Fail` on API-01).
- Latest Authoritative Investigation: this document

## Current Requirement And Design Basis

PFU-001…PFU-005, bundled. REQ-001…REQ-003 (PFU-002, iOS ATS for `100.64.0.0/10`, `10.0.0.0/8`,
`172.16.0.0/12`, `192.168.0.0/16`; proven by a hosted ATS-decision test, D-2/DEC-012, already red
(`47624441721`) and green (`47627455646`) per the implementation handoff — out of this round's
scope except as context). REQ-004…REQ-007 (PFU-004: D-3's read-only Tailscale Serve status read
through `NodeNetworkService`/`tailscale-serve-status.ts` and the owner route; D-4's port choice
table — use an existing mapping to the node's own port, else a free port, else the preferred port
with a caution when Serve cannot be read; REQ-007 the read is the only Tailscale command ever
run). REQ-008/REQ-009 (PFU-003: D-5's phone-facing name rule, never an address; no registry
rename). REQ-010 (PFU-005: RELEASE.md text). REQ-011 (PFU-001, D-6: offer "Allow and show QR code"
on a Wi-Fi/LAN `NODE_NETWORK_REFUSED` answer, write the allow, re-check up to three rounds, show
the code on confirmation or take the allow back with a reason otherwise).

Code review's CRR-002 (round 2, Pass, 9.37/10) found CR-001…CR-003 (round 1, missing tests/docs/
handoff accuracy) fully resolved and named four items for this round's focus (its Latest
Authoritative Result Notes and Residual Risks): (1) AC-007/AC-011 per their own verification
intent — a live, read-only Serve-status check including the embedded window's own `apiService.get`
success path (unit-tested only through its error path), and AC-011's QR payload on a built
desktop; (2) a rendered check of `PhoneWayTab.vue` for D-4's caution line and D-6's states,
including C-06 (a brief, by-design transient status text during the re-check rounds); (3) D-6
against a real node that answers `403 NODE_NETWORK_REFUSED`, if one is available (not reproducible
in the prior architecture investigation, P-3…P-5).

## Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`): SCN-001…SCN-007 (requirements-doc.md), all already exercised
  by implementation's repository checks and code review's confirmation. This round adds real-system
  depth to SCN-003/SCN-004 (BEH-003, D-3/D-4) and SCN-005 (BEH-004, D-5) specifically, per code
  review's named gaps.
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - This machine (the user's own Mac, "NormyMac") is itself a live instance of SCN-003/SCN-004's
    precondition: Tailscale is installed, signed in, and Serve already maps five ports, one of
    them (`8443 → 127.0.0.1:8001`) to the real registered Docker node `http://localhost:8001` —
    literally the example the requirements doc's "Observable definition of success" names. Reading
    this real configuration, read-only, through the real route/service and the real `tailscale`
    binary is both safe (status-only; REQ-007's own constraint) and the most direct evidence
    available for AC-006…AC-008.
  - That same real registered node (`http://localhost:8001`, on this computer, named "NormyMac")
    is also a live instance of SCN-005/AC-011's precondition (an address-like registry name for a
    Docker node on this computer). `phoneFacingNodeName`/`recognizeNodeKind` are pure functions;
    running them with this real node's real registry data and this real computer's real name
    (`scutil --get ComputerName`) is a safe, read-only, genuinely real-data proof of AC-011,
    without opening or changing anything in the user's running app or its registry.
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived` (not tested): the
  100-Serve-ports case (D-4 table row 3) — already unit-tested by implementation, not a real-use
  scenario.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001/002 (iOS ATS) | Added | D-1/D-2; implementation handoff IMP-10/IMP-11 (hosted test, red/green on CI) | Out of this round's repository scope; already proven on a GitHub-hosted runner. Not re-run here (no code changed since; `Reused`). |
| BEH-003 (D-3/D-4 Serve read + port choice) | Added | design-spec.md D-3/D-4; CRR-002 residual risk (embedded `apiService.get` success path untested) | This round's primary focus: a durable unit-test gap closed, and a live read-only check against this real Mac's real Tailscale Serve state — see Fail finding below |
| BEH-004 (D-5 phone-facing name) | Added | design-spec.md D-5; CRR-002 "AC-011 on a built desktop" | Confirmed with this computer's real registered node and real computer name (API-03) |
| BEH-005 (RELEASE.md) | Changed (docs) | design-spec.md; AC-014 | Review-only (`grep`); no executable case |
| BEH-006 (D-6 Allow-on-refusal) | Added | design-spec.md D-6; CRR-002 residual risk (C-06, rendered states; a real refusing node if available) | Store/component coverage already extensive (CR-001 round); reused, not rerun (nothing in its code changed since CRR-002). A live second-node check remains unavailable here, as in the prior architecture investigation (P-3…P-5) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `tailscale-serve-status.ts`, `node-network-service.ts` | Unit tests (mocked `runFile`); one loose E2E assertion (`["read","unreadable"]`) | The real macOS app-bundle binary's actual behavior in a real GUI-launch environment — never exercised against the real binary under real production conditions | Live API (real server, real `tailscale` binary, this machine's real Serve state) |
| API / transport / contract | Yes | `GET /remote-access/network/tailscale-serve` | Route/permission unit tests | Same as above, end to end through the route | Live API |
| Frontend component / state | Yes | `phoneAccessStore.ts`, `PhoneWayTab.vue`, `phoneNodeName.ts` | Extensive store/component unit tests (CR-001 round) | The embedded window's successful `apiService.get` branch (only its error path was tested) | Durable unit test (closed this round) |
| Browser integration / user journey | Partial | Phone Setup panel rendering (D-4 caution line; D-6 states) | `PhonesPanel.spec.ts` (DOM/text assertions) | Actual visual rendering (wrapping, styling) — cosmetic, already a known/accepted implementation limitation | Not pursued this round (see rationale below) |
| Authentication / session / permissions | No (unchanged) | — | — | — | — |
| Desktop renderer / web-equivalent UI | Partial | Same as above | Same as above | Same as above | Not pursued this round |
| Desktop shell / Electron-specific integration | No (D-3's read runs in the embedded server, not Electron main) | — | — | — | — |
| Process / lifecycle | No | — | — | — | — |
| Persisted-data transition | No | `Not Affected` (confirmed in implementation handoff) | — | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes | The real `tailscale` CLI / Tailscale.app GUI bridge | None until this round | This round's live check found the material gap (see below) | Live API (done) |

## Project Execution Discovery

- Assigned task worktree / workspace: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-followups-20261205`
- Project type and runtime stack: pnpm monorepo; Nuxt/Vue web app, Fastify/TypeScript server, iOS (Swift, out of this round's scope), Electron desktop shell.
- Project testing guideline path(s): `TESTING.md` (repository root). No closer `TESTING.md` between the root and the changed code.
- Conflicting, missing, or unclear project instructions: None found.
- Changed build-input paths (fresh-start build): `None` — this round only adds one web test case; no manifest, lockfile, workflow, or build-script path changed. The iOS/build-input changes are unchanged since CRR-002 and already proven on the release workflow (implementation's IMP-10/IMP-11); not re-proven here.
- Required environment variables or secrets available: `N/A` — no secret needed. Real Tailscale (already installed, signed in) and this computer's own name/registry were read, never written (status-only, per REQ-007; `scutil --get ComputerName` and the registry file were read-only, never edited).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` "Test layers" / "Choosing the path" | Server/web unit layers; "Rerun by impact" | Nothing in production code changed since CRR-002; rerun only the one web spec file touched this round, plus web typecheck (both layers the ticket's own change touches). |
| `TESTING.md` Rule 2 | Never test against the user's running AutoByteus or its data | The live Serve-read check used a disposable, test-owned server (`startBuiltTestServer`, its own temp data root, its own port, its own owner credential) — never the user's running production app (PID 74855) or its `~/.autobyteus`/`~/Library/Application Support/autobyteus` data. Only the real system fact (`tailscale serve status --json`, genuinely read-only) and the real registry file (read-only, for AC-011's real-data confirmation) were read. |
| `test-support/live-e2e/test-runtime-bootstrap.mjs` | `startBuiltTestServer` | Builds and starts a disposable server with its own owner credential auto-attached to `fetch`; used to hit the real route end to end. |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server build | `autobyteus-server-ts` | `pnpm run build` | Produces `dist/app.js` | Build exits 0 | N/A (build output; not committed) |
| Disposable test server | repository root | `startBuiltTestServer()` (own temp data root, own port) | Real system facts source (`systemFactsSource`), including the real `tailscale` binary, read-only | `server.serverUrl` responds | `server.stop()` (always called) |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Real Tailscale Serve state | `tailscale serve status --json` (direct), and through the disposable server's real `NodeNetworkService` | Read-only; no `tailscale serve` mutation command run, ever, consistent with REQ-007 and the architecture reviewer's absolute constraint | N/A (nothing created) |
| Real registered node (`http://localhost:8001`) and real computer name | Read `~/Library/Application Support/autobyteus/node-registry.json` and `scutil --get ComputerName`, read-only | Read-only inspection, never edited; not the live UI (no window opened, no pairing/registry write) | N/A |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Not Affected` (confirmed in implementation handoff; no schema or persisted-data shape changed).

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/unit/remote-access/tailscale-serve-status.test.ts` | Parses P-1 JSON, empty/`{}`, TCP-forward, path handler, loopback forms; darwin ENOENT fallback; every-candidate-missing; timeout (no fallback, RSK-002); unparsable output (Linux, single candidate) | REQ-004…007 | Still Valid, but incomplete: no case exercises darwin's two-candidate fallback when the *first* candidate succeeds (exit 0) with non-JSON output — exactly the real condition this round found (see Fail below) | code-review-report.md structural checks (Pass); this round's live finding | Not changed this round (see rationale in Ambiguities below: the right fix is not mine to prescribe) |
| `autobyteus-web/stores/__tests__/phoneAccessStore.spec.ts` | D-4/D-6 store wiring, CR-001's additions (CRR-002 round 2) | REQ-004…006, REQ-011; AC-007, AC-009, AC-011, AC-015…AC-020 | Needs Update — the embedded window's `apiService.get` *success* path for the Serve read was never exercised (every case either omitted `tailscaleServe` or set it to `'error'`) | code-review-report.md Review Scorecard row 7 ("API/E2E Readiness"); CRR-002 Residual Risks | Updated this round (API-02; see Durable Coverage To Add) |
| `autobyteus-web/components/settings/phone/__tests__/PhonesPanel.spec.ts` | D-4/D-6 rendered DOM/text assertions (CR-001.3) | REQ-011; AC-016 verification intent "Store and component tests" | Still Valid | code-review-report.md structural checks (Pass) | Reused, not rerun (nothing it exercises changed since CRR-002) |
| `autobyteus-web/utils/phoneAccess/__tests__/phoneNodeName.spec.ts` | One case per row/column of the D-5 table | REQ-008/009; AC-011…013 | Still Valid | code-review-report.md | Reused |
| `autobyteus-server-ts/tests/e2e/remote-access/phone-access-running-routes.e2e.test.ts` | Owner/phone permission matrix for `/remote-access/network/*`, including `tailscale-serve`; its own assertion is loose (`["read","unreadable"]`) because the runner's real Serve state is unknown to the test author | REQ-004…007; AC-010 | Still Valid for permissions; its own looseness is why it never caught this round's finding (it accepts `unreadable` as a valid outcome, which is correct in general, just not informative about *which* one a real run gets, or why) | This round's own live run reproduced the same acceptance, then looked underneath it with a stronger, specific comparison against the real `tailscale serve status --json` output | Not changed (its permission-matrix intent is correct and unaffected) |
| iOS hosted-test / contract-check coverage (PFU-002) | D-2 ATS-decision test; AC-004 mutation harness | REQ-001…003 | Still Valid, already proven red/green on CI (IMP-10/IMP-11) | implementation-handoff.md Checks Run | Reused (`IMP-10`, `IMP-11`, `IMP-12`); out of this round's scope (no code changed) |

## Planned Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-006, AC-007, AC-008 | Domain/backend + API (D-3/D-4) | Journey (Live API) | Build the server; start a disposable test-owned instance (`startBuiltTestServer`); GET the real route; cross-check its parsed `servedPorts` against `tailscale serve status --json` read directly on this real Mac | The real changed boundary (the real binary, the real route, the real server), closing the mock gap CRR-002 named; this machine already has a representative real Serve configuration |
| API-02 | AC-007 (embedded `apiService.get` success path) | Frontend component/state | Durable | Add a `phoneAccessStore.spec.ts` case: embedded window, a successful `tailscaleServe` response via `apiServiceMock.get`, asserting the exact route call and the resulting port | The one specific untested branch CRR-002 named (Review Scorecard row 7) |
| API-03 | AC-011 | Frontend component/state (pure function) | Temporary Probe | Call the real, unmodified `phoneFacingNodeName`/`recognizeNodeKind` with this computer's real registered node (`http://localhost:8001`) and real computer name (`scutil --get ComputerName`) | Real-data confirmation of AC-011's "on a built desktop" verification intent, without opening the user's running app or its registry (Rule 2) |

- Test progress log needed: `No` (three short, independent cases; API-01 ran long enough in wall-clock terms to need care but not a log, and its investigation is narrated in full in the execution report and evidence file).

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-02 | `autobyteus-web/stores/__tests__/phoneAccessStore.spec.ts` | Closes the specific untested branch CRR-002 named; added and passing this round |

## Durable Coverage To Update

None this round (API-02 is an addition, not a change to an existing case).

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan (When Applicable)

- Desktop framework / shell: Electron (desktop), but D-3's Serve read runs in the embedded Node.js
  server, not Electron main; the behavior under test is server/web-equivalent, not Electron-shell-
  specific.
- Testing guideline, README, or development instructions used: `TESTING.md` ("Choosing the path",
  Rules 1/2/5), `docs/isolated-app-instances.md`.
- Web-equivalent behavior: D-3/D-4's Serve read and port choice; D-5's name rule. Both provable
  through the real server/route and the real pure functions, without the full Electron shell.
- Shell-specific or lifecycle behavior: None changed by this ticket (confirmed by implementation
  and code review; no Electron main/preload/IPC file is in the changed-file list).
- Chosen validation approach and why it fits the project: a disposable, test-owned built-server
  instance (API-01) for the route/service boundary, plus direct calls to the unmodified pure
  functions with real input data (API-03) for the name rule — both prove the real changed boundary
  with the real system/real data, without needing a full isolated Electron launch, and without any
  risk to the user's running application. A full isolated Electron instance (`pnpm isolated-app
  start --build`) was considered for a literal rendered QR-code screenshot and a live D-6 refusal
  flow; deprioritized this round once API-01 found a material, gating defect that already
  determines this round's result and will require a fresh validation round after the fix — spending
  further effort on a full desktop build now would mostly be re-done next round. The DOM/text-level
  rendered confirmation for D-4/D-6 already exists (`PhonesPanel.spec.ts`, CR-001.3, Pass) and is
  reused.
- Server/frontend setup when browser validation is used: N/A this round (no browser probe run).
- How the run avoids disturbing an already-running desktop application: the live checks never
  touched the user's running AutoByteus.app (PID 74855) or its data; `startBuiltTestServer` uses its
  own temp data root and port; the real `tailscale serve status --json` read is the one Tailscale
  command this whole ticket is permitted to run, and no `tailscale serve` mutation was ever issued;
  the node registry and `scutil` reads were read-only.

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: `pnpm -C autobyteus-server-ts build`; then `startBuiltTestServer()`
  from `test-support/live-e2e/test-runtime-bootstrap.mjs` (own temp runtime root, own free port, own
  owner credential auto-attached to `fetch`).
- Environment choices that materially affect the run: this machine's real, already-configured
  Tailscale Serve state (not fabricated) — see API-01's evidence for exactly what it was.
- Health / readiness checks: `startBuiltTestServer`'s own readiness wait (server listening marker).
- Seed data / fixtures: none created; the real system's existing Tailscale Serve configuration and
  the real registered node's existing registry entry were read, not created or altered.
- Test identities, authentication, permissions, or session state: the disposable server's own
  auto-generated owner credential (`own_…`), attached only to requests to its own loopback port.
- Requirement-linked journeys or scenarios: SCN-003/SCN-004 (D-3/D-4, read-only) and SCN-005 (D-5).
- DOM, screenshot, log, API, process, or other evidence to capture: full command transcripts and
  JSON bodies, saved under `evidence/API-01-tailscale-serve-real-read-production-env.log`.
- Owned processes and temporary state to clean up: the disposable server (`server.stop()`, called
  in every path, success and failure); its temp runtime root (OS-managed temp directory, not inside
  the repository or the user's data).

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| D-6 against a real second node that genuinely answers `403 NODE_NETWORK_REFUSED` | No second AutoByteus node reachable from here answers that way (same constraint the architecture investigation found, P-3…P-5); not re-attempted this round given the higher-priority API-01 finding already determines the round's result | Low — the mocked store-level coverage (CR-001) already proves the sequencing and branches; a real second node would add wire-level confidence, not change the logic | No | Carry forward as a suggestion for the next round, same as CRR-002's own framing (not a gate) |
| D-4 caution line / D-6 states' actual visual rendering (wrapping, styling) in a live browser or desktop window | Reusing existing, already-shipped patterns/elements with no new layout (implementation's own self-identified limitation, confirmed by code review as "not required": live browser render is optional, DOM-level component tests already cover the states); forcing a genuine "unreadable" Serve state live would need disabling/hiding the real Tailscale.app, which this round will not do (no host/application-state change, no disruption of the user's own Tailscale) | Low — cosmetic only; the exact text and conditional presence are already proven at the DOM level | No | Unchanged from CRR-002's own framing: a suggestion for a future round, not a gate |
| AC-011 on a fully rendered "built desktop" QR screen (the literal QR image / PhonesPanel UI with this real node) | A full isolated Electron launch was deprioritized this round (see Desktop Application Validation Plan); the pure-function-level real-data confirmation (API-03) proves the name computation that feeds the QR payload, using the exact real inputs | Low — `phoneFacingNodeName`/`recognizeNodeKind` are pure, already unit-tested for every D-5 row/column, and now confirmed against this real node's real data; the remaining gap is only "does the Vue component wire this value into the QR unchanged," already proven by `phoneAccessStore.spec.ts`'s AC-011 case and `PhonesPanel.spec.ts` | No | Candidate for the next round's broader validation if a full isolated-instance run is warranted for other reasons by then |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| On this real Mac, in the real production server's actual process environment (confirmed via `ps eww` of the running production app, PID 74855), `readTailscaleServeStatus()` deterministically returns `{status:"unreadable"}` even though Tailscale Serve is genuinely configured and `tailscale serve status --json` itself answers correctly. Root cause isolated: the macOS app-bundle Tailscale CLI (`/Applications/Tailscale.app/Contents/MacOS/Tailscale`) needs an `SHLVL` environment variable present (any value) to bridge to the running Tailscale GUI app; without it, it exits 0 but prints a human-readable error ("The Tailscale GUI failed to start…") instead of JSON, which `parseServeStatus` cannot parse, and the current fallback logic only tries the second candidate (`tailscale` on PATH) on `ENOENT`, not on this kind of failure — and `tailscale` is not on PATH here either way. `SHLVL` is bash/zsh's shell-nesting counter: a normal GUI launch (Finder/Dock/Launch Services) never has it, so this is not specific to this one machine's shell or PATH. | **Resolved, round 2.** `/code_reviewer`'s failure-origin review (CRR-003) confirmed this is runtime-only behavior not detectable by source review, matching design D-3 — so not a requirement or design gap. Implementation's fix (IR-006) uses `TAILSCALE_BE_CLI=1`, Tailscale's own documented CLI-mode switch (https://tailscale.com/kb/1080/cli/?tab=macos), rather than the `SHLVL` correlation this investigation had isolated empirically — a more principled fix than what this round's own bisection alone would have prescribed. `/code_reviewer` performed a targeted re-review (CRR-004, Pass). Round 2's rerun of `API-01` independently confirms the fix against the real system, including under a hand-built copy of the real production environment with no `SHLVL` present, confirming the fix works via `TAILSCALE_BE_CLI` and not an `SHLVL` dependency. Originally preliminary: `Local Fix` (implementation). | Round 1: `evidence/API-01-tailscale-serve-real-read-production-env.log`. Round 2: `evidence/API-01-rerun-round2-tailscale-serve-fix-verified.log`; implementation's own `evidence/CRR-003-tailscale-serve-real-read-with-fix.log`; the execution report's Cases API-01 and "API-01 (rerun, round 2)" | Resolved by `/implementation_engineer` (IR-006), reviewed by `/code_reviewer` (CRR-003, CRR-004), independently verified by API/E2E (round 2) |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` — round 1 added API-02; round 2 added no new API/E2E durable coverage (a targeted rerun only; implementation's own IR-006 added its own unit test, reviewed by code review in CRR-004, not an API/E2E-owned change).
- Reroute Required Before Validation Execution: `No` (round 1's finding was a Fail from a check that ran, not a validation-cannot-run-here reroute, and was reported and resolved through the ordinary failure-origin-review path; round 2 required no reroute)
- Recommended Owner If Reroute Required: N/A
- Notes: round 1's overall result was `Fail` (API-01); round 2 reran API-01 against implementation's fix (IR-006) and the result is now `Pass` — see the execution report's Round 2 section and Latest Authoritative Result. API-02 and API-03 were unaffected by the fix and were not rerun this round, per the code reviewer's own note that they passed and are unaffected.
