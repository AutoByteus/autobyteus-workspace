# Handoff — autobyteus-1028

- **Result:** `Release Requested` (SR-009), 2027-01-01, added to the `Architecture Design Complete` of SR-008
- **Task:** `autobyteus-1028` in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, delegated by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- **Size / risk:** `Large` / `High`: a new request on the node's local control socket (access model NA-5), a new contract between the separately released devkit and AutoByteus (`DESIGN.md` rule 9), the devkit's public config type and commands. No persisted-data or package-format change.
- **Requirements:** `Approved` at SR-009. The user approved SR-005 on 2027-01-01 ("I'm satisfied with the process you described"); UC-018 and DEC-013 were added within that direction; the release (REQ-015) is the user's own request
- **Next:** delivery: finalize, then release (below). Architecture review passed in round 3 (ARCH-REV-003 on SR-008); implementation, code review and API/E2E passed

## Release requested

The user, 2027-01-01, by voice: "we need to do release in the [ticket]. I guess not just beta", then, to make it clear: "not just beta, but also application SDK itself. Can you write it and send it to [the delivery engineer]?"

1. Merge the ticket into `origin/personal`.
2. Release the next AutoByteus **beta** from it (`RELEASE.md`), with the "What you need to do" section of the tickets it contains. No stable release.
3. When the beta is published and complete, release the **application SDK**: all five packages as `0.12.0` (DEC-007 has the reason), `@autobyteus/create-app` for the first time.
4. Prove AC-024 to AC-026. AC-026 is one real run from the public registry against the published beta.

`RELEASE.md` is the authority for the steps. Publishing on npm cannot be taken back, so a doubt before the SDK tag stops the release. A check that only the user may waive goes to the user. `release-notes.md`, `handoff-summary.md` and the delivery report still say that no release is requested.

## First, for every teammate who receives this ticket

Your skill may have been updated while you were running, and the notice may not have reached you. Before you start, read your own skill file and its references again. Please pass this request on with your first handoff of this ticket.

## What is asked

The user's goal: from the terminal alone, a developer picks a template, starts it and installs it into AutoByteus. `npm create @autobyteus/app@latest my-app` asks for React or Vue and a name, writes a complete TypeScript project (a small Brief Studio with a page and one agent), installs its packages and, if wanted, puts it into AutoByteus, where the Applications page shows it without Refresh. With `--template` the command asks nothing. `dev` runs the application on its own. `install:app` builds it and has the AutoByteus on this computer install or reload it, over the node's local control socket, without a credential. `dev --host studio`, broken since nodes need a credential (401), uses the same way. The devkit builds a page with the project's own Vite when the config says so, and checks types with `vue-tsc` where the project names it. The `basic` template goes away.

## Workspace

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1028-application-templates`
- Branch: `codex/autobyteus-1028-application-templates`, from `origin/personal` @ `e2b11d6e4c06ec619629a4e901e94d849df26c3a`, not pushed; finalization target `origin/personal`
- Ticket folder: `tickets/done/autobyteus-1028-application-templates/` (archived by delivery). The `dist/` folders of the SDK packages are local build output and stay uncommitted.

## Documents

`requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md`, `follow-ups.md`. `evidence/design-prototype/` has two tested projects the templates start from; their sample application (a task list) is replaced by the small Brief Studio.

## Please look at

1. What the request answers when AutoByteus cannot use a build, and the reload that now brings a corrected application back for every caller (AR-001, AR-002; DEC-013).
2. The local install request: the contract's place in `application-sdk-contracts`, its rights, and the socket's changed limits (`design-spec.md`, Data Contract 2; DS-007).
3. `startNodeAccess` moving below the application services, and the request answering `STARTING` from the lifecycle's own `readiness()` (AR-003).
4. Two complete copies of the sample application, kept equal by a test, instead of a merge step at `create` (deviation from Principle 14).
5. The `frontend` config as a union, and the entry paths leaving the exported `ResolvedApplicationProjectPaths`.
6. New since SR-004: `create` with questions (`commands/create.ts`, `create/`), the fifth SDK package `@autobyteus/create-app` that only starts it, and the Applications page reading its list on window focus (DS-001, DS-008).
7. One module-cycles rule for any template folder instead of a list of names.

## Constraints

- Public repository: no private application named, invented data only.
- Release only what "Release requested" names. Existing applications are not rewritten.
- Never test against the user's running AutoByteus or its data, and never edit their CLI settings: isolated instance, throwaway `CODEX_HOME`. `install` and `dev --host studio` default to the user's own AutoByteus (`~/.autobyteus/server-data`): in every test and real run, name the isolated data folder with `--autobyteus-data`. `create` with questions has no such option: run it with a throwaway `HOME`.
- Do not merge or delete `codex/vertical-ai-application-sdk-experience`; the Task only asked to look at it, which is done.

## Open risks

- R-1: the small Brief Studio and the install request end to end were not prototyped; each part ran on its own. AC-003 to AC-005 and AC-017 run them.
- R-2: a template dependency's new minor can break new projects between releases, as today.
- Developers get the terminal install only with the AutoByteus beta and the SDK release, in that order (REQ-015).
- Follow-ups, none urgent: FU-002 (advisories from the devkit's `tar` and `esbuild`) and FU-006 (updates of a blocked application) go out when the ticket leaves the team; FU-003 (publishing in one command), FU-004 (Windows) and FU-005 (the older examples, Brief Studio first) came from the user and are sent already.

## Route

SR-008: `/architecture_reviewer` (`Large` or `High`). SR-009: `/delivery_engineer` (the user named it; rule `Release Requested`).
