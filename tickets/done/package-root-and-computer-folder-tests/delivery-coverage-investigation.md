# Delivery coverage investigation · autobyteus-98 Round 14 (autobyteus-109) · package-root-and-computer-folder-tests

Rerun plan for delivery, by impact (TESTING.md "Rerun by impact", the version on the base `86a04b4aec`: `TESTING.md` is the same blob `298591eb8d7f` as in the last five rounds). Written 2026-12-15 05:18 UTC, before any delivery check ran. Results are in [DR-001-integration.log](evidence/DR-001-integration.log).

## Inputs

| Item | Value |
| --- | --- |
| Ticket branch | `codex/package-root-and-computer-folder-tests` |
| Ticket head before the integration | `95fbb5cbf69597b3b0a3184f8c196384d94c5e1d`: API/E2E's Pass (documents only) on the validated commit `cfc8651b40fbb10fe6689d670a84398e370f0b68` (the code review's commit, documents only on top of `a4656d09bd`). The product tree is the implementer's merge `837f5d521d` (`git diff --name-only 837f5d521d 95fbb5cbf6 -- . ':!tickets'` and the same against `cfc8651b40` are both empty) |
| Bootstrap base (merge-base) | `21ca4244b74bd80027eabc3cbb9a5f2fe1b8d019` (the base the implementer merged and API/E2E validated against) |
| `origin/personal`, fetched at the start of this delivery (05:16 UTC) | `86a04b4aecc19e5b2ef62b9f755c0ef87fb35788`: **moved** by two commits after the bootstrap base, `fbc8f0c305` and `86a04b4aec` (the same two API/E2E reported in its API-16) |
| Integration | The latest base was merged into the ticket branch before any delivery edit, with a `--no-ff` merge and a message file (no `-q`): **`a7c83a60cdfedf98c95754554f1870a4ba7f965a`**, first parent `95fbb5cbf6` (the ticket head), second parent `86a04b4aec` (the base). The tracked tree was clean and `git stash create` exited 0 before the merge; it ended with exit 0 and no conflict. The untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` folders are build output left by an earlier stage, not mine and not staged |

## Sets

- **Own** (`git diff --no-renames --name-only <merge-base> 95fbb5cbf6`): 158 paths. 1 is product: `autobyteus-server-ts/tests/unit/agent-package-definitions/unreadable-package-root.test.ts` (+46 −2: a stand-in for root's unreadable folder, active only where a probe shows that the process can read a `0o000` folder; the file's 9 pre-existing `expect(` lines are unchanged). 0 paths under `src`. 157 are this ticket's folder.
- **Incoming** (`git diff --no-renames --name-only 21ca4244b7 86a04b4aec`): 17 paths, all under `tickets/done/` (`anthropic-thinking-prefix-binding` 3 + 6 evidence, `autobyteus-344-harnesses-on-every-node` 3 + 5 evidence). 0 paths outside `tickets/`: no source, no test, no manifest, lockfile, workflow, script, Dockerfile or guide. The paths the merge added to the ticket head (`git diff --name-only 95fbb5cbf6 a7c83a60cd`) are the same 17 (sorted-list md5 `b2638ca9aaee` for both).
- **Both:** none (own and incoming share no path).

## Reads that decide the groups

- The integrated tree is exactly the tree API/E2E validated, plus API/E2E's documents, plus 17 archived documents of two other tickets.
- Guides: `RELEASE.md`, `TESTING.md`, `DESIGN.md`, `GLOSSARY.md` and `TEST-CATALOG.md` are the same blobs on the base `21ca4244b7` and on the integrated head (`5c1795228add`, `298591eb8d7f`, `d142f0abb7b7`, `875afa5f2c7a`, `511d94380e05`): nothing came in.
- The changed test file has no importer (`git grep` in `autobyteus-server-ts` finds none): nothing else loads it.
- Release path: this ticket changes one test file of `autobyteus-server-ts`, not one of the four SDK packages. The SDK workflow's path filter (the four SDK package folders, `scripts/application-sdk/**`, `scripts/tests/test_application_sdk_release_workflow.py`, its own workflow file, `pnpm-lock.yaml`) matches 0 of the ticket's 158 paths, so RELEASE.md's "Application SDK packages (npm) > Dry run" does **not** apply, no branch push is needed and the push to `personal` starts no SDK run. `autobyteus-server-ts` stays at 0.1.1; no manifest, lockfile or workflow file is in the diff. The two incoming tickets are releases of their own (the beta records); the push of this ticket creates no release.
- The ticket adds no test file and may add no test name; `pnpm check:test-catalog` is a cheap gate and runs.
- The `.tmp-tests/` trap of the devkit rounds does not apply; the module-cycle check still runs first. The ticket changes no `src` import and no import statement outside a test file, so I expect the cycle counts API/E2E recorded: server `src` 83/672/76, 306/1944/113, 397/2485/133 and totals 90 / 225 / 259 (API/E2E recorded the same counts at the tip `21ca4244b7` itself, API-04b, so a ticket that changes no import leaves them equal to the base's; 0 new, none gone). The 17 incoming documents cannot move them; the run on the integrated head proves it.

## Plan

| Group | Meaning | Decision |
| --- | --- | --- |
| 1 | Cheap gates | Run on the integrated head now, and again on the final merge commit: strict `pnpm check:module-cycles` first (the counts above, 0 new); `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `pnpm check:test-catalog`; `scripts/check_secrets.sh origin/personal..HEAD`; `git diff --check` with other roles' captured evidence excluded; the scope oracle (the product diff against the base is the one test path). |
| 1, typechecks | **Not rerun.** TESTING.md asks for both for a TypeScript change; both passed on this exact product tree (API/E2E: server 0 production errors, 848 test-file errors in 275 files; web 0 and 85 in 35 files; both equal to their baselines) and what came in is 17 documents. |
| 2 | Files in both sets | None. |
| 3 | Ticket tests on an incoming file | None: no incoming source or test file. |
| 4 | Incoming tests on a ticket file | None: no incoming test, and the ticket's one file has no importer. |
| 5 | Environment changes | None: no manifest, lockfile, workflow, script, Dockerfile or guide came in. |
| 6 | Lists both sides extend | None. |

Everything API/E2E ran stands on `cfc8651b40`: the file at the tip and at the head as real root, as a non-root user that keeps `CAP_DAC_OVERRIDE`, and as an ordinary user; the 16 mutants of the stand-in; the recordings of the probe and the refused reads; the fidelity table; the two folders `tests/unit/agent-package-definitions` and `tests/unit/computers`; the catalog groups; the whole `pnpm test:unit` as root and as an ordinary user, each failing file rerun at the tip; the module-cycle and typecheck runs; and the Secret Gate. The architecture review passes (ARCH-REV-001, ARCH-REV-002) and the code review pass (CRR-001) stand.

Not run by anyone: macOS and Windows (the real `chmod` decides there; the probe reads behavior), the gated live E2E of the computers (`tests/e2e/computers/*`: 10 files / 72 cases skipped by their gates; the refusals case SKL-L4 needs linux-x64, QEMU, downloads and network, and this box is aarch64 and offline), the web probe of the `others` group.

## Built outputs

The strict module-cycle check reads committed trees only. No built output is used by the planned cases; the two generated `dist/` folders in the worktree (backend SDK and SDK contracts) are untracked build output and are not staged.

## Refresh before the push

The base moves often (it already moved once in this round, by two documents-only commits, which is why the integration above exists). Delivery fetches again after the records are written, before the archive, and immediately before the push. If it moves again, the incoming set is computed as above and this plan gets a refresh section.
