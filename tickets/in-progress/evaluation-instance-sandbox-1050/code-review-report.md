# Code Review Report: autobyteus-1050, evaluation instances in a light sandbox

Paths without a root are in `autobyteus-server-ts/`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Reviewed as context: `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `design-review-report.md`, `follow-ups.md`, `implementation-handoff.md`, `probes/`; repository `DESIGN.md` (mandatory rules)
- Relevant revisions: `SR-005` (built), `SR-006` (evidence); `ARCH-REV-003`; `IR-001`
- Code Review Revision Record: `code-review-revision-record.md`; current: `CRR-001`
- Current Review Round: 1. Review Scope: `Full Review`. Prior round: none. Latest authoritative round: 1
- Trigger: `/implementation_engineer`, IR-001
- Reviewed: `7ef7b6757b..9254f2c3cc` outside `tickets/`; last source change `9debbd0313`. `origin/personal` is one documentation commit ahead (`ccaac1c5e4`), no common file
- Failure-origin and delivery fields: `N/A`

## Routing Classification Review

`Medium` / `High`, confirmed: it decides what an instance's programs see and reach, changes the process start and a tool's answer. Independent source review required: `Yes`.

## Review Scope

- Reviewed: the four sandbox files, the three `macos-commands`, the nine changed source files, the build script, documents, all changed tests.
- Own checks on this Mac, with the built `dist` of the worktree and the real `sandbox-exec` (invented home, removed afterwards): `mktemp` in three forms, Python's temporary folder, closed files under another spelling and under `/System/Volumes/Data`, starting a program from a closed folder, more forms of `ps` and `pgrep`; `check:module-cycles --ticket`; `gitleaks` over the 14 commits (no leak).
- Not repeated: the recorded checks of the handoff. No source changed after `9debbd0313`.

## Use Cases And Behavior Basis

- Behavior basis: `Confirmed`. No newly discovered behavior, no open ambiguity.

| UC ID | Status | Implementation Path And Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `evaluation-instances.ts` `bringUp`: folder, environment, `prepare`, `assertStarting`, start through `launcher`, answer with `workFolder` |
| UC-002 | Confirmed | Mac: `macos-sandbox.ts` rules and `macos-commands/`; Linux: `--unshare-pid --proc /proc`. Own trials: the forms of `ps` and `pgrep` tried show own programs only |
| UC-003 | Confirmed as basis; **the code misses a part of it on the Mac** | Folders: correct. Own temporary folder: `mktemp` does not lead there, CR-001 |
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
| C-1 | On the Mac `mktemp` ignores `TMPDIR` and leads to the user's shared temporary folder | S-1, REQ-006, REQ-007 | Any agent in an ordinary shell command; no coincidence | Measured inside the real sandbox, below | `Promote`, this ticket | CR-001 |
| C-2 | `serverPackage` differs from the design's climb | S-2, REQ-003 | — | The handoff's reasons hold: the design's rule reopened more than needed, and for a checkout directly in the home folder too little. The code opens the app's `Contents`, or the checkout and nothing around it; a link check found no `node_modules` link of this worktree that leads out of it, IMP-23 none for the app | `Reject` | Deviation recorded, reason holds. The spec's point 5 is now older than the code and the module document |
| C-3 | A command run by `dash` reaches the real `ps`, `pgrep`, `top` | AC-004 | An agent would have to start `dash` and name `/bin/ps` by its path; `/bin/ps` by path is 10 of 12,215 calls | AC-004 names `sh`, `bash`, `zsh`, login shells, Node: all refused; signals stay refused (IMP-39). Not a protection against a hostile agent | `Reject` | Approved profile, documented as a known limit |
| C-4 | Linux: when the temporary folder itself is a registered workspace, it is replaced and then closed again, so `/tmp` is an empty one without the bits `apt` needs | REQ-006 | Nobody known: none of this node's 23 registered workspaces is a temporary folder | A caller's own `/tmp` workspace | `Reject` | No evidence that anyone does it |
| C-5 | `follow` keeps the spelling of a name; on the Mac `~/Tools/bin` in `PATH` for a folder `tools` is not opened again | REQ-004 | Someone who spells his own folder in two ways; no such entry in this node's `PATH` | The tool is not found inside. Closed folders stay closed under every spelling (tried) | `Reject` | No evidence; closing is not affected |
| C-6 | `macos-sandbox.ts` and `sandbox-folders.ts` each have a two-line `isClosed` | Principle 10 | Structural | The list and the patterns have one owner each; the Mac form writes the patterns into the profile itself, as the design decided | `Reject` | No rule is written twice |
| C-7 | Two imports outside the design's table (`RUNTIME_ACCOUNTS_FOLDER`, `inside`) | Dependency Rules | Structural | Both reuse the one owner instead of copying a name or a rule; no new folder pair | `Reject` | Deviation recorded, reason holds |

## Structural / Design Checks

| Check | Category | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness of each use case | 1 | `Fail` | CR-001; all other paths traced and correct |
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
| Files, placement, layout | 7 | `Pass` | |
| Naming | 8 | `Pass` | Glossary updated |
| Patch-on-patch | 9 | `Pass` | The two fixes of point 5 reshaped one function |
| Test scenarios and assertions | 11 | `Pass` | The missing `mktemp` case belongs to CR-001 |
| Fixtures; stale tests | 11 | `Pass` | |
| Tests outside the picked groups | 11 | `Pass` | None |
| Folder and name of added tests | 11 | `Pass` | Two new files in `tests/unit/evaluation-instances/` |
| Catalog entries and check | 11 | `Pass` | Two lines updated; IMP-37 `OK` |
| Group Evaluation | 11 | `Pass` | `evaluation-instances`, 7 to 9 files, one feature: right |
| API/E2E readiness | 11 | `Pass` | After CR-001 |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` added | Structure, placement | Action |
| --- | --- | --- | --- | --- | --- | --- |
| `src/evaluation-instances/sandbox-folders.ts` | 0 | 186 | Pass | Pass | Pass | - |
| `src/evaluation-instances/macos-sandbox.ts` | 0 | 82 | Pass | Pass | Pass | - |
| `src/evaluation-instances/evaluation-instance-sandbox.ts` | 0 | 68 | Pass | Pass | Pass | - |
| `src/evaluation-instances/linux-sandbox.ts` | 0 | 34 | Pass | Pass | Pass | - |
| `src/evaluation-instances/macos-commands/{ps,pgrep,top}` | 0 | 37, 62, 3 | Pass | Pass | Pass | - |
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

