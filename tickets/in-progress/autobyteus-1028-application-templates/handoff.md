# Handoff — autobyteus-1028

- **Result:** `Architecture Design Complete` (SR-002), 2027-01-01
- **Task:** `autobyteus-1028` in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, delegated by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- **Size / risk:** `Medium` / `High` (the devkit's public config type and `create` command change, and the release check; no AutoByteus runtime, data or package-format change)
- **Requirements:** `Approved` at SR-001 by the Solution Designer within the direction; the user was informed in the conversation on 2027-01-01
- **Next:** independent architecture review

## What is asked

The user wants a developer to bring up a small working application with a page and an agent in a few commands, in React or Vue with TypeScript, install it in AutoByteus and keep improving it. Three templates (`react`, `vue`, `basic`) hold the same sample application. The devkit builds a page with the project's own Vite when the config says so, and checks types with `vue-tsc` where the project has it.

## Workspace

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1028-application-templates`
- Branch: `codex/autobyteus-1028-application-templates`, from `origin/personal` @ `e2b11d6e4c06ec619629a4e901e94d849df26c3a`; finalization target `origin/personal`
- Ticket folder: `tickets/in-progress/autobyteus-1028-application-templates/`. No product code has changed; the `dist/` folders of the four SDK packages are local build output and stay uncommitted.

## Documents

`requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md`, `follow-ups.md`; `evidence/design-prototype/` has the two tested template projects the implementation starts from.

## Please look at

1. Three complete copies of the sample application, kept equal by a test, instead of a shared folder merged at `create` (Task Design Health Assessment, deviation from Principle 14).
2. The `frontend` config as a union, and the entry paths leaving the exported `ResolvedApplicationProjectPaths`.
3. The project's `package.json`, not resolvability, choosing `vue-tsc`.

## Constraints

- Public repository: no private application named, invented data only.
- No release, SDK version change or tag. Existing applications are not rewritten.
- Never test against the user's running AutoByteus or its data, and never edit their CLI settings: isolated instance, throwaway `CODEX_HOME`.
- Do not merge or delete `codex/vertical-ai-application-sdk-experience`; the Task only asked to look at it, which is done.

## Open risks

- R-1: the `basic` page with the sample application was not prototyped; AC-005 runs it.
- R-2: a template dependency's new minor can break new projects between releases, as today.
- Follow-ups FU-001 (`dev --host studio` cannot reach a node) and FU-002 (advisories from the devkit's `tar` and `esbuild`), neither urgent, go out when the ticket leaves the team.
