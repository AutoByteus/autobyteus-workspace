# Design Review Report: autobyteus-1050, evaluation instances in a light sandbox

## Review Round Meta

- Upstream: `requirements-doc.md` (baseline `SR-001`; `SR-003` to `SR-008` change only the verification and the decisions' record), `investigation-notes.md`, `solution-revision-record.md`, `solution-handoff.md`, `follow-ups.md`
- Reviewed design: `design-spec.md`, `SR-008`: how login shells on the Mac find our commands. The rest is `SR-005`, passed in round 3 and built (last source change `e181f71074`)
- Supplements reviewed: `probes/macos/`, `probes/linux/`; `probes/trial-927/` as context
- Revision record: `architecture-review-revision-record.md`; current `ARCH-REV-004`, round 4, the latest authoritative one. Prior rounds: `ARCH-REV-001`, `ARCH-REV-002` (both Fail), `ARCH-REV-003` (Pass)
- Trigger: `/solution_designer`, revision after CR-003 of the code review (login shells on macOS 12 and 13)
- Current-state basis: worktree at `7ef7b6757b`, production code unchanged; own trials on this Mac (rounds 1 to 3) and in a throwaway container of `autobyteus-server:beta` (round 1). Round 4: the built code at `9500dee11a`, own trials on macOS 26. `origin/personal` moved to `ccaac1c5e4`; it changes nothing in this area's source, tests or module document

## Routing Classification Review

`Medium` / `High`. The rationale holds: the change affects what an instance's programs may reach, the process start on three systems and a tool's answer. Independent review required: `Yes`. The user's approval of the design: `Not required`, stated.

## Use Cases And Behavior Basis

- Overall basis: `Confirmed`. Intent, scope guardrail and preserved behavior are understood; no requirement is reopened.
- Every blocking finding cites an approved ID: `Yes`.
- Current-code statements opened at their lines and correct: `evaluation-instances.ts:178-232`, `evaluation-instance-process.ts` (start, `runsIn`), `evaluation-instance-folder.ts` (`shellWord`), `workspace-manager.ts` (`listRegisteredWorkspaceRootPaths`), the call in `build-studio-server.ts`, `StartedEvaluationInstance`. "No other code reads the answer" is correct: the work journal's converter (`agent-work-journal/rendering/platform/evaluation-instance-tool-converters.ts`) renders only the call's arguments.

| UC | Status | Intent | Evidence | Spines | Review | Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-002 | New | Pass | Pass | Pass | Confirmed | - |
| UC-003 | New | Pass | Pass | Pass | Confirmed | - |
| UC-004, 005, 006, 007 | New / Changed | Pass | Pass | Pass | Confirmed | - |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-009 | Passing through | Pass | Pass | Pass | Confirmed | - |

## Round 4: The Change Of SR-008

Every other section keeps its verdict of round 3; `SR-008` changes no data, spine, owner, interface or import.

| Question | Result | Evidence |
| --- | --- | --- |
| Does the shell really skip `path_helper`? | Yes. In the sandbox `[ -x /usr/libexec/path_helper ]` is false (1), and `/etc/zprofile`, `/etc/profile` and `/etc/csh.login` all ask that first | Own trial |
| Do login shells find our commands? | Yes: `sh`, `bash`, `zsh`, login and interactive. The designer's trial, repeated, gave the same result line by line | `probes/macos/login-shell-rule.mjs` |
| Does it hold on macOS 12 and 13? | By its mechanism: `path_helper` never runs, so what it can read does not matter. If an older system called it executable, it would be refused at its start and `PATH` would stay. Not run there; the requirements say so (DEC-007) | Design, "Login shells"; P-19 |
| Is a program folder lost? | No. With the lists joined to `PATH` a node with a small `PATH` now finds Homebrew in a login shell; the built version did not | Own trial, "plain" |
| Who else calls `path_helper`? | Homebrew 4.3.19 to 6 in `brew shellenv`. It asks `[[ -x … ]]` itself and then sets `PATH` directly, so it works | Homebrew's history, `d6fe073d4b`, `6dc90cbf83` |
| Is the removal complete? | Yes: `writePaths`, `pathsFolder`, `PATH_HELPER_ROOT`, the unit test's two lines and three places of the module document are all covered by the Guidance. No other use in source, tests or scripts | Search |
| Owner | `macos-sandbox.ts` reads the system's lists, as it already does with `/etc/paths`; the folder owner loses a duty | Built code |
| Point 5 and `mktemp` | Match the built code and code review C-2 | Read |

Candidate not raised: a user's own shell file that calls `path_helper` without asking `-x`. Each login shell then prints one line, "operation not permitted", and goes on with the right `PATH` and exit code. No such file on this Mac, and Apple's and Homebrew's texts all ask first. Evidence: `probes/architecture-review/login-shell-files-mac.mjs` and its result.

## Supplemental Artifacts And Task Design Health

- `probes/macos`, `probes/linux`: purpose, links and status clear; consistent with the design. `Pass`.
- Health assessment (feature, no design issue, no refactor): present, evidence-backed. `Pass`.

## Data Contract And Persisted Data

| Field | Meaning, writer, reader | Lifecycle | Walked, example | Checked | Verdict |
| --- | --- | --- | --- | --- | --- |
| `workFolder` | Pass | Pass | Pass | Pass (P-1) | Pass |
| `withoutSandbox` | Pass | Pass | Pass | Pass (P-11, P-13) | Pass |

"Present only when it applies" matches `keysNotCopied` and the tool result rule. Persisted data `Not Affected`: `Pass` (`instance.json` stays `{pid}`).

## Spine Inventory

DS-001 to DS-004: readable, in call order, one owner per node, DS-002 attached at `EvaluationInstanceSandbox`. `Pass`.

## Ownership

| Check | Verdict | Evidence |
| --- | --- | --- |
| Boundary: `prepare` is the only entrance; the process owner learns only "a file to start through" | Pass | The launch file keeps pid and channel (P-8) |
| Reuse of existing capabilities | Pass | The workspace list, `shellWord` and the asset script are reused; nothing in the area makes a sandbox today |
| Overlap: environment, two owners | Pass | Different subjects; the second exists only with a sandbox; `EvaluationInstances` joins them |
| Overlap: folder names | Pass | `EvaluationInstanceFolder` alone |

## Dependency Graph

Module graph: `scripts/module-cycles/check.mjs` on `7ef7b6757b`, with stub files that hold the planned imports.

Planned graph explicit: `Pass`, with one `Low` (AR-006: one new import is missing in the table). The four files lie in the area's own folder; that layout gave 0 new pairs, exit 0 (round 1, stubs). Edges inside the same folder can't add a pair, and the planned ones close no circle between files, the missing one included: `evaluation-instance-folder.ts` imports none of the sandbox files.

| Common break | Added? | Evidence | Verdict |
| --- | --- | --- | --- |
| Cycle between modules | No | Flat layout: 0 new pairs | Pass |
| Edge back against a spine | No | - | Pass |
| Lower module depending on a higher one | No | - | Pass |
| Boundary bypass | No | - | Pass |
| Hidden dependency | No | Required, passed in by the composition | Pass |
| Unused or missing edge | No break; one edge is not written down | AR-006 | Pass (`Low`) |

## Interfaces, Structures, Files, Removal

- `prepare`, `EvaluationInstanceProcess.start(launcher)`, the two forms: one subject each, explicit identity, no empty indirection. `Pass`.
- One folders rule for both systems: `Pass`. "Sandbox", "closed" and "opened again" are used in one meaning; the glossary is updated. `Pass`.
- File responsibilities and placement: `Pass`. `antigravityCommand` in the answer of `environment` has one reader, `bringUp`.
- Removal: nothing is replaced, no dead code found in the touched files, the "not a locked box" sentence is replaced. Legacy: none; running without a sandbox is REQ-008. `Pass`.

## Change Safety, Examples, Design Walk

- Sequence and examples: `Pass`.
- Design walk, repeated: `Pass`, with these own checks:
  - Round 3, on the final rule and profile: a real server as an instance inside an instance on the Mac becomes healthy and reads a package from the outer work folder. A stuck inner program is ended from the outer sandbox through the server's own stop code (`terminateServerProcessTree`, then `SIGKILL`), while a program outside stays refused (P-16).
  - Rounds 2 and 3: `try-folders.sh` and `macos/try-group.sh` repeated on the Mac: linked settings, tools, packages, named programs and files work, their neighbours stay closed, and programs of the same process group are hidden and can't be ended (P-15).
  - Mac: the server's own calls through our `ps` (`ps -A -o pid=,ppid=,pgid=`, `ps -A -o pgid=,stat=`) and a signal to an own process group work.
  - Linux: the planned argument order works in our image: own list, own `/tmp`, a package below `/tmp` opened again, a closed file, an opened folder inside a hidden data folder, git, sudo as root, a second `bwrap` inside.
  - WSL: Windows drives and interop are off in the app's Linux (`autobyteus-web/docs/electron_packaging.md:247-248`), so nothing of the user's Windows folders is open there.
  - UC-006, UC-007: every failure of `prepare` ends in one outcome. A left process is found by its folder in both forms. The temporary folder goes first, so a removal cut short is found again.

## Material Premise Validation

### P-A: a settings file in the home folder is a link into a visible folder

- Protects: REQ-004, UC-008. Basis: `User`.
- Who and why: a user who keeps his settings files in one folder (`~/dotfiles`, in git) and links them into the home folder, a common way to have them on several computers. No coincidence is needed. On this Mac, links from hidden into visible folders exist too (in `~/.claude/commands`, `~/.gemini/config/skills`).
- Path: `start_evaluation_instance` -> `~/dotfiles` closed (rule 1) -> the agent runs `git`.
- Consequence: on the Mac every git command ends with `fatal: unable to access '~/.gitconfig': Operation not permitted`. On Linux the settings are silently missing.
- Reachability: `Reachable`.

### P-B: an agent in an evaluation instance starts an evaluation instance

- Protects: REQ-004 ("everything else stays as today"), UC-001. Basis: `User`.
- Who and why: someone who improves the `agent-package-creator`, the agent that has these two tools and whose skill tells it to use them. Testing this agent was done on 2026-12-30 (with an app copy).
- Path: evaluator -> instance with the package -> the tested Creator builds a package in its work folder and calls `start_evaluation_instance` with it -> the inner instance's folders lie in the outer one's temporary folder.
- Consequence: nothing in today's code prevents it; with the first two revisions of the design it failed on the Mac (AR-004), with `SR-005` it works. On Linux the whole temporary folder counts as closed, so the package is opened again.
- Reachability: `Reachable`.

## Unresolved Gaps

None. No question for the user: the one of SR-007 is withdrawn, since REQ-002, REQ-006 and AC-004 hold as approved.

## Review Decision

`Pass`. The change of `SR-008` is ready for implementation. No High or Medium finding is open and there is no new one; AR-006 (`Low`) remains in the design's table only.

## Findings

Resolved: AR-001 to AR-005 (see the revision record).

### AR-006 (Low, category 6): one new import is missing in the Dependency Rules

- Type: `Design Impact` in the document only. Protects: UC-001. Scope: `Within Approved Scope`; approved behavior changes: `No`.
- `sandbox-folders.ts` now needs the two name patterns, which `evaluation-instance-folder.ts` owns ("The folders rule", the paragraph on the Mac). The table allows `sandbox-folders.ts` only the import from `evaluation-instance-process.ts`.
- Why it matters: without that row, someone could write the patterns a second time to follow the table. The rule and the profile have to use the same ones.
- Status in round 4: done in the code (`sandbox-folders.ts:4`; code review, AR-006), the table still lacks the row. Nothing is left for implementation.
- Update: read the table with this row added: `sandbox-folders.ts` -> `evaluation-instance-folder.ts` (the name patterns), allowed. No new review round.
- Recipient: `/solution_designer`, at his next edit of the design.

## Review Scorecard

| # | Category | Score | Open findings |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | - |
| 2 | Data Contract And Persisted Data | 10 | - |
| 3 | Data-Flow Spines | 10 | - |
| 4 | Boundary Encapsulation | 10 | - |
| 5 | Ownership Overlap And Reuse | 10 | - |
| 6 | Dependency Graph | 9.5 | AR-006 |
| 7 | Interface Boundaries | 10 | - |
| 8 | Shared Structures | 10 | - |
| 9 | Owner-To-File Mapping | 10 | - |
| 10 | Removal And Legacy | 10 | - |
| 11 | Design Walk | 10 | - |

Categories 1, 9, 10 and 11 were checked again for `SR-008`; the others are carried from ARCH-REV-003. Overall 9.95/10. The pass bar, 9.5 in every category, is met.

## Classification And Recipient

`Pass` -> `/implementation_engineer`; information to `/solution_designer`.

## Residual Risks (not needed for a pass)

- The Mac's sandbox has only run on macOS 26. DEC-007 asks for one run on the oldest macOS runner. GitHub announced the end of `macos-14` for 2026-11-02, so that is probably `macos-15`, which this repository already uses. macOS 12 to 14 then stay untried.
- R-1 (real Linux app image) and R-2 (added account) stay open for validation, as the design says.
- The two known limits of round 1 (a program's own sandbox on the Mac, `sudo` as a normal user on Linux) are now in the guidance for the module document.
- Codex with full access on the Mac (DEC-004) also applies when tools are not approved automatically; it may then ask less often than in the app.
- In our Docker image the home folder is `/root`, so a project in `/home/autobyteus/workspace` is closed only when it is registered. This follows DEC-001.
- On the Mac, what a stuck inner instance had started itself is not ended with it. The design names this limit.
- Accepted as the design records it: links two or more levels below a hidden folder are not opened; a workspace registered outside the home folder is unknown to an inner instance on the Mac.

## Latest Authoritative Result

- Decision: `Pass` (`ARCH-REV-004`, round 4, `SR-008`)
- Material-premise gate: `Pass` (P-A and P-B reachable)
- Score: 9.95/10; Dependency Graph 9.5 (AR-006 Low); all other categories 10
