# Round 13 · Docs sync · autobyteus-98 (autobyteus-108)

## DR-002 · 2026-12-15 UTC · Docs synchronized, unchanged by finalization

DEC-005 authorizes finalization only. No product or document change and no base movement since DR-001: `origin/personal` was `e6a31694c9` at every fetch up to the push. The merge `7d721e7bb6` carries the same tree as the ticket commit `d39db3fb32`. No long-lived document changed in this round.

---

## DR-001 · 2026-12-15 UTC · Docs synchronized (no long-lived document changes)

## Scope

- Ticket: autobyteus-108, Task 98 Round 13, `agent-runtime-node-installs-tests` (urgent: the 14 `AgentRuntimeNodeInstalls` cases that read the machine's installed agent runtimes). Small / Low, direct route plus the user's standing review rule (DEC-004): architecture review [ARCH-REV-001](design-review-report.md) Pass 10.0, code review [CRR-001](code-review-report.md) Pass 10/10, validation [API-REV-001](api-e2e-execution-coverage-report.md) Pass 95.3%.
- Trigger: API/E2E result for the validated product commit `a59fca83958b2e001a290ffc61d51dbad4cdd49d` (the code review's commit; its product tree equals the implementer's only product commit `a73084b7e9e96bdc39e9548d8ca6fad4bff1b06f`), reports in `3825708f58`, `b7f91610c2` and `2afa0a9935` (documents only): the ticket head `2afa0a9935780e11e056be31be8841ba7833c076`.
- Bootstrap base and integrated base: `origin/personal` `e6a31694c938ad2eb11b6416fc85313342c0f71c`, fetched at the start of this delivery (02:04 UTC) and again after the checks: unchanged, so no merge was needed.
- Post-integration verification: none was due (nothing incoming); the cheap gates ran on the ticket head: [DR-001 integration evidence](evidence/DR-001-integration.log), planned in [delivery-coverage-investigation.md](delivery-coverage-investigation.md).

## Why Docs Were Reviewed

The one product path is a test helper: `autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts` (+4 −1). The harness gets an empty test-owned folder `system-bin` and its start PATH becomes `[imageBin, systemBin]` instead of `[imageBin, "/usr/bin", "/bin"]`, so the cases of `agent-runtime-node-installs.test.ts` find only the fake image programs the test writes, not the `claude`, `codex` and `grok` that the AutoByteus image installs in `/usr/bin` (14 of the file's 26 cases failed on the base in this image). No source file changed (0 paths under `src`), no behavior, setting, API, storage, manifest, script or workflow. The design (SR-002) said no long-lived document needs a change; delivery checked that against the integrated tree.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md` (`:179`-`:212` the node installs and their start `PATH`; `:369`-`:378` the tests) | Describes the image copy found on the start `PATH`, the shims and the unit tests of the folder | No change | It describes source behavior that did not move: "an image copy found on the start `PATH`, or a store copy". The tests paragraph says the folder's unit tests run `AgentRuntimeNodeInstalls` "over fake image programs, a fake Node tarball and fake installs", which is exactly what the harness now does without the machine's own folders. |
| `GLOSSARY.md` (entry "Image copy / store copy", `:787`) | Names the image copy | No change | Still true. Blob `875afa5f2c7a`. |
| Every `*.md` outside `tickets/` (`git grep` over `node-installs-fixtures`, `agent-runtime-node-installs.test`, `node-installs-files.test`, `startPath`, `image copy`) | Find any document that describes the harness or its start PATH | No change | The only hits are the two above; none describes the test harness's PATH. |
| `TESTING.md` | Rerun by impact; both typechecks; the module-cycle gate; the unit layers | No change | Followed as written. The ticket's reports record no command that stopped working. Blob `298591eb8d7f`. |
| `TEST-CATALOG.md` | The ticket changes one helper and adds no test file or case | No change | `pnpm check:test-catalog` passes (3,614 files, 65 groups). Blob `511d94380e05`. |
| `DESIGN.md`, `RELEASE.md` | Folder and dependency rules; finalization and release rules | No change | Followed as is (no release, publish, version change or tag: DEC-001, DEC-005, Task 108); blobs `d142f0abb7b7` and `5c1795228add`. No new term. |

## Docs Updated

None.

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The node-installs harness stands in for the machine's system folders | The harness's start PATH lists only folders the test creates (its image folder, then an empty `system-bin`), so the cases pass the same on a machine or image that has agent runtimes in `/usr/bin` and on one that has none; the real PATH lookup keeps its own tests (`node-installs-files.test.ts`) and the gated container E2E | [design-spec.md](design-spec.md) (DEC-002, DEC-003), [investigation-notes.md](investigation-notes.md), [API/E2E report](api-e2e-execution-coverage-report.md) (API-08, API-09) | None: the helper's own comment carries it; no guide rule is added |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The harness start PATH `[imageBin, "/usr/bin", "/bin"]` | `[imageBin, systemBin]` with an empty, test-owned `system-bin` | The helper itself (`node-installs-fixtures.ts`, the comment on `systemBin`) |

## No-Impact Decision

Used. No long-lived document needs a change, because the ticket changes no source, setting, API or storage, and no document describes the test harness's PATH; the documents that mention image copies and the folder's unit tests describe behavior that did not move.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize under DEC-005 (archive, `--no-ff` merge, push to `personal`, checkout update, cleanup). No release, publish, version change or tag. No SDK dry run: the ticket touches no SDK package, so RELEASE.md's dry run and the SDK workflow's path filter do not apply.
- Notes: three follow-ups in [follow-ups.md](follow-ups.md), none a docs matter and none urgent: FU-001 (the architecture test `application-framework-boundaries.test.ts` scans the whole tree under the default 5 s timeout and timed out once under load), FU-002 (`agent-runtime-node-policy.test.ts` puts the real `/usr/bin:/bin` on PATH and starts the machine's own runtimes with `--version`) and FU-003 (the lookup's relative-folder guard is unpinned).
