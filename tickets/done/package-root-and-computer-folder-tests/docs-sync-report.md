# Round 14 · Docs sync · autobyteus-98 (autobyteus-109)

## DR-002 · 2026-12-15 UTC · Docs synchronized, unchanged by finalization

DEC-005 authorizes finalization only. No product or document change and no further base movement since DR-001: `origin/personal` was `86a04b4aec` at every fetch from the integration to the push. The merge `2d1a4a90d3` carries the same tree as the ticket commit `0722b20a61`. No long-lived document changed in this round.

---

## DR-001 · 2026-12-15 UTC · Docs synchronized (no long-lived document changes)

## Scope

- Ticket: autobyteus-109, Task 98 Round 14, `package-root-and-computer-folder-tests` (urgent: the two cases of `unreadable-package-root.test.ts` that fail as root). Small / Low, direct route plus the user's standing review rule (DEC-004): architecture review [ARCH-REV-001 and ARCH-REV-002](design-review-report.md) Pass 10.0 and Pass 10.0, code review [CRR-001](code-review-report.md) Pass 10/10, validation [API-REV-001](api-e2e-execution-coverage-report.md) Pass 95.2%.
- Trigger: API/E2E result for the validated commit `cfc8651b40fbb10fe6689d670a84398e370f0b68` (the code review's commit; its product tree equals the implementer's merge `837f5d521d`), reports in `fa098487b3`, `f90ac97bd2` and `95fbb5cbf6` (documents only): the ticket head `95fbb5cbf69597b3b0a3184f8c196384d94c5e1d`.
- Bootstrap base: `21ca4244b74bd80027eabc3cbb9a5f2fe1b8d019`. Integrated base: `origin/personal` `86a04b4aecc19e5b2ef62b9f755c0ef87fb35788`, which moved by two commits during the round (`fbc8f0c305`, `86a04b4aec`: archived ticket documents of two other tickets, 17 paths, 0 outside `tickets/`). Delivery merged it into the ticket branch first: **`a7c83a60cdfedf98c95754554f1870a4ba7f965a`**.
- Post-integration verification: no rerun group was due (the incoming files are documents only); the cheap gates ran on the integrated head: [DR-001 integration evidence](evidence/DR-001-integration.log), planned in [delivery-coverage-investigation.md](delivery-coverage-investigation.md).

## Why Docs Were Reviewed

The one product path is a test file: `autobyteus-server-ts/tests/unit/agent-package-definitions/unreadable-package-root.test.ts` (+46 −2). Root ignores a folder's `0o000` mode, so its two cases ("does not block population…" and "keeps the folder's definitions at their last loaded version with an issue naming it, then recovers") found a readable folder where they expect an unreadable one and failed in the build container. The file now probes once whether this process can read a `0o000` folder (`ignoresPermissions`); only then, while the test holds the folder at `0o000`, reads of that folder through `fs.promises` fail with `EACCES` as POSIX would, and the stand-in is lifted when the test makes the folder readable again. Otherwise the real `chmod` decides. No source file changed (0 paths under `src`), no behavior, setting, API, storage, manifest, script or workflow. The second change of the original package (a stand-in for macOS's `/System` in `computer-folder-refusals.test.ts`) was withdrawn by SR-003: the base already carries that fix (`71f7cdc9c0`), and that file is unchanged by this ticket. The design said no long-lived document needs a change; delivery checked that against the integrated tree.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_package_definitions.md` (`:81` a registered package folder that is missing or unreadable; `:178` the watcher state `UNAVAILABLE`) and `agent_packages.md` (`:112`) | Describe what the server does with an unreadable package folder: the behavior the two cases pin | No change | They describe source behavior that did not move (the load issue `DEFINITION_SOURCE_UNAVAILABLE`, the watcher state). The ticket changes how the test makes the folder unreadable, not what the server does about it. None names the test or says anything about root. |
| `autobyteus-server-ts/docs/modules/computers.md` (`:41` `computer-folder-refusals.ts`) | The package's second file lives in the computers module | No change | The ticket does not touch the refusals file or its test (SR-003); the doc describes the source file, which is unchanged. |
| `TESTING.md` (the verification-environment note at `:372` about a non-root user for the desktop-package node units; the unit layers; "Rerun by impact"; the module-cycle gate) | The ticket is about tests that depend on the user the suite runs as | No change | Followed as written. The note at `:372` is about another group (the desktop packages) and stays true. The ticket's reports record no command that stopped working. The idea of a rule about tests that depend on the machine (Round 83's FU-014) is out of this ticket's scope (the requirements' Scope Guardrail), so no rule is added here. Blob `298591eb8d7f`. |
| `TEST-CATALOG.md` | The ticket changes one test file and adds no test file or case (case titles hash equal at the base and at the head, API-03) | No change | `pnpm check:test-catalog` passes (3,618 files, 65 groups). Blob `511d94380e05`. |
| `DESIGN.md`, `RELEASE.md`, `GLOSSARY.md` | Folder and dependency rules; finalization and release rules; terms | No change | Followed as is (no release, publish, version change or tag: DEC-001, DEC-005, Task 109); blobs `d142f0abb7b7`, `5c1795228add` and `875afa5f2c7a`. No new term. |
| Every `*.md` outside `tickets/` (`git grep` over `unreadable-package-root`, `0o000`, `CAP_DAC_OVERRIDE`, `ignoresPermissions`, `getuid() === 0`) | Find any document that describes this test or the root problem | No change | No hit: no long-lived document names the test, the probe or the root problem. |

## Docs Updated

None.

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The unreadable-folder test decides by behavior whether it needs a stand-in | The test makes a folder unreadable with `chmod 0o000`; where a probe shows that the process still reads such a folder (root, or a non-zero uid with `CAP_DAC_OVERRIDE`), a stand-in on `fs.promises` refuses the reads POSIX would refuse and is lifted when the folder is made readable again; where permissions work, the real `chmod` decides. The probe reads behavior, not the uid | [design-spec.md](design-spec.md) (DEC-002), [investigation-notes.md](investigation-notes.md), [API/E2E report](api-e2e-execution-coverage-report.md) (API-06 to API-08) | None: the helper's own comments carry it; no guide rule is added |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The one-line helper `const chmod = (mode) => fs.chmod(…)` of the test | A `chmod` that also installs or lifts the probe-gated stand-in (`denyReads`) | The test file itself (the comments on `ignoresPermissions`, `denyReads` and `chmod`) |

## No-Impact Decision

Used. No long-lived document needs a change, because the ticket changes no source, setting, API or storage, and no document describes the test, its probe or the root problem; the documents that mention an unreadable package folder describe server behavior that did not move.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize under DEC-005 (archive, `--no-ff` merge, push to `personal`, checkout update, cleanup). No release, publish, version change or tag. No SDK dry run: the ticket touches no SDK package, so RELEASE.md's dry run and the SDK workflow's path filter do not apply.
- Notes: one follow-up in [follow-ups.md](follow-ups.md), not a docs matter and not urgent: FU-001 (`agent-package-folder-watcher.test.ts:149` and `package-auto-refresh.integration.test.ts:77` skip their `chmod 0o000` cases by `process.getuid?.() === 0`; a non-zero uid with `CAP_DAC_OVERRIDE` does not skip them and the watcher case fails there; the probe of this ticket decides by behavior and is right in all three environments).
