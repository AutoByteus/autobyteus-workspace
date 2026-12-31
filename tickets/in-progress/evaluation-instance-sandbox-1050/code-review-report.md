# Code Review Report: autobyteus-1050, evaluation instances in a light sandbox

Paths without a root are in `autobyteus-server-ts/`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Reviewed as context: `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `design-review-report.md`, `follow-ups.md`, `implementation-handoff.md`, `probes/`; repository `DESIGN.md` (mandatory rules)
- Relevant revisions: `SR-005` (built), `SR-006` (evidence); `ARCH-REV-003`; `IR-001` to `IR-003`
- Code Review Revision Record: `code-review-revision-record.md`; current: `CRR-003`
- Current Review Round: 3. Review Scope: `Targeted Delta Review`. Prior round: 2 (`CRR-002`, `Fail`). Latest authoritative round: 3
- Review Scope Evidence: `df423d42c0..e181f71074` changes only what CR-002 named: the `mktemp` stand-in, its unit test, the module document. No interface, data shape or spine changes
- Trigger: `/implementation_engineer`, IR-003
- Reviewed: round 1 `7ef7b6757b..9254f2c3cc`, round 2 `71505af026..af02bc57a0`, round 3 `df423d42c0..e181f71074`, outside `tickets/`; last source change `e181f71074`. `origin/personal` is one documentation commit ahead (`ccaac1c5e4`), no common file
- Failure-origin and delivery fields: `N/A`

## Routing Classification Review

`Medium` / `High`, confirmed: it decides what an instance's programs see and reach, changes the process start and a tool's answer. Independent source review required: `Yes`.

## Review Scope

- Reviewed: the four sandbox files, the three `macos-commands`, the nine changed source files, the build script, documents, all changed tests.
- Own checks on this Mac, with the built `dist` of the worktree and the real `sandbox-exec` (invented home, removed afterwards): `mktemp` in three forms, Python's temporary folder, closed files under another spelling and under `/System/Volumes/Data`, starting a program from a closed folder, more forms of `ps` and `pgrep`; `check:module-cycles --ticket`; `gitleaks` over the 14 commits (no leak).
- Round 2: the shipped `mktemp` stand-in with 19 forms on this Mac (macOS 26.7); the same stand-in with the `mktemp` of macOS 13, compiled from Apple's published source.
- Round 3: 23 forms of `mktemp` through the shipped stand-in, with this Mac's program and with the one of macOS 12.4 (compiled from `shell_cmds-240.100.15`); Apple's `path_helper` source of 12.4, 13.0, 13 (last tag) and 14.0; login shells on this Mac under a trial rule (CR-003).
- Not repeated: the recorded checks of the handoff (IMP-50 to IMP-60 for round 3). No source changed after `e181f71074`.

## Use Cases And Behavior Basis

- Behavior basis: `Confirmed`. No newly discovered behavior, no open ambiguity.

| UC ID | Status | Implementation Path And Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `evaluation-instances.ts` `bringUp`: folder, environment, `prepare`, `assertStarting`, start through `launcher`, answer with `workFolder` |
| UC-002 | Confirmed as basis; **not met in login shells on macOS 12 and 13**, CR-003 | Mac: `macos-sandbox.ts` rules and `macos-commands/`; Linux: `--unshare-pid --proc /proc`. Own trials: the forms of `ps` and `pgrep` tried show own programs only |
| UC-003 | Confirmed as basis; **the same gap for `mktemp` in login shells on macOS 12 and 13**, CR-003 | Folders: correct. Own temporary folder: right in all other shells on every supported macOS |
| UC-004 | Confirmed | Other instances closed by name pattern (Mac), by the replaced temporary folder (Linux) |
| UC-005, UC-007 | Confirmed | `EvaluationInstanceFolder.remove`: the temporary folder first, then the main one; sweep finds the main folder by name |
| UC-006 | Confirmed | Every failure in `prepare` ends in `withoutSandbox`; start without launcher and without the sandbox's environment |
| UC-008 | Confirmed | Points 2, 3 and 6 of the rule; `antigravityCommand` as `programFiles`. Real account still open (R-2) |
| UC-009 | Confirmed | Refusals come before `prepare`, unchanged |

## Supported Product Scenario And Reachability Gate

| ID | UC | Kind | Actor, goal, entry | Path and outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-003 | System | A tested agent needs a scratch file or folder and runs `mktemp` or `mktemp -d` | agent's shell -> `/usr/bin/mktemp` -> should be in the instance's own temporary folder (REQ-006) | 5,511 uses in 838,003 commands of this node's agent journals, 3,788 without a template or `-t`; more than `pgrep` (3,368) | Supported Normal Scenario | Use |
| S-2 | UC-001 | User | A node run from source in `~/autobyteus_org`, or a packaged app, starts an instance | `serverPackage` -> what is opened around the server | IMP-23, 29, 30, 31 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| ID | Observation | Basis | Reality check | Consequence and evidence | Disposition | Reason |
| --- | --- | --- | --- | --- | --- | --- |
| C-1 (round 1) | On the Mac `mktemp` ignores `TMPDIR` and leads to the user's shared temporary folder | S-1, REQ-006, REQ-007 | Any agent in an ordinary shell command; no coincidence | Measured inside the real sandbox, below | `Promote`, this ticket | CR-001, resolved |
| C-8 (round 2) | The stand-in passes `--tmpdir`, which `mktemp` has only since macOS 14 | S-1, REQ-004, REQ-006 | Anyone who runs evaluations on a Mac with macOS 12 or 13; the app's own minimum is 12.0. No coincidence | Measured with the macOS 13 source | `Promote`, this ticket | CR-002, resolved |
| C-10 (round 3) | `path_helper` reads `PATH_HELPER_ROOT` only since macOS 14; before, a login shell puts the system's folders ahead of `commands/` | AC-004 (login shells), REQ-002, REQ-006 | An agent on a Mac with macOS 12 or 13 whose runtime runs commands in a login shell, as `bash -lc` and `zsh -lc` do; the app's minimum is 12.0. No coincidence | IMP-54, and Apple's source, below | `Promote`, this ticket | CR-003 |
| C-9 (round 2) | `mktemp -t foo z.XXXX` (a prefix and a template together) still uses the shared folder for the first of its two files | REQ-006 | Nobody known: the call makes two files | Own trial | `Reject` | No evidence that anyone does it |
| C-2 | `serverPackage` differs from the design's climb | S-2, REQ-003 | — | The handoff's reasons hold: the design's rule reopened more than needed, and for a checkout directly in the home folder too little. The code opens the app's `Contents`, or the checkout and nothing around it; a link check found no `node_modules` link of this worktree that leads out of it, IMP-23 none for the app | `Reject` | Deviation recorded, reason holds. The spec's point 5 is now older than the code and the module document |
| C-3 | A command run by `dash` reaches the real `ps`, `pgrep`, `top` | AC-004 | An agent would have to start `dash` and name `/bin/ps` by its path; `/bin/ps` by path is 10 of 12,215 calls | AC-004 names `sh`, `bash`, `zsh`, login shells, Node: all refused; signals stay refused (IMP-39). Not a protection against a hostile agent | `Reject` | Approved profile, documented as a known limit |
| C-4 | Linux: when the temporary folder itself is a registered workspace, it is replaced and then closed again, so `/tmp` is an empty one without the bits `apt` needs | REQ-006 | Nobody known: none of this node's 23 registered workspaces is a temporary folder | A caller's own `/tmp` workspace | `Reject` | No evidence that anyone does it |
| C-5 | `follow` keeps the spelling of a name; on the Mac `~/Tools/bin` in `PATH` for a folder `tools` is not opened again | REQ-004 | Someone who spells his own folder in two ways; no such entry in this node's `PATH` | The tool is not found inside. Closed folders stay closed under every spelling (tried) | `Reject` | No evidence; closing is not affected |
| C-6 | `macos-sandbox.ts` and `sandbox-folders.ts` each have a two-line `isClosed` | Principle 10 | Structural | The list and the patterns have one owner each; the Mac form writes the patterns into the profile itself, as the design decided | `Reject` | No rule is written twice |
| C-7 | Two imports outside the design's table (`RUNTIME_ACCOUNTS_FOLDER`, `inside`) | Dependency Rules | Structural | Both reuse the one owner instead of copying a name or a rule; no new folder pair | `Reject` | Deviation recorded, reason holds |

## Structural / Design Checks

| Check | Category | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness of each use case | 1 | `Fail` | CR-003; all other paths traced and correct |
| Behavior-defining supplements | 1 | `N/A` | none |
| Data contract | 2 | `Pass` | `workFolder` always, `withoutSandbox` only without a sandbox; `instance.json` unchanged |
| Persisted-data decision | 2 | `Pass` | `Not Affected` |
| Reusable structures; tightness | 2 | `Pass` | One folders rule for both systems; `closedAgain`, `openedOnceMore`, `hidden` each have a reader |
| Spines preserved | 3 | `Pass` | DS-001 to DS-004 in the design's order |
| Off-spine concerns | 3 | `Pass` | |
| Design health assessment | 4 | `Pass` | |
| Ownership, reuse, coordination, duplication | 4 | `Pass` | `workspace-manager` list, `shellWord`, asset script reused; name patterns only in `evaluation-instance-folder.ts` (AR-006 done); C-6 |
| Empty indirection; Authoritative Boundary Rule | 4 | `Pass` | `prepare` is the only entrance |
| Dependency graph | 5 | `Pass — deviation recorded, reason holds` | `check:module-cycles --ticket`: 0 new pairs, no finding, exit 0; C-7. No circle between the files |
| Visible dependencies | 5 | `Pass` | `sandbox` required and passed in by the composition |
| Interfaces | 6 | `Pass` | |
| Files, placement, layout | 7 | `Pass` | Round 2: `macos-commands/mktemp` lies with the other stand-ins; the file beyond the design's list is recorded (handoff, deviation 6) |
| Naming | 8 | `Pass` | Glossary updated |
| Patch-on-patch | 9 | `Pass` | The two fixes of point 5 reshaped one function |
| Test scenarios and assertions | 11 | `Pass` | The new `mktemp` case covers the forms in `sh`, login shells and Node. Round 3 adds a system program that knows only the options of macOS 12; it failed on the version before (IMP-50) |
| Fixtures; stale tests | 11 | `Pass` | |
| Tests outside the picked groups | 11 | `Pass` | None |
| Folder and name of added tests | 11 | `Pass` | Two new files in `tests/unit/evaluation-instances/` |
| Catalog entries and check | 11 | `Pass` | Two lines updated; IMP-37 `OK` |
| Group Evaluation | 11 | `Pass` | `evaluation-instances`, 7 to 9 files, one feature: right |
| API/E2E readiness | 11 | `Pass` | After CR-003 is decided |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` added | Structure, placement | Action |
| --- | --- | --- | --- | --- | --- | --- |
| `src/evaluation-instances/sandbox-folders.ts` | 0 | 186 | Pass | Pass | Pass | - |
| `src/evaluation-instances/macos-sandbox.ts` | 0 | 83 | Pass | Pass | Pass | - |
| `src/evaluation-instances/evaluation-instance-sandbox.ts` | 0 | 68 | Pass | Pass | Pass | - |
| `src/evaluation-instances/linux-sandbox.ts` | 0 | 34 | Pass | Pass | Pass | - |
| `src/evaluation-instances/macos-commands/{ps,pgrep,top,mktemp}` | 0 | 37, 62, 3, 29 | Pass | Pass | Pass | - |
| `src/evaluation-instances/evaluation-instance-folder.ts` | 75 | 130 | Pass | Pass | Pass | - |
| `src/evaluation-instances/evaluation-instances.ts` | 231 | 240 | Pass | Pass | Pass | - |
| `src/evaluation-instances/evaluation-instance-{calls,process,model-access}.ts` | 51, 111, 142 | 55, 114, 146 | Pass | Pass | Pass | - |
| `src/compositions/build-studio-server.ts` | 500 | 500 | Pass, at the limit, not grown | Pass | Pass | - |
| `src/compositions/evaluation-instance-composition.ts` | 67 | 78 | Pass | Pass | Pass | - |
| `src/agent-tools/evaluation-instances/evaluation-instance-tool-contract.ts` | 68 | 69 | Pass | Pass | Pass | - |
| `src/runtime-management/runtime-accounts/runtime-accounts.ts` | 219 | 221 | Pass | Pass | Pass | - |
| `scripts/copy-build-assets.mjs` | 21 | 26 | Pass | Pass | Pass | - |

