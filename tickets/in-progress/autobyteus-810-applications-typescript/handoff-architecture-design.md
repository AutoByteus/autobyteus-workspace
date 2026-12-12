# Handoff — autobyteus-810, SR-005: Architecture Design Complete (revised for ARCH-REV-001)

- Classification: `Architecture Design Complete`
- Package: `autobyteus-810-applications-typescript`. Project Task `autobyteus-810` (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), requested by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) for the founder. Team coordinator: Solution Designer `solution_designer_ee73d8c163d6483da4c02451badf5685`.
- Current solution revision: `SR-005` (SR-004 was reviewed in ARCH-REV-001: Fail, Design Impact. SR-005 resolves AR-001..AR-004; see below)
- Workspace: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-810-applications-typescript`, branch `codex/autobyteus-810-applications-typescript`, base `origin/personal` @ `a8d348cd22` (fetched 2026-12-12; unchanged at handoff). Finalization target: `origin/personal`. The ticket documents are uncommitted; nothing has been pushed, published or released.

## SR-005: what changed for ARCH-REV-001

Review report: `design-review-report.md` (ARCH-REV-001). Revision record: `architecture-review-revision-record.md`.

- **AR-001 (Medium), the examples' clean-start type check.** Option (b): the example apps' scripts are written exactly like the starter's: `"typecheck": "autobyteus-app typecheck"` and `"test": "vitest run"`. They build no dependencies, and the `<app>...` selector is never used. Change sequence step 8 now gives the full fresh-clone order:
  1. `pnpm install --frozen-lockfile`;
  2. the packages' `test`;
  3. the server's `typecheck` and the integration prerequisites;
  4. for the apps: `pnpm --filter "@autobyteus/application-devkit..." run build`, then `pnpm install --frozen-lockfile --offline` again (this links the bin, as TESTING.md's row says), then each app's `typecheck` and `test`;
  5. the SDK workflow's verify run on the branch.
  I chose (b) over the direct `node …/dist/cli.js` path because the examples teach the starter's commands, TESTING.md already defines this precondition, and no release workflow runs the apps.
- **AR-002.** Three derived consumers are named in Change Scope:
  - The server program compiles Brief Studio's backend without declarations. With no declarations, `ApplicationAgentToolHandler<N>` accepts any name; risk R-006.
  - `integration-test-prerequisites.mjs` now type-checks Brief Studio when it packs. Kept, because its steps already build what the check reads.
  - `packApplicationProject` gets `sourceMaps?: boolean`, optional with default `false`.
- **AR-003.** Four edges are listed, and `resolveApplicationDevkitConfigCandidatePaths` is named. `create` has its own spine, DS-009. `workerStderrEcho: Writable | null` is required (no `?`) from the runtime builder through to `supervisor.start`. The four test files that build the launcher or runtime builder (five constructions) are listed as Modify.
- **AR-004.** DS-005 attaches at the worker entry's request catch in every host: standalone `dev`, the `start` command's engine host (path drawn), and Studio. DS-007's owned node is `createTestHandlerContext`, and UC-009 maps to DS-007.
- **Your suggestion, adopted.** `runProjectTypeCheck` and `startProjectTypeCheckWatch` refresh the declarations themselves. The only other callers are `create` and the dev sessions on an `application.json` change.
- **Residual risks, recorded.**
  - R-007: Electron's Node mode is proved by AC-004.
  - R-008: `noEmit`, which the guide states.
  - The icon note now says the listing reader requires an icon.
  - The devkit release test checks the archive with `tar.list` instead of copying the server's filter; AC-011 is proved through the server's real install path.
  - The docs name the AutoByteus version that prints stacks.
- FU-003, which the reviewer added, stays in `follow-ups.md` and is sent at the ticket's exit.
- Requirements are unchanged; the classification stays Large / High.

## Original request and goals

The founder (verbatim in the Task): "What do we need to do in order to support that the vertical AI application able to use a TypeScript? … a lot of times, the user want to use TypeScript."

After the report, he decided to build (2026-12-12): "we should enable the developer to be using strong typing language … they can run multiple commands to check the types, you know, run. Just like how they develop their own applications." He then added the whole journey: "make our framework much better so that the users can develop custom vertical AI application as easy as possible and to distribute it … this ticket is about the developing experience."

Goal: a developer writes a complete vertical AI application in TypeScript and works with the usual commands:
- `typecheck`, `build`, `dev` and `test`, with types checked everywhere;
- typed handler inputs and page calls, and typed agent tools and settings;
- `.ts` error lines;
- a `.ts` config file;
- TypeScript examples and docs;
- `release`, which writes the shareable package file and prints its listing entry.

## Approval basis

- Requirements: `Approved`, SR-003 (UC-001..UC-010, REQ-001..REQ-013, AC-001..AC-011), by the founder in the Solution Designer's conversation (quotes in `requirements-doc.md`, Document Status).
- SR-004 adds DEC-008 and DEC-009 and refines DEC-003. All three are solution details that the Solution Designer decided within the direction; the intended behavior is unchanged.
- Design approval: not required.

## Constraints (from the Task)

- DESIGN.md and TESTING.md apply: isolated instances and scratch data, never the founder's live nodes, apps or data.
- No secrets printed or sent.
- No npm publication, release, or push to a shared branch without the founder's word.
- One ticket for all of TypeScript for applications.
- Implementation starts after autobyteus-789's SDK changes merge into `personal` (DEC-005; they share `application-client.ts` and contracts `index.ts`). Step 0 of the design's change sequence covers the rebase.

## Classification

- `task_size`: **Large**. It spans five subsystems: contracts, the backend SDK, the frontend SDK, the devkit (new type-check and release areas, four changed or new commands) and the server's application engine wiring. It also changes three example apps (about 2,100 JS lines become TS), the starter, verify-packed, an architecture test, five moved server tests and the docs: about 75 files in the inventory.
- `architectural_risk`: **High**. It changes public npm type contracts (handler, context, client, the new `./testing` export and the augmentable interface), changes CLI behavior (`pack` now fails on type errors, plus new commands), changes host worker output (and needs an AutoByteus release for it), touches gates covered by DESIGN rule 12, and overlaps with autobyteus-789's files.
- Escalation triggers: see `design-spec.md` § Task Size And Architectural Risk.

## Evidence

- Report reproductions E-01..E-14 (published devkit 0.2.0, scratch `/tmp/ab810`).
- Architecture evidence A-01..A-16 and prototypes P1..P7 (`investigation-notes.md` § Architecture Investigation). All prototypes pass:
  - P1/P1b: typed handlers, calls and the tsconfig layout.
  - P2: declared tools and settings.
  - P3: source maps in the worker process.
  - P4/P4b: `.ts` config through a temporary file.
  - P5: the test context.
  - P6: the typed client over a backend that uses declared types.
  - P7: the release archive, accepted by the server's unpack rule, with a matching sha256.

## Design highlights for the reviewer

- The type check lives in the commands (`typecheck`, `pack`, `release`), not in the shared assembler, because `dev` must never block on types; `dev` runs `tsc -b --watch` beside it. The project's own TypeScript is used, and only when `tsconfig.json` exists (UC-007).
- The handler types are a clean cut: method-bivariant with `input: unknown`, and the unused `<TInput,TResult>` generics are removed. The contracts gain a declarations parameter `M` whose default is untyped.
- The backend SDK owns an augmentable `ApplicationDeclarations` interface. The devkit generates `.autobyteus/types/application-declarations.d.ts` from `application.json`; nothing else writes it.
- The frontend client is `ApplicationClient<D extends ApplicationBackendCalls>`, a structural constraint, so the frontend SDK does not depend on the backend SDK. The runtime object is unchanged.
- Stacks: inline source maps in `dev`. The worker enables source maps and writes request-error stacks to stderr through the redactor; the answer stays message-only. The standalone host passes an explicit `workerStderrEcho` through runtime builder → orchestration → launcher → supervisor. Studio passes `null` (DEC-008).
- `release`: `x.y.z` version from `package.json`; then type check, pack without maps, the C-2 file via `tar` 7.5.x, size and entry checks, an atomic rename, the sha256, and a listing entry printed with placeholders for publisher and URL.
- The walk found three issues the requirements did not foresee, all fixed in the design:
  - The server's type gate would compile the converted app frontends as production code. The five tests move into the apps (DEC-009).
  - The architecture test reads the `.mjs` config name. It now accepts both names.
  - A data-URL config import breaks runtime imports. The loader uses a temporary file instead.
- DESIGN rule 12: each changed package `test` builds its own workspace dependencies; the proof is a clean clone, plus the SDK workflow's verify run on the ticket branch.

## Artifacts (absolute paths)

Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-810-applications-typescript/tickets/in-progress/autobyteus-810-applications-typescript/`

