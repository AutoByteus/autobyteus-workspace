# Round 12 · Docs sync · autobyteus-98 (autobyteus-107)

## DR-002 · 2026-12-15 UTC · Docs synchronized, unchanged by finalization

DEC-005 authorizes finalization only. No product or document change and no base movement since DR-001: `origin/personal` was `81bc988980` at every fetch up to the push. The merge `7f81294580` carries the same tree as the ticket commit `dd387bf327`. No long-lived document changed in this round.

---

## DR-001 · 2026-12-15 UTC · Docs synchronized (no long-lived document changes)

## Scope

- Ticket: autobyteus-107, Task 98 Round 12, `private-network-nas08-container-tests` (urgent: "the two NAS-08 private-network tests stop depending on the machine"). Small / Low, direct route plus the user's standing review rule (DEC-004): architecture review [ARCH-REV-001](design-review-report.md) Pass 9.9, code review [CRR-001](code-review-report.md) Pass 10/10, validation [API-REV-001](api-e2e-execution-coverage-report.md) Pass 95.5%.
- Trigger: API/E2E result for the validated product commit `070d4f121e367cdfc4735fc2bb9739aaf8015bb3` (the code review's commit; its product tree equals the implementer's only product commit `0529a7fe9868274b9d28ef7548c3e9d20e9b4959`), reports in `79bce52c11` and `cf74fac6b8` (documents only): the ticket head `cf74fac6b89c957fc056acb179bec3ed8df61e21`.
- Bootstrap base and integrated base: `origin/personal` `81bc988980ce46447d3f459b7851a5b041da470b`, fetched at the start of this delivery (00:15 UTC) and again after the checks: unchanged, so no merge was needed.
- Post-integration verification: none was due (nothing incoming); the cheap gates ran on the ticket head: [DR-001 integration evidence](evidence/DR-001-integration.log), planned in [delivery-coverage-investigation.md](delivery-coverage-investigation.md).

## Why Docs Were Reviewed

The one product path is a test file: `autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts` gains five lines (a comment and `vi.mock("../../../src/server-addressing/runs-in-container.js", () => ({ runsInContainer: () => false }))`), so the two `NAS-08` cases that read the machine's `/.dockerenv` (the overview's VPN state came out `container` instead of `notRouted` in every container) run as on an ordinary machine. No source file changed (0 paths under `src`), no behavior, setting, API, storage, manifest, script or workflow changed. The container state keeps its own test (`private-network-role.test.ts:95`, which injects `runsInContainer: () => true`). The design (SR-002) said no long-lived document needs a change; delivery checked that against the integrated tree.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| Every `*.md` outside `tickets/` (`git grep` over `dockerenv`, `runsInContainer`, `runs-in-container`, `NAS-08`) | Find any document that describes the container check, the mocked module or the two test cases | No change | Two hits describe source behavior that did not move: `autobyteus-server-ts/docs/features/remote_access.md:87` (`runsInContainer: boolean; // /.dockerenv`, a node-network field) and `autobyteus-server-ts/docs/modules/remote_collaboration.md:60` (the container check in `server-addressing/runs-in-container.ts`). `autobyteus-server-ts/docs/design/node_access_model.md:145` names the access rule NAS-08 (a phone is refused an owner action), which the cases keep proving. None describes how the unit tests obtain the answer. |
| `TESTING.md` | Rerun by impact; both typechecks; the module-cycle gate; the unit layers | No change | Followed as written. The ticket's reports record no command that stopped working. The wording about tests that read the machine or a container is out of this ticket's scope by its own Scope Guardrail (autobyteus-83 FU-014 needs the user's yes). Blob `298591eb8d7f`. |
| `TEST-CATALOG.md` | The ticket changes one test file and adds no test file or case | No change | `pnpm check:test-catalog` passes (3,614 files, 65 groups). Blob `511d94380e05`. |
| `DESIGN.md`, `GLOSSARY.md`, `RELEASE.md` | Folder and dependency rules; terms; finalization and release rules | No change | Followed as is (no release, publish, version change or tag: DEC-001, DEC-005, Task 107); blobs `d142f0abb7b7`, `875afa5f2c7a`, `5c1795228add`. No new term. |

## Docs Updated

None.

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The resolver tests stand in for the machine | `private-network-resolver.test.ts` mocks `runsInContainer` for the whole file (a module mock is per file, so it reaches no other test file), because the resolver is under test, not the machine; the container state is pinned by `private-network-role.test.ts:95`. The two cases pass only because vitest isolates each test file (with `--no-isolate` the stand-in would not apply and they would fail again in a container); the project's vitest configuration and scripts do not disable isolation | [design-spec.md](design-spec.md) (DEC-002, DEC-003), [investigation-notes.md](investigation-notes.md), [API/E2E report](api-e2e-execution-coverage-report.md) (API-10) | None: the test file's own comment carries it; no guide rule is added |

## Removed / Replaced Components Recorded

None. Nothing was removed or replaced; one test file gained a module mock.

## No-Impact Decision

Used. No long-lived document needs a change, because the ticket changes no source, setting, API or storage, and no document describes how the two resolver tests get their answer; the documents that mention the container check describe source behavior that did not move.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize under DEC-005 (archive, `--no-ff` merge, push to `personal`, checkout update, cleanup). No release, publish, version change or tag. No SDK dry run: the ticket touches no SDK package, so RELEASE.md's dry run and the SDK workflow's path filter do not apply.
- Notes: two follow-ups in [follow-ups.md](follow-ups.md), neither a docs matter: FU-001 (the implementer's row, urgent by the rule because tests that also fail on the base: the rest of the server unit suite is red on the base in this container, 21 cases in five files in API/E2E's unprivileged run, the same family as the earlier 98 FU-009; the Solution Designer sends it) and FU-002 (not urgent: no test asserts that the private-network composition gives the role the real container detection).