## Legacy / Backward-Compatibility Verdict

No compatibility mechanism, no old behavior kept (starting without a sandbox is REQ-008), no dead code found in the touched files: `Pass`. Dead items: none.

## Docs-Impact Verdict

Docs impact: `Yes`, done in the module document, `node_access_model.md`, `GLOSSARY.md`, `TEST-CATALOG.md`. Round 2 added the temporary folder and the Known Limits line for Java, Swift and the full path: right.

## Additional Material Premise Validation

P-A and P-B of the architecture review: `Confirmed`. None new.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-003 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | - |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | - |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | - |
| 5 | `Dependency Graph And Direction` | 10 | - |
| 6 | `API / Interface / Query / Command Clarity` | 10 | - |
| 7 | `Separation Of Concerns And File Placement` | 10 | - |
| 8 | `Naming Quality And Local Readability` | 10 | - |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | - |
| 10 | `Cleanup Completeness` | 10 | - |
| 11 | `Tests And API/E2E Readiness` | 10 | - |

Overall 9.7/10. Below the bar in category 1. Categories 2 to 6 and 8 to 10 carried from CRR-001; 1, 7 and 11 checked again for the change.

## Findings

### CR-003 (High, category 1): on macOS 12 and 13 a login shell in an instance finds the system's `ps`, `pgrep`, `top` and `mktemp`