- `design-spec.md`: the design (SR-004)
- `requirements-doc.md`: approved requirements (SR-003), with DEC-008 and DEC-009 added in SR-004
- `investigation-notes.md`: E-01..E-14, A-01..A-16, P1..P7, risks
- `solution-revision-record.md`: SR-001..SR-004
- `typescript-for-applications-report.md`: the founder's report (supplement)
- `follow-ups.md`: FU-001, FU-002 (already sent to the PM)
- `evidence/design-prototype/`: P1–P7 sources
- `evidence/probe-app/`, `evidence/*.log`: the reproductions

## Open risks

- R-001: overlap with autobyteus-789 (sequenced).
- R-002: typed inputs could be read as validated (docs, DEC-004).
- R-003: CPU for the `dev` watch.
- R-004: large schema literals.
- U-002: the content of autobyteus-787 is unknown to this ticket.
- No risk was accepted by an evidence decision.

## Expected next action

Independent architecture review of `design-spec.md` against the approved requirements. On pass, implementation, but only after autobyteus-789's SDK merge into `personal`.

## Route

`get_handoff_rules` (2026-12-12): the matching rule is "Architecture Design Complete with task_size=Large or architectural_risk=High … requirements approved". It routes to **`/architecture_reviewer`**, sent with `send_message_to` and this file attached together with `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md` and `design-spec.md`. No other rule matches. When the review passes, the reviewer's own implementation handoff follows; the Solution Designer does not forward it a second time.

