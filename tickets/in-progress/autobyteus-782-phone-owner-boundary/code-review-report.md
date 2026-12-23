# Code Review Report (autobyteus-782)

> **Do not push this folder before the fix is on `personal`: the repository is public.** CR-001 describes an open hole. If CR-001 is moved to another ticket, this report must stay local until that fix is on `personal` too (QR-002).

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-002)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: none that define behavior
- Relevant Solution Revision IDs: SR-001, SR-002
- Design Review Report Reviewed As Context: `design-review-report.md` (Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: implementation handoff IR-001, code at `79bd8d7bae` (HEAD `be9919653f`, documents only)
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Failure-origin and delivery fields: N/A

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed; a security boundary of every node.

## Review Scope

- Changed implementation and behavior reviewed: `dd3f17beb8..79bd8d7bae` without `tickets/`: the phone list (REST, WebSocket, GraphQL), the GraphQL field check, the file rule and its callers, the removed `requireOwner` calls, tests, web checks, docs.
- Files / areas reviewed: all 18 changed server sources, the web scripts, the changed tests and docs; and, for CR-001, how the desktop app and the starter hand the launch credential to the node.
- Explicit exclusions: untracked `dist/` folders (build outputs); `origin/personal` at `8a5a843427`, not merged, no file in common with this change.

## Use Cases And Behavior Basis

- Approved requirements basis understood: a phone may do only what one list says, and the data folder is closed to it except the content folders. Success (`requirements-doc.md:23`): everything not listed is refused, and "the data folder's own files cannot be read or changed with a phone's credential".
- Design spec's use cases and production paths verified against the implementation: yes, all eight.
- Design review report and round confirmed: ARCH-REV-002.
- Behavior-basis status: `Contradicted` for UC-002, UC-003 and UC-004 on Linux and Windows desktop nodes (CR-001); `Confirmed` elsewhere.
- Changed or newly discovered behavior, if any: a phone can read the node's own owner credential (CR-001).
- Remaining material ambiguity, if any: whether files outside the data folder that hold the same secrets are inside the promise. That is CR-001's decision.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | `Confirmed` | Gate -> `node-route-permissions.ts` (listed) -> `graphql-operation-permissions.ts` (listed field) -> resolver. The list equals what the web sends (`phone-permissions-match-phone-page.test.ts`) | Screens IMP-08 does not drive are API/E2E's |
| UC-002 | `Contradicted` on Linux and Windows desktop nodes | Each Query and Mutation field is wrapped; a phone passes only for a listed one, a missing identity is refused | CR-001: the holder becomes the owner |
| UC-003 | `Contradicted` on the same nodes | `listed ? OWNER_AND_PHONE : OWNER` at the end of `node-route-permissions.ts` | CR-001 |
| UC-004 | `Contradicted` on the same nodes | REST `user-file-reply.ts:82`; GraphQL `file-explorer.ts:32,112`; WebSocket `file-explorer.ts:31`, all through `isClosedToPhone` | CR-001: with the owner credential every data folder file opens |
| UC-005 | `Confirmed` | Default workspace compared first, then the content folders (`phone-file-access.ts:64-65`) | |
| UC-006 | `Confirmed` | Outside the data folder the rule answers "open" (`:67`), as approved | This approved default is what CR-001 uses |
| UC-007 | `Confirmed` | The owner passes each check first | |
| UC-008 | `Confirmed` | 403 with the existing viewer message | |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-002 to UC-004, NA-7, NAS-86 | `Contract` | Holder of a phone credential that is lost, stolen or lent | Do what the phone may not: keys, settings, own files | The node's HTTP and WebSocket surface | `Normal` | Credential -> gate -> list -> file rule | Refused | The requirements' own premise | `Supported Normal Scenario` | `Use` |
| SC-2 | UC-001, UC-005, UC-006 | `User` | Owner with his phone | Everyday use | Phone page | `Normal` | As above, listed | As before | Requirements | `Supported Normal Scenario` | `Use` |
| SC-3 | REQ-007 | `Contract` | Whoever adds or changes a route or operation | Know the rule that holds | Docs and comments | `Normal` | Reads the doc, follows it | The docs state the new rule | REQ-007 | `Supported Normal Scenario` | `Use` |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check: Who Does This Whole Sequence, And Why; Coincidences It Needs | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | The node's start environment, with the launch owner credential, is readable through `/proc` | SC-1, NA-15 | The holder of the phone credential, to get past the list. One file read. No coincidence, no timing: the file is there as long as the node runs | See CR-001 | Reproduced, see CR-001 | `Promote` | `Requirement Gap` | CR-001 |
| C-2 | An in-place update that brings data migrations keeps a full copy of the data folder, vault included, outside the data folder until the new version is confirmed | SC-1 | The same holder, polling with a script, and the owner starts such an update meanwhile: one coincidence | `docker/starter/data-copy.mjs:1-4` (`<server-packages>/data-copy/`, holds the vault); `update-run.mjs:137` takes it, `:156` and `:169` delete it; the new version must stay up 60 s first (`starter-paths.mjs:33-35`), and it answers phones in that time | Read from the code; not reproduced | `Promote`, as part of CR-001 | `Requirement Gap` | Same question (secrets of the node outside the data folder), so one decision; much smaller than C-1 |
| C-3 | Docs and comments that still state the old rule | SC-3, REQ-007 | The next person who adds a route or a picture field | Follows a rule that no longer holds | CR-002 | `Promote` | `This ticket` | CR-002 |
| C-4 | `isPhone` answers "no" when the GraphQL context has no identity | SC-1 | Nobody: the field check refuses a missing identity first | None | `graphql-operation-permissions.ts` | `Reject` | | Not reachable |
| C-5 | GraphQL subscriptions are not wrapped | SC-1 | Nobody: the schema has none, and the `/graphql` WebSocket is refused and tested | None | Schema; boundary E2E | `Reject` | | Not reachable |
| C-6 | Data folder reached through `/proc/self/root/…` or `/proc/1/cwd/…` | SC-1 | The same holder | Closed: the rule follows the real folder | Same run as C-1 | `Reject` | | Works |
| C-7 | A default workspace configured to be the data folder itself | SC-1 | No owner has a reason to do it | None | | `Reject` | | Contrived |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | `Fail` | The list, the field check and the file rule do what the design says; the result does not hold on Linux and Windows desktop nodes | CR-001 |
| Matches approved behavior-defining supplemental artifacts | 1 | `N/A` | None | |
| Data contract followed | 2 | `Pass` | No stored shape; the refusal codes are the approved ones | |
| Persisted-data decision followed | 2 | `Pass` | No migration, none added | |
| Reusable owned structures | 2 | `Pass` | One list file for the three surfaces | |
| Shared-structure tightness | 2 | `Pass` | Plain lists, no optional flags | |
| Data-flow spine preserved | 3 | `Pass` | DS-001 to DS-003 run through the planned owners in the planned order | |
| Off-spine concern clarity | 3 | `Pass` | Refusal logging goes through the existing `logRequestRefusal` | |
| Design health assessment present and preserved | 4 | `Pass` | The per-operation checks are gone, not kept beside the list | |
| Ownership boundary preservation | 4 | `Pass` | The list decides "may"; `phone-file-access.ts` decides "which file" | |
| Existing capability reuse | 4 | `Pass` | The gate's identity and refusal are reused | |
| Repeated coordination ownership | 4 | `Pass` | 31 `requireOwner` calls and the two owner-action lists replaced by one list | |
| No unjustified duplication | 4 | `Pass` | | |
| Empty indirection | 4 | `Pass` | | |
| Authoritative Boundary Rule | 4 | `Pass` | Callers ask `isClosedToPhone`, none looks at the data folder itself | |
| Dependency graph | 5 | `Pass` | Imports of the changed files compared between base and branch with an import parser: 13 new file edges, 9 removed. The only new module direction is `node-files -> config` (`phone-file-access.ts` -> `app-config-provider`), the design's planned edge. `check:module-cycles --ticket` (IMP-07): its three findings have a recorded disposition, which I accept: no new reciprocal pair | |
| Visible dependencies | 5 | `Pass — deviation recorded, reason holds` | `phone-file-access.ts` reads fixed configuration through its provider; a missing one fails closed (`:73`) | |
| Interface clarity | 6 | `Pass` | `isClosedToPhone(absolutePath)`: one subject, one question | |
| Separation of concerns | 7 | `Pass` | | |
| File placement | 7 | `Pass` | | |
| Flat vs over-split | 7 | `Pass` | | |
| Naming | 8 | `Pass` | | |
| Patch-on-patch | 9 | `Pass` | | |
| Test scenarios clear and requirement-aligned | 11 | `Pass` | Unlisted operations and routes are read from the running server, not typed by hand | |
| Fixtures and helpers | 11 | `Pass` | `registerTestOwnerAccess` has one job | |
| No stale tests | 11 | `Pass` | One stale title, see CR-002 | |
| Test Plan And Placement: tests outside the picked groups | 11 | `Pass` | `None` | |
| Test Plan And Placement: folder and name | 11 | `Pass` | | |
| Test Plan And Placement: catalog | 11 | `Pass` | `check:test-catalog` passes (IMP-07) | |
| API/E2E readiness | 11 | `Pass` | Ready once CR-001 is decided | |

## Source File Size And Structure Audit

Non-empty lines; no changed source is over 500 and no change is over 220 lines.

| Source File (`autobyteus-server-ts/src/`) | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `api/security/phone-permissions.ts` | new | 144 | `Pass` | `Pass` | `Pass` | `Pass` | none | |
| `api/security/graphql-operation-permissions.ts` | new | 39 | `Pass` | `Pass` | `Pass` | `Pass` | none | |
| `api/security/node-route-permissions.ts` | 133 | 65 | `Pass` | `Pass` | `Pass` | `Pass` | none | |
| `node-files/phone-file-access.ts` | new | 70 | `Pass` | `Pass` | `Pass` | `Pass` | none | |
| `api/rest/user-file-reply.ts` | 87 | 97 | `Pass` | `Pass` | `Pass` | `Pass` | none | |
| `api/graphql/types/file-explorer.ts` | 193 | 212 | `Pass` | `Pass` | `Pass` | `Pass` | none | |
| `api/websocket/file-explorer.ts` | 103 | 119 | `Pass` | `Pass` | `Pass` | `Pass` | none | |
| `api/graphql/index.ts` | 25 | 28 | `Pass` | `Pass` | `Pass` | `Pass` | none | |
| The other ten | 13 to 236 | 3 to 219 | `Pass` | `Pass` | `Pass` | `Pass` | none | |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | |
| No legacy old-behavior retention in changed scope | `Pass` | |
| Dead code removed in the touched files and modules | `Pass` | Comments and docs: CR-002 |

## Dead / Obsolete / Legacy Items Requiring Removal

None in code. The stale sentences are listed in CR-002.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: REQ-007; CR-002, and whatever CR-001's decision changes in NA-7 and NA-15.
- Files or areas likely affected: CR-002's list; `autobyteus-server-ts/docs/design/node_access_model.md` (NA-15 at lines 158 and 286).

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

Unchanged; none reclassified.

### `MP-1` — The Linux kernel shows a process's start environment as a file, also after the process deletes the variable

- Origin: `New`
- Related approved requirement or established contract: NA-7, NAS-86, NA-15; Success (`requirements-doc.md:23`)
- Relevant use case(s): UC-002, UC-003, UC-004
- Coherent product goal or governing event: a phone's credential gives only what the list says
- Scenario validity: `Supported Normal Scenario`
- Initiating basis kind: `Contract`
- Independent product-supported initiating trigger or applicable governing contract: the promise this ticket makes against the holder of a phone's credential
- Support evidence: the requirements name that holder as the actor of UC-002 to UC-004
- Forward path: CR-001
- Lifecycle preconditions and material consequence at the claimed point: the node was started by the desktop app on Linux, or on Windows (its node runs in WSL); the holder becomes the owner
- Reachability: `Reachable`
- Review consequence / proportionate response: CR-001

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-001 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 9.5 | CR-002 |
| 11 | `Tests And API/E2E Readiness` | 10 | |

Overall: 9.7. The bar (9.2 in every category) is missed in category 1.

## Findings

### CR-001 — On a Linux or Windows desktop node, a phone can read the node's own owner credential

- Severity: `High`; category 1. Candidates C-1 and C-2.
- Protects: UC-002, UC-003, UC-004; NA-7, NAS-86 and NA-15.
- Classification and owner: `Requirement Gap`, Solution Designer.

**The problem.** The desktop app hands the node an owner credential in the node's environment (`autobyteus-web/electron/server/baseServerManager.ts:313`; Linux passes that environment at `linuxServerManager.ts:35-38`; on Windows it goes by stdin to the WSL starter, which puts it in the server's environment, `autobyteus-server-ts/docker/starter/server-supervisor.mjs:62`). The node takes it and deletes the variable (`src/node-access/launch-credential-intake.ts:10-11`). Deleting it changes only the process's own view: Linux keeps showing the environment the process started with in `/proc/self/environ`. That file is outside the data folder, so `isClosedToPhone` answers "open" (`src/node-files/phone-file-access.ts:67`), and two listed ways serve it:

