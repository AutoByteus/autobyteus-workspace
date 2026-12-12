# Solution Revision Record — autobyteus-810

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed (Evidence + Requirements) | Task autobyteus-810 (investigate and report); PM note on autobyteus-789 | E-01..E-14 | N/A | Ready for Approval | UC-001..UC-007, REQ-001..REQ-010 | Report and proposed requirements; the founder decides (DEC-001, DEC-005) |
| SR-002 | Requirements | The founder: build, strong typing with the usual commands | N/A | Ready for Approval | Approved | UC-001..UC-009, REQ-001..REQ-012 | Scope G1–G8 approved |
| SR-003 | Requirements | The founder: developer journey incl. distribution | N/A | Approved | Approved | UC-010, REQ-013, AC-011 | G9 `release` added; marketplace sent to PM |
| SR-004 | Design (+ evidence; DEC-008, DEC-009 within direction) | Architecture design after SR-003 approval | A-01..A-16, P1..P7 | Approved (requirements); design N/A | Requirements Approved; design Ready | UC-001..UC-010 (design); UC-004 (DEC-008), UC-005 (DEC-009) | `design-spec.md` Ready; Large / High; to architecture review |
| SR-005 | Design (review revision) | Architecture review ARCH-REV-001 (Fail, Design Impact) | AR-001..AR-004 | Design Ready (SR-004) | Design Ready (SR-005) | UC-001, UC-004, UC-005, UC-008, UC-009 (design only) | Examples' clean-start type check decided; derived consumers, edges, required echo, spine attachments fixed; back to architecture review |
| SR-006 | Requirements (+ design delivery step) | The founder: "this tickets were need to do releases" | N/A | Approved (SR-003) | Approved (SR-006) | UC-011, REQ-014, AC-012, DEC-005, DEC-010 | Releases in scope: AutoByteus release, then npm publication of the four packages |
| SR-007 | Design (code-review revision) | Code review CRR-001 (Fail: CR-001 Design Impact, CR-002 Local Fix) | CR-001, CR-002 | Design Ready (SR-006) | Design Ready (SR-007) | UC-008 (settings nullability), UC-003 (declarations in `dev`) | Declared settings values `\| null`; declarations refreshed on every `dev` change; Case 24 extended; back to architecture review |
| SR-008 | Requirements + design (test-only addition) | Urgent follow-up FU-006 (API/E2E, API-03); the requester's request to fix it here | FU-006 | Approved SR-006 / Design Ready (SR-007) | Approved SR-008 / Design Ready (SR-008) | — (test harness); REQ-015, AC-013 | Engine-config terminal test driver: an empty `send` writes nothing (D-10, DEC-011, A-20); to architecture review |

## Revision Entries

### SR-001 — Investigation report and proposed requirements

