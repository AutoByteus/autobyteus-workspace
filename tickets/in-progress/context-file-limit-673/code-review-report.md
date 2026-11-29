# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-003; REQ-001…006, AC-001…006, DEC-001…004)
- Design Spec Reviewed As Context: `design-spec.md` (SR-003: S-1…S-6, W-1…W-3, D-1)
- Design Review Report: `design-review-report.md` (ARCH-REV; AR-001). It is untracked and was left as found.
- Implementation Handoff / Revision Record: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: `1`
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

## Findings

None.

## Follow-ups

None added. FU-001 (an electron load flake) and FU-002 (W-3's localization) are in `follow-ups.md`.

## Recommended Recipient

`/api_e2e_engineer`

## Residual Risks

- BS-11 (the real full disk) is macOS-only and gated. Other platforms rely on the ENOSPC spec double.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Score Summary: 9.4 / 10
- Recommended Recipient: `/api_e2e_engineer`