- Found by the implementation engineer (IR-003, IMP-54) and confirmed here. Protects: AC-004, which names login shells; REQ-002, REQ-006; UC-002, UC-003. Candidate C-10.
- Problem: the design puts `commands/` first in login shells through `PATH_HELPER_ROOT` (design spec, "Mac", environment; P-4). Apple's `path_helper` does not know that name in macOS 12.4 (`shell_cmds-240.100.15`), 13.0 (`-278`) and the last 13 tag (`-279.120.2`): 0 places in the source; macOS 14.0 (`-302.0.1`) has it. The app runs from macOS 12.0. P-4 was measured on macOS 26 only.
- Consequence (IMP-54): there `ps` and `top` end with 126, `pgrep` finds nothing, not even an own program, and `mktemp` leads to the shared folder. Nothing outside the instance is shown or signalled. Other shells are right.
- Required action: the Solution Designer decides, since the mechanism is the design's and AC-004 the approved criterion: another mechanism, or an approved limit for macOS 12 and 13. The Known Limits line written in IR-003 does not replace that decision.
- A lead, tried on this Mac only: `(deny process-exec* (literal "/usr/libexec/path_helper"))` in the profile. `/etc/zprofile` and `/etc/profile` ask `[ -x /usr/libexec/path_helper ]` first, so they skip it and the shell keeps the `PATH` it was given. `zsh -lc`, `bash -lc` and `zsh -lic`, with this user's profile files, then found `commands/ps`; without the rule they found `/bin/ps`. It would not depend on the macOS version, and `PATH_HELPER_ROOT` and the `paths/` folder could go. Its price: folders that only `/etc/paths` or `/etc/paths.d` name are missing when the node's own `PATH` does not have them.
- Classification: `Design Impact`, `/solution_designer`.

Resolved: CR-001, CR-002 (see the revision record).

## Follow-ups

None added. FU-001 to FU-004 read; their place and "not urgent" are right.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`. The code of IR-003 needs no correction of its own.

## Residual Risks

- Every Mac check ran on macOS 26. The profile's rules on macOS 12 to 15 are not tried; if a system refuses the profile, the check before the start says so and the instance starts without a sandbox.
- Not run by anyone yet: real runtimes, a real added account (R-2), the real Linux app image (R-1, AC-010), an installed desktop app, Windows.
- `copy-build-assets.mjs` changed, so TESTING.md asks for a build-only release run before the merge; it needs the pushed branch. A new stand-in goes through the same folder copy.
- The check before the start proves only a shell; a layout the folders rule misses refuses the start.

## Latest Authoritative Result

- Review Decision: `Fail` (`CRR-003`, round 3)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`. Material-Premise Gate: `Pass`
- Score: 9.7/10; category 1: 7 (CR-003); all others 10
- Recommended Recipient: `/solution_designer`
- Notes: CR-001 and CR-002 are resolved. Point 5 as built (C-2) and the `dash` limit (C-3) stay accepted.