- Phase and classification: `Initial Baseline`
- Trigger: Project Task autobyteus-810 (founder's question, 2026-12-12); PM note on autobyteus-789's SDK changes
- Triggering finding IDs: N/A
- Prior status: N/A
- Current status: requirements `Ready for Approval`; design not started (the Task says build nothing yet)
- IDs affected: UC-001..UC-007, REQ-001..REQ-010, AC-001..AC-008, DEC-001..DEC-006
- Scenario basis: founder's request (Task); reproduction with the published devkit 0.2.0 in a scratch folder
- Why recorded: the report the Task asks for, and the proposed scope the founder decides on
- Canonical sections: all of `requirements-doc.md`, `investigation-notes.md`
- Supplements: `typescript-for-applications-report.md` (added), `follow-ups.md` (FU-001, FU-002), `evidence/`
- Product design: N/A
- Intended behavior changed: N/A (baseline)
- Approval impact: not approved; DEC-001 and DEC-005 need the founder
- Design/review basis: N/A
- Classification: N/A before design
- Handoff: result returned to `/project_task_manager` (no team handoff rule applies before approval); see `handoff-result.md`
- Remaining gaps: U-001 (TSX browser failure inferred), U-002 (autobyteus-787 unreadable)
- Next action: the founder decides; on "build", approve requirements (with any scope change), then architecture design

### SR-002 — The founder decides to build; scope G1–G8; requirements approved

- Phase and classification: Requirements, `Refinement`
- Trigger: the founder in the Solution Designer's conversation, 2026-12-12 (two messages, quoted in `requirements-doc.md` Document Status)
- Triggering finding IDs: N/A
- Prior status: `Ready for Approval` (SR-001)
- Current status: requirements `Approved`; design not started
- IDs affected: DEC-001 (decided), DEC-005 (sequencing decided; publication and release stay on the founder's word); added UC-008, UC-009, REQ-011, REQ-012, AC-009, AC-010
- Scenario basis: the founder: "complete vertical AI application", "run multiple commands to check the types … just like how they develop their own applications"
- Intended behavior changed: Yes (scope grew from G1–G5 + G7 to G1–G8)
- Approval: the founder (build, direction); the scope inside it by the Solution Designer, the founder informed in the same conversation
- Next action: architecture design; implementation after autobyteus-789's SDK changes merge into `personal`

### SR-003 — Distribution step added (G9); marketplace to the PM

- Phase and classification: Requirements, `Refinement`
- Trigger: the founder, this conversation 2026-12-12 ("make our framework much better so that the users can develop custom vertical AI application as easy as possible and to distribute it … send a message to Project Task Manager … this ticket is about the developing experience")
- Prior status: `Approved` (SR-002) → Current: `Approved` (SR-003)
- IDs affected: DEC-007 (decided), added UC-010, REQ-013, AC-011
- Intended behavior changed: Yes (adds `release`)
- Approval: the founder; G10 kept for later by the Solution Designer, founder informed
- Other: an application marketplace sent to `/project_task_manager` as its own ticket (founder's request)
- Next action: architecture design (in progress)

### SR-004 — Architecture design

- Phase and classification: Design (with evidence-only clarifications)
- Trigger: approved requirements SR-003
- Triggering finding IDs: A-01..A-16, P1..P7 (`investigation-notes.md`, Architecture Investigation)
- Prior status: requirements `Approved`, design not started
- Current status: requirements `Approved` (unchanged intent); design `Ready`
- IDs affected: DEC-008 (Studio-hosted `dev`: stacks in the worker log; the standalone host echoes them to the terminal), DEC-009 (the example apps' five frontend tests move from the server into the apps), DEC-003 detail (`pack --source-maps` is the opt-in; `release` never includes maps)
- Why recorded: the design walk found three things the requirements did not foresee: the Studio host is not the devkit's child process, the server's type gate would compile converted app code, and the architecture test reads the `.mjs` config name. Each is settled within the approved direction
- Canonical sections: `design-spec.md` (new); `requirements-doc.md` Decisions (DEC-003 detail, DEC-008, DEC-009), Document Status; `investigation-notes.md` (Architecture Investigation, inventory, R-003, R-004)
- Supplements: `evidence/design-prototype/` (P1–P7, including `p4b-load-runtime-import.mjs`, `p6-typed-client-with-declarations/`, `p7-release-archive.mjs`)
- Intended behavior changed: No (DEC-008 and DEC-009 are solution details: where a stack is visible in the non-default Studio mode, and where existing tests live)
- Approval impact: none; the founder is informed in the SR-004 result
- Design/review basis: `design-spec.md` SR-004
- Classification: `task_size` Large, `architectural_risk` High
- Handoff: `Architecture Design Complete` to the route the handoff rules select (see `handoff-result.md`)
- Remaining gaps: implementation waits for autobyteus-789's SDK merge into `personal` (DEC-005); U-002 (autobyteus-787) still unknown
- Next action: independent architecture review

### SR-005 — Design revision for architecture review ARCH-REV-001

- Phase and classification: Design, `Design Impact` resolved (no requirement change)
- Trigger: `design-review-report.md` ARCH-REV-001, Fail: AR-001 (Medium), AR-002, AR-003, AR-004 (Low); FU-003 added by the reviewer to `follow-ups.md`
- Prior status: design `Ready` (SR-004) → current: design `Ready` (SR-005)
- IDs affected: UC-005 (AR-001), UC-008 (AR-002), UC-004 and UC-009 (AR-004), UC-001 (create spine DS-009)
- Changes:
  - AR-001: the example apps' scripts stay `autobyteus-app typecheck` and `vitest run`, like the starter's. The fresh-clone proof follows TESTING.md's order: build the devkit with its dependencies, re-install offline (this links the bin), then run the apps. The `<app>...` selector is excluded (it would run the app's own `build`). Chosen over calling `node ../../autobyteus-application-devkit/dist/cli.js` because the examples teach the starter's commands, and TESTING.md already defines this precondition. No release workflow runs the apps.
  - AR-002: three derived consumers named. The server program compiles Brief Studio's backend without declarations (untyped-resolution invariant, R-006). The integration prerequisites now type-check Brief Studio (kept). `packApplicationProject` gets `sourceMaps?` (optional, default `false`).
  - AR-003: the edges `create → writer` (new spine DS-009), `type-check-watch → type-check`, `type-check → writer` and `project watch → resolveApplicationDevkitConfigCandidatePaths` are listed. `workerStderrEcho: Writable | null` is required at every step. The four test files that build the launcher or runtime builder (five constructions) are Modify.
  - AR-004: DS-005 attaches at the worker entry's catch in every host (standalone `dev`, `start`, Studio). DS-007's governing owner is `createTestHandlerContext`.
  - Review suggestion adopted: `runProjectTypeCheck` and `startProjectTypeCheckWatch` refresh the declarations themselves.
  - Review residual risks recorded: R-006..R-008, the icon note, the devkit release test without a copy of the server's filter, and the docs naming the AutoByteus version.
- Intended behavior changed: No. Approval impact: none.
- Classification: unchanged, Large / High
- Handoff: back to `/architecture_reviewer` (rule: Architecture Design Complete, Large or High)
- Remaining gaps: implementation after autobyteus-789's SDK merge (DEC-005); FU-003 recorded for the ticket's exit

- Review result (informational, recorded 2026-12-12): ARCH-REV-002 **Pass** on SR-005, 10/10 in every category, AR-001..AR-004 resolved (`design-review-report.md`). The reviewer handed off to `/implementation_engineer`, which starts at step 0 (rebase after autobyteus-789's SDK merge). The Solution Designer does not forward it again. FU-003 (non-urgent) is sent at the ticket's exit.

### SR-006 — Releases are part of the ticket

- Phase and classification: Requirements, `Refinement` (founder's change to intended behavior), with a design delivery step
- Trigger: the founder in the Solution Designer's conversation, 2026-12-12: "Of course this tickets were need to do releases please write in the requirement"
- Prior status: requirements `Approved` (SR-003); design `Ready` (SR-005, passed ARCH-REV-002)
- Current status: requirements `Approved` (SR-006, by the founder); design `Ready` (SR-006)
- IDs affected: added UC-011, REQ-014, AC-012, DEC-010; DEC-005 updated (releases in scope; one publication carries 789's unpublished SDK changes too)
- Content: after the merge, an AutoByteus `v*` release that carries the host and SDK changes (beta or stable, the founder chooses at verification; beta recommended). Then the four packages are published to npm at the next SDK minor, with the devkit's minimum AutoByteus version set to that release and the compatibility-table row added (RELEASE.md § Application SDK packages)
- Canonical sections: `requirements-doc.md` (Document Status, Use Cases, Scope Guardrail, Requirements, Acceptance Criteria, External Contracts, Decisions, Traceability); `design-spec.md` (Basis, UC-011 row, Change Scope, change sequence step 9, docs mapping row, Design Walk)
- Intended behavior changed: Yes (releases added). Approval: the founder, directly
- Design/review impact: the delivery step only. It adds no owner, file structure, contract or code path, and RELEASE.md governs it. The ARCH-REV-002 architecture verdict is unaffected, so there is no new architecture review
- Classification: unchanged, Large / High
- Handoff: the implementation engineer, which holds the package, is told the requirements basis is now SR-006, so its handoff carries it to delivery. The Task gets a comment for the PM
- Next action: implementation (after 789's SDK merge), then delivery with step 9

### SR-007 — Design revision for code review CRR-001

- Phase and classification: Design, `Design Impact` (CR-001) plus a design-specified behavior behind the Local Fix (CR-002); no requirement change
- Trigger: `code-review-report.md` CRR-001 (IR-001, commits 7042a9ea91..df06fa4152): Fail
- Prior status: design `Ready` (SR-006) → current: design `Ready` (SR-007)
- Changes:
  - CR-001: SR-004 typed a declared setting with a `default` as non-null, from the declaration's shape. The host's `readForBackend` answers `null` for any saved value that no longer satisfies the declaration, default or not (A-19, verified at `application-configuration-service.ts:147, 262-272`). Every declared non-secret value is now typed `<type> | null`. The contracts comment, the backend SDK README and the declared type test follow, and the guide shows the null check. The host is unchanged (Scope Guardrail). Making the host fall back to the default was rejected here: it changes host behavior and the guide, and would need its own decision. AC-009 still holds (undeclared key and wrong type are errors).
  - CR-002: the design itself said "rewrite the declarations on an `application.json` change". The watcher keeps only the latest pending path, so that change can be missed. The declarations are now refreshed on every watched change; the writer writes only when the content differs.
  - `docs/design-cases.md` Case 24 extended with this ticket (a type that promises a value derived from the declaration, not from the code that produces the value).
- Intended behavior changed: No (AC-009's checks unchanged; nullability now matches the documented host behavior)
- Classification: unchanged, Large / High
- Handoff: `/architecture_reviewer` (Architecture Design Complete, Large / High)
- Next action: architecture review of SR-007, then implementation rework (CR-001 per design, CR-002 local fix) and code review again

- Review result (informational, recorded 2026-12-12): ARCH-REV-003 **Pass** on SR-007 (with SR-006's UC-011 and step 9), 10/10, no open findings. The reviewer handed off to `/implementation_engineer` for IR-001's rework. The Solution Designer does not forward it again.

### SR-008 — FU-006 taken into the ticket (test-only)

- Phase and classification: Requirements and design, a test-only scope addition within the request's direction; no product behavior changes
- Trigger: API/E2E's urgent follow-up FU-006 (`evidence/api-e2e/API-03-engine-config.log`: the case "a bare Escape key before Enter: the line still ends there" fails 3/3 alone on macOS arm64, and the same on base `a8d348cd22`), sent to `/project_task_manager` on 2026-12-12. The PM answered: "FIX IT INSIDE autobyteus-810 as a small, test-only item if you agree it adds no product risk (note it in the delivery record as outside the approved requirements, no change to the product code)"; FU-001..FU-008 otherwise become one bundle ticket when 810 leaves the team
- Prior status: requirements `Approved` (SR-006), design `Ready` (SR-007) → current: requirements `Approved` (SR-008), design `Ready` (SR-008)
- Investigation: A-20. The PTY driver (`application-config-terminal.test.mjs:71`) writes every step's `send`, also `''`. That case's last step waits for the saved line, which the command prints just before it exits; the empty write then hits a terminal whose child has exited. A probe on this host (`/tmp/ab810-fu006`, macOS 26.5.2 arm64) shows `os.write` of `b''` and of `b'x'` both raise errno 5 after the child exits
- Changes: REQ-015, AC-013, DEC-011 (requirements: in scope as test-only, the remaining follow-ups listed out of scope); D-10, A-20, a change-inventory row, a sequence note and a Design Walk row (design)
- Decision: skip the write when the step has no `hex` and an empty `send`. Rejected: ignoring EIO on every step write, which would hide a command that exits before reading input a case types
- Intended behavior changed: No product behavior. The requirements gain a test-harness requirement at the requester's request; the Solution Designer approves it within the direction (DEC-011)
- Delivery note: the delivery record lists D-10 as a test-only change outside the product requirements (PM's request)
- Classification: cumulative package unchanged, Large / High; the SR-008 delta alone is Small / Low (one test file)
- Handoff: `/architecture_reviewer` (configured route for a revised Large / High package); then implementation, code review, API/E2E rerun of API-03 and delivery
- Next action: architecture review of SR-008

- Review result (informational, recorded 2026-12-12): ARCH-REV-004 **Pass** on SR-008, 10/10, no open findings (A-20 reproduced by the reviewer; the step at test line 290 is the only empty `send` without `hex`). The reviewer handed off to `/implementation_engineer`; the Solution Designer does not forward it again.