Docs impact: `Yes`, done in the module document, `node_access_model.md`, `GLOSSARY.md`, `TEST-CATALOG.md`. CR-001 touches the module document again.

## Additional Material Premise Validation

P-A and P-B of the architecture review: `Confirmed`. None new.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-001 |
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

Overall 9.7/10. Below the bar in category 1.

## Findings

### CR-001 (High, category 1): on the Mac `mktemp` does not use the instance's own temporary folder

- Protects: REQ-006 ("the usual ways to ask for one lead there"), UC-003; REQ-007 for what stays behind. Candidate C-1, scenario S-1.
- Problem: `macos-sandbox.ts:80-83` sets `TMPDIR` and two other names. The Mac's `mktemp` does not ask `TMPDIR` first: without a template, and with `-t`, it takes the system's per-user folder (`man mktemp`: `_CS_DARWIN_USER_TEMP_DIR`, `TMPDIR` only as a fallback). Measured inside the real sandbox of the built code:

  ```text
  TMPDIR=/private/tmp/ei_0123456789
  mktemp -d    -> /var/folders/…/T/tmp.XrLArhgaOG
  mktemp       -> /var/folders/…/T/tmp.kwjPY4cAyl
  mktemp -t x  -> /var/folders/…/T/x.aieNSgWx3k
  python3 tempfile.gettempdir() -> /private/tmp/ei_0123456789
  ```

- Consequence: a tested agent's scratch files lie in the folder it shares with the user's programs and every other instance, open to all of them, and stay there after the stop. The tool's text and the module document promise the opposite. It is the most common way an agent asks for a temporary folder (S-1), so nearly every evaluation on a Mac meets it. No test or probe tried it: all use `$TMPDIR`.
- Required action: `mktemp`, `mktemp -d` and `mktemp -t <prefix>` (joined letters such as `-dt` too) lead to the own temporary folder; calls with a template of their own stay as they are. A small stand-in in `macos-commands/`, as for `ps`, does it: a trial one that adds `"$TMPDIR/<prefix>.XXXXXXXXXX"` when there is no template gave the right folder in all these forms. Closing the shared folder in the profile does not: `mktemp` then ends with "Operation not permitted" instead of falling back. Add the forms to the "inside the sandbox" unit test, and to the module document's list of commands. Java asks the system the same way (`java.io.tmpdir`); one line in Known Limits is enough for that.
- Classification: `Local Fix`, `/implementation_engineer`. The approved behavior and the owners stay; the design's file list gains one program, to be noted in the handoff.

## Follow-ups

None added. FU-001 to FU-004 read; their place and "not urgent" are right.

## Classification

`Local Fix`

## Recommended Recipient

`/implementation_engineer`; the fix returns to this review.

## Residual Risks

- Not run by anyone yet: real runtimes, a real added account (R-2), the real Linux app image (R-1, AC-010), an installed desktop app, Windows.
- `copy-build-assets.mjs` changed, so TESTING.md asks for a build-only release run before the merge; it needs the pushed branch. A new stand-in goes through the same folder copy.
- The check before the start proves only a shell; a layout the folders rule misses refuses the start.

## Latest Authoritative Result

- Review Decision: `Fail` (`CRR-001`, round 1)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`. Material-Premise Gate: `Pass`
- Score: 9.7/10; category 1: 7 (CR-001); all others 10
- Recommended Recipient: `/implementation_engineer`
- Notes: both questions of the handoff are answered: point 5 is accepted as built (C-2), the `dash` limit is accepted as documented (C-3).
