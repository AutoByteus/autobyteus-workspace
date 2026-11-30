# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-003; REQ-001…006, AC-001…006, DEC-001…004)
- Design Spec Reviewed As Context: `design-spec.md` (SR-003: S-1…S-6, W-1…W-3, D-1)
- Design Review Report: `design-review-report.md` (ARCH-REV; AR-001). It is untracked and was left as found.
- Implementation Handoff / Revision Record: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`. Round 3 is an `Implementation Review` of IR-002, a `Full Review` of the SR-004 delta `c6c4a8136b..f969808180` (code `7ceff600c2`, docs `21b0c560b3`), which also carries CR-001's fix. SR-004 is Medium / Low.
- Previous: `CRR-002`. Round 2 is the `API/E2E Failure-Origin Review` of API-REV-001 F-1:
  - code tested: `7d1dc4bd50`;
  - API/E2E's commit: `d45e70e1f9`;
  - reproductions: BS-13 and CF-016.

  SR-004 (`82693fcd0b`, no limit and no setting) has meanwhile been issued and is being implemented. Round 1 below stays as recorded.
- Previous: `CRR-001`
- Current Review Round: `2`
- Review Scope: `Full Review` of `8625dd2787..7d1dc4bd50` (code `4d18558ce1`, docs `bb2c369118`)
- Trigger: implementation engineer, IR-001, Medium / High

## Routing Classification Review

Medium / High: it removes a protective default on an upload path and changes the published limits contract. `Implementation Review`. Confirmed.

## Review Scope

- **Read:**
  - server: `context-file-size-limit-settings.ts` (S-1, DEC-004); `context-file-upload-policy.ts` and both routes (S-2, S-4); `context-file-upload-errors.ts` and `context-file-upload-writer.ts` (S-3); `project-task-context-store.ts` (S-5); the composition comment (S-6); the settings descriptions (W-3);
  - web: `contextFileSizeLimits.ts`, `contextFileUploadFailure.ts`, `contextFileFailureMessage.ts`, the composer and Project Task pre-checks, `projectTaskContextClient` (507), the demo, and the en and zh-CN messages;
  - docs (D-1).
- **Consumers checked:** every reader of `resolveContextFileSizeLimits`, `contextFileMaxBytesFor` and `contextFileUploadCapBytes` on server and web handles `null`. The integration tests' exact-shape assertions on the limits already expect `null`.
- **Re-run by me at `7d1dc4bd50`:**
  - server: `context-files`, `config`, `projects` units and the integration file; 47 files and 540 tests passed (1 skipped); the integration file, 20/20;
  - web: `utils/contextFiles`, `composables/projects`, `components/agentInput`, `services/projects`; 24 files and 173 tests passed.
- **Excluded:** the built-server E2E, the phone and desktop probes, and the disk-image BS-11 (IMP-003 used).

## Upstream Behavior And Production-Path Basis Confirmation

Behavior-basis status: `Confirmed`.

| Behavior | Status | Evidence |
| --- | --- | --- |
| REQ-001, REQ-002 (no default; blank saves as none; an invalid value is ignored and logged once; a set value limits as before) | Confirmed | `resolveBytes`: unset or blank → null; valid → bytes; invalid → null, warned once per key and value. `normalizeForPersistence` accepts blank as `""`. No default fields remain |
| REQ-003 (null published; clients never read 0 or NaN) | Confirmed | `size-limits` sends nulls. The web's `isLimit` accepts null or a finite positive number, and a missing field is still malformed. Both pre-checks skip null |
| Upload cap (AR-001) | Confirmed | `contextFileUploadCapBytes` gives `Infinity` when either limit is null. Both routes pass it explicitly; the composition comment says why (`@fastify/multipart` otherwise falls back to the 1 MiB body limit) |
| REQ-004 (the refusal names the limit and where to change it) | Confirmed | The en and zh-CN `upload_too_large`; the Project Task copy's `tooLarge` names Settings → Server Settings |
| REQ-005 (a full disk: 507, no partial file, both routes) | Confirmed | `isDiskFullError` (ENOSPC, EDQUOT). The writer's sink keeps backpressure: each chunk waits for the file's write callback. After a disk-full error it drains the rest; the partial file is removed and `output.destroy()` runs on every failure path. Other write errors still reject. Both routes map it to 507 `CONTEXT_FILE_DISK_FULL` in their own envelopes, and the Project Task client passes 507 through |
| REQ-006 (docs) | Confirmed | GLOSSARY, `FILE_RENDERING_AND_MEDIA_PIPELINE.md`, `settings.md`, plus `chat.md` and `projects.md` |

## Supported Product Scenario And Reachability Gate

| ID | Scenario | Validity | Use |
| --- | --- | --- | --- |
| S-1 | The founder attaches a 600 MiB deck or a 3 GiB video, desktop or phone, under default settings | Supported Normal | Use |
| S-2 | An owner sets a limit, then clears it | Supported Normal | Use |
| S-3 | The node's disk fills during an upload | Supported Explicit Edge | Use |

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | With no default, an upload is bounded only by the disk | Reject (decided) | DEC-001 (the founder's "completely"); the 507 handles a full disk; memory stays flat (IMP-003) |
| C-2 | The writer swallows `output`'s `error` events (`on("error", () => undefined)`) | Reject | The errors reach the sink's write and final callbacks (`settle`); the handler only prevents an unhandled late error. Writes are sequential, so a write after a disk-full is skipped, not attempted on a destroyed stream |
| C-3 | Deviation 1 (drain after a full disk), deviations 2 and 3 (BS-11 on a real disk image, macOS-gated; MSP-122's placement) | Pass, deviation recorded, reason holds | Without the drain the request is never read and the 507 never arrives (shown by the hung integration case). The over-limit path does the same |

## Structural / Design Checks

All pass:
- one owner of the limits (settings), of the cap (policy), and of the disk-full mapping (errors plus each route);
- no dead defaults left (`defaultMb` removed);
- the demo follows the contract;
- every changed source file is well under 500 lines;
- the tests are red on the base (server 29, web 16; AR-001 proven).

## Legacy / Compatibility

Pass. Stored values are kept; there is no migration. Web and node ship together (rule 9).

## Docs-Impact Verdict

Yes, done in the change (D-1).

## Review Scorecard

- Overall: 9.4 / 10; every category ≥ 9.3.

## Round 3: the SR-004 Delta and CR-001 (CRR-003)

**CR-001 is Resolved.**
- `ProjectTaskContextStore.upload` re-throws `ContextFileDiskFullError` (with the unsupported-type error), so the route answers 507 `CONTEXT_FILE_DISK_FULL` in its `{error}` envelope.
- The new store spec runs over the real store with an ENOSPC write stream; it fails on `7d1dc4bd50`.
- BS-13 (a real 64 MiB volume) and CF-016 (rendered, en and zh-CN, and the Task editor) pass (IMP-004).

**SR-004 matches the design:**
- **S-1:** the settings module and its two predefined registrations are deleted. A stored key is now an ordinary custom row the owner can remove (unit and BS-03). No migration.
- **S-2:**
  - `ContextFileSizeLimits`, `contextFileMaxBytesFor`, `contextFileUploadCapBytes` and the audio/video type list are removed (no other reader);
  - one constant, `CONTEXT_FILE_MULTIPART_FILE_SIZE = Number.POSITIVE_INFINITY`, is passed explicitly by both routes (AR-001);
  - the composition comment names it.
- **S-3:** the writer counts bytes only. The disk-full sink (backpressure, drain, cleanup, 507) is unchanged from IR-001. `ContextFileTooLargeError` and both 413s are removed.
- **S-4:** `size-limits` is removed, and 404 for the owner and the phone (integration, BS-02, MSP-122).
- **S-5:** the tools' local copies have no size check, and their text reads "same file types as the app; no size limit".
- **Web:**
  - the limits module, both pre-checks, `readSizeLimits` and `sizeLimits`, `too_large` and its keys, and the unused locale parameter are removed;
  - `disk_full` stays;
  - the demo's route is removed.
- **Docs:** GLOSSARY, the pipeline doc (with a new anchor), `settings.md`, `chat.md` and `projects.md`.

**Checks:**
- **Removal sweep:** `git grep` of every removed name, route and key finds only docs and tests that assert their absence. The one leftover is API/E2E's CF-015 (`composer-context-file-removal-probe.mjs:903`), which still reads `size-limits` as JSON and runs only when named. The implementer left it for API/E2E.
- **Tests:** the removed behavior's tests were removed, not loosened (rule 11), and AC-002 and AC-003 have new tests. Red on `7d1dc4bd50`: server 28 and web 22.
- **Re-run by me:**
  - server: `context-files`, `projects`, the settings service, the project-task tools and the integration file; 48 files and 643 tests passed;
  - web: `utils/contextFiles`, `composables/projects`, `components/agentInput`, `services/projects` and `scripts/__tests__` (demo coverage); 33 files and 234 tests passed.
- **Size:** every changed source file shrank. 58 files: +357, −1317.

**Held note (not a finding):** with no limit, the tools' local copies (`importLocalFiles`) are more likely to meet a full disk. There the partial copy is removed (existing code), and the error reads "could not be copied" (`TASK_CONTEXT_FILE_UNAVAILABLE`) rather than naming the disk. REQ-005 and AC-005 scope the 507 to uploads, so this is outside this ticket. The Solution Designer may take it as a follow-up.

**Result:** Pass.

## Round 2 Failure-Origin Finding (CRR-002)

### CR-001 (F-1): a full disk on the Project Task upload answers 400, not 507

- **Severity:** Medium. REQ-005 ("composer and Project Task uploads alike") fails for Project Tasks: the Task editor shows only "Couldn't attach doc-100m.pdf.", because its client types 413, 415 and 507 only. No partial file is left, so the cleanup itself holds.
- **Where (as tested, `7d1dc4bd50`):** `autobyteus-server-ts/src/projects/context/project-task-context-store.ts:58-63`. The catch around `writeContextFileUpload` re-throws only `ContextFileTooLargeError` and `UnsupportedContextFileTypeError`, and wraps everything else, `ContextFileDiskFullError` included, as `ProjectError("TASK_CONTEXT_INVALID")`. So the route's 507 mapping (`project-task-context-files.ts`) is never reached.
- **Why the specs passed:** the integration case "full disk answers 507 in its own envelope" mocks `project-task-context-drafts.js`, so the real store is never in that path.
- **Evidence:**
  - BS-13: a real 64 MiB HFS+ volume gives `expected 400 to be 507`, with the body `TASK_CONTEXT_INVALID` "The node has no free disk space for this file.";
  - CF-016: the rendered Task editor got `taskUploads: [400]` and the generic line;
  - API/E2E's diagnosis: re-throwing `ContextFileDiskFullError` there made BS-11 and BS-13 pass.
- **Review gap I own:** CRR-001 checked each route's mapping and the writer, but not the store's catch between them, which re-types errors. Lesson: trace a new error type from where it is thrown to the HTTP answer through every intermediate catch.
- **Required action (Local Fix, implementation):**
  - Re-throw `ContextFileDiskFullError` from the store's catch, as the SR-004 rewrite in progress already does (I saw it in the working tree).
  - Add a store-level spec over the real `ProjectTaskContextStore` with a writer that fails with ENOSPC. The route then answers 507 `CONTEXT_FILE_DISK_FULL` in its `{error}` envelope, and no file is left.
  - BS-13 and CF-016 must be green.
  - Fold it into the SR-004 implementation round.
- **Not affected:** the composer route's 507 (BS-11, the localized en and zh-CN lines), large uploads (BS-10, CF-015, MSP-123's first half) and the docs.

## Findings

Round 1: none. Round 2: CR-001 (above).

## Follow-ups

None added. FU-001 (an electron load flake) and FU-002 (W-3's localization) are in `follow-ups.md`.

## Recommended Recipient

`/api_e2e_engineer`

## Residual Risks

- BS-11 (the real full disk) is macOS-only and gated. Other platforms rely on the ENOSPC spec double.

## Latest Authoritative Result

- Review Decision: `Pass` (round 3, CRR-003). CR-001 is resolved, and the SR-004 delta passes.
- Review Entry Point: `Implementation Review`
- Score Summary: 9.4 / 10.
- Recommended Recipient: `/api_e2e_engineer`:
  - align CF-015 and MSP-123 (the set-limit half) to SR-004;
  - rerun BS-11, BS-13 and CF-016;
  - check AC-001…AC-006 as SR-004 restates them;
  - then the test-code review.
- Round 2 result (CRR-002, superseded):
- Review Decision: `Fail` (round 2, CRR-002). The origin is implementation: CR-001, `Local Fix`, folded into the SR-004 implementation.
- Review Entry Point: `API/E2E Failure-Origin Review`
- Recommended Recipient: `/implementation_engineer`. Then the code review of the SR-004 implementation (a full review of the new delta), then API/E2E.
- Round 1 result (CRR-001, superseded):
- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Score Summary: 9.4 / 10
- Recommended Recipient: `/api_e2e_engineer`