SR-005 route: `get_handoff_rules` again selects **`/architecture_reviewer`** (Architecture Design Complete, Large / High), sent with `send_message_to` for review round 2.

## Review result

ARCH-REV-002: **Pass** on SR-005 (2026-12-12). The reviewer handed the package to `/implementation_engineer`; there is no second forward from the Solution Designer.

## SR-006 (2026-12-12)

The founder put the releases in scope: "Of course this tickets were need to do releases please write in the requirement". `requirements-doc.md` now has UC-011, REQ-014, AC-012 and DEC-010. `design-spec.md` change sequence step 9: an AutoByteus release (beta or stable, the founder's choice at verification), then the npm publication of the four packages at the next SDK minor, with the minimum AutoByteus version and the compatibility row. No architecture change, so there is no re-review. The implementation engineer is informed so its handoff carries SR-006.

## SR-007 (2026-12-12): revision for code review CRR-001

Code review CRR-001 (`code-review-report.md`) failed IR-001 with CR-001 (Design Impact) and CR-002 (Local Fix). Both are resolved in `design-spec.md` SR-007 (Design Walk rows marked SR-007; evidence A-19):
- **CR-001:** every declared non-secret settings value is typed `<type> | null`, also when the field has a `default`. The host's `readForBackend` (`application-configuration-service.ts:147`) answers `null` when a saved value no longer satisfies the declaration. The fix covers the contracts comment (`application-declared-types.ts:68`), the backend SDK README line, the declared type test (`:48`) and the guide's null check. The host is unchanged.
- **CR-002:** the dev sessions refresh the declarations on every watched change, not only when the changed path is `application.json`.
- `docs/design-cases.md` Case 24 is extended with this ticket.
- Requirements are unchanged (SR-006). The classification stays Large / High.

Route: `/architecture_reviewer` (Architecture Design Complete, Large or High).

## SR-008 (2026-12-12): FU-006 taken into the ticket, test-only

- Package: `autobyteus-810-applications-typescript`; worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-810-applications-typescript`, branch `codex/autobyteus-810-applications-typescript`, base `origin/personal` @ `a8d348cd22` (autobyteus-789 not merged yet; step 0 still applies to the product work)
- Trigger: urgent follow-up FU-006 from API/E2E (API-03). The requester (`/project_task_manager`, for the founder) asked to fix it in this ticket as a small test-only item, noted in the delivery record as outside the product requirements
- Approval: requirements `Approved` SR-008 (REQ-015, AC-013, DEC-011), approved by the Solution Designer within the requester's direction; the founder is informed through the PM
- What changes: only `autobyteus-application-devkit/tests/application-config-terminal.test.mjs`. Its PTY driver writes a step's bytes only when the step has `hex` or a non-empty `send`; the `runInTerminal` doc comment says an empty `send` only waits (D-10). No step or expectation of any case changes; no blanket `except OSError` around step writes
- Evidence: A-20 (driver line 71; case lines 287-291; probe `/tmp/ab810-fu006`: after the child exits, `os.write` of `b''` and `b'x'` both raise errno 5 on macOS 26.5.2 arm64); `evidence/api-e2e/API-03-engine-config.log`
- Acceptance: AC-013. The case passes 3 times in a row alone; the whole `test:engine-config` passes (with the scripted `agy`, FU-007, where no signed-in Antigravity CLI exists); the diff touches only that test file
- Classification: cumulative package Large / High (unchanged); this delta alone Small / Low
- Open risks: none new. R-001..R-008 unchanged
- Route: `/architecture_reviewer` (Architecture Design Complete, Large / High). The code and API/E2E stages after it rerun only what this touches (API-03), reusing the recorded results for the rest
- Artifacts: requirements-doc.md, investigation-notes.md (A-20), design-spec.md (D-10, change inventory, Design Walk), solution-revision-record.md (SR-008), follow-ups.md (FU-006), all in `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-810-applications-typescript/tickets/in-progress/autobyteus-810-applications-typescript/`