1. `GET /rest/node-files/content?path=/proc/self/environ`
2. `createWorkspace` on `/proc/self`, then `fileContent` of `environ`

With that credential the holder is the owner: saved keys, settings, every file.

**What was shown.** In a throwaway container without network (`docker run --rm --network none`), with the branch's built server code and a made-up credential: the variable was gone from `process.env`; `isClosedToPhone("/proc/self/environ")` was `false`; the workspace `fileContent` returned the credential; the REST file reply answered `200` with the credential in its body. In the same run, reaching the data folder through `/proc/self/root/…` and `/proc/1/cwd/…` was correctly closed.

**What was not shown.** A complete running node with a paired phone, and a real Linux or Windows desktop. The way the credential gets there is read from the code.

**Where it does not apply.** macOS has no `/proc`. A Docker node started without the desktop app gets no launch credential.

**Age.** The hole is older than this change. It is raised here, not as a follow-up, because this change adds the rule that judges this very path and answers "open", and because it undoes the ticket's own Success line on those nodes. Every acceptance criterion can pass while it is open.

**Why it needs a decision.** The requirements put files outside the data folder out of scope (`requirements-doc.md:64`, `:168`), and neither the requirements nor "What Stays Reachable" names this. So a fix in the file rule would go against the approved text.

**Outcome needed.** No read a phone may do gives it a credential of the node. Two ways I see, not mutually exclusive; the choice is the Solution Designer's:

- close the operating system's process information (`/proc`) to phones in the file rule: small, and inside this ticket's code;
- hand the launch credential over in another way than the environment. This also makes NA-15 true for agents: a program the node starts, running as the same user, can read its parent's `/proc/<pid>/environ` today (from how Linux works; not tested).

If you decide it is not for this ticket, it needs an urgent follow-up, and "What Stays Reachable" must say it.

**The same question, smaller (C-2).** An in-place update of a Docker or WSL node that brings data migrations keeps a full copy of the data folder, vault included, in `<server-packages>/data-copy/` until the new version is confirmed, at least a minute in which phones are answered. That folder is outside the data folder too. Read from the code, not reproduced. Please decide it together with the above.

### CR-002 — Some docs and comments still state the old rule

- Severity: `Low`; category 10. Candidate C-3.
- Protects: REQ-007.
- Classification and owner: `Local Fix`, implementation; do it in the round CR-001 starts.

| Place | Says | Holds now |
| --- | --- | --- |
| `autobyteus-server-ts/docs/modules/person_profile.md:34-35` | "the GraphQL default of node access: the owner and a paired phone may read and set them" | The default is owner only, and a phone may not set the picture |
| `autobyteus-server-ts/src/api/rest/definition-avatars.ts:31` | "Access is the default rule: owner and phone" | The route is on the phone list; the default is owner only |
| `autobyteus-web/docs/remote_access.md:304` | Backend operation-level denial is "tracked for Phase Two" | This change does it |
| `autobyteus-web/docs/remote_access.md:306` | "phone route list (… Route Policy)", and says only WebSockets are enforced | The phone list covers REST, WebSocket and GraphQL; use its name and section |
| `autobyteus-server-ts/docs/modules/node_desktop.md:32-33` | "is a phone WebSocket route" | "is on the phone list" |
| `autobyteus-server-ts/tests/unit/api/rest/extensions/voice-input-routes.test.ts:117` | "by the default (NA-7)" | By the list |

## Follow-ups

- Follow-ups this review added: None (FU-782-01 and FU-782-02 are already recorded)

## Judgment Calls Reviewed

All accepted: the route and field existence check in the E2E (it needs the running server); the GraphQL refusal log line; the unlogged closed-file answer (QR-001); the E2E tests written by implementation; `registerTestOwnerAccess`; the moved probe route.

## Checks Run By This Review

- `tests/architecture` and `node-route-permissions.test.ts` on the branch: 96 passed, 5 skipped. One suite, `server-package-contents.test.ts`, fails to start; known from autobyteus-910 (FU-910-12) and not from this change.
- `scripts/check_secrets.sh dd3f17beb8..HEAD`: `PASS`.
- The CR-001 run above. Its container and scratch files are removed.

## Classification

`Requirement Gap` (CR-001). CR-002 is a `Local Fix` for the same next round.

## Recommended Recipient

- `/solution_designer`

## Residual Risks

- IMP-08 is weaker evidence for the phone screens than the handoff says. A closed file is not logged, so "0 lines" of `NODE_FILE_CLOSED_TO_PHONE` cannot show that none was wrongly closed. "403 in the access log: 0" stands beside 207 `PHONE_ACCESS_DISABLED` refusals, which also answer 403, so that log does not show 403s. API/E2E should count refusals on the phone's side.
- Not run yet, and API/E2E's: AC-006 on Linux, AC-007 on a Docker node, the node desktop screen, a fresh-start build, the live-model probe cases.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Fail` (UC-002 to UC-004 contradicted on Linux and Windows desktop nodes)
- Material-Premise Gate: `Pass` (MP-1 reachable)
- Score: overall 9.7/10; category 1: 7 (CR-001); category 10: 9.5 (CR-002)
- Failure Origin: N/A
- Recommended Recipient: `/solution_designer`
- Notes: the structure is sound and needs no rework for CR-001 beyond what the decision asks.
