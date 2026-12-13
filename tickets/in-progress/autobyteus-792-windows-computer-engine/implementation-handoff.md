# Implementation handoff — autobyteus-792 Part A: Computer Engine setup record

## Upstream artifact package

- Ticket: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-windows-computer-engine/tickets/in-progress/autobyteus-792-windows-computer-engine`, superrepo branch `codex/autobyteus-792-windows-computer-engine`.
- Solution Designer's `implementation-handoff-request.md`, `requirements-doc.md` Part A (approved), `investigation-notes.md` Part A, `solution-revision-record.md` SR-001 and `design-spec.md` at `d70355bb15`. Former 819 is included here. Part B is separate.
- Architecture and code review not selected; review reports, review records and rework trigger: N/A.

## Current implementation summary

Initial, IR-001 in `implementation-revision-record.md`. Related SR-001; ARCH-REV, CRR, API-REV, DR and triggering findings: N/A.

Code: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-stamp-read` (extensions branch `codex/autobyteus-792-stamp-read`), `9784eb741cf048fd11589029e6c7c284486cfa9d` on `43c5911aff`. A failed read no longer authorizes deletion. Updates use the same set of program names for downloading and replacement.

## Routing classification

Confirmed **Small / Low** from design-spec.md § Task Size And Architectural Risk. Only the package's existing lifecycle owner and its tests changed. No new storage format, ownership, external interface or deployment behavior. No escalation trigger. Lightweight self-review completed; direct API/E2E.

## Reviewed behavior implementation trace

| UC | Outcome | Path in computer-engine/server/index.mjs | Evidence |
| --- | --- | --- | --- |
| UC-A1 / REQ-A1 | Refuse unreadable records without cleanup | `readStamp` :224–238 throws a local StampUnreadable for non-ENOENT reads, malformed JSON or unknown shape. Install/Update :498 fails before clearing or downloading; start :559 propagates it via setUpStamp. Status :615 reports ready:false and the same reason only for this error. | IMP-02 tests 14–15: EISDIR, EACCES as non-root, invalid JSON, null/array pins and bad images; no calls, disk contents and image hash preserved. A list failure still throws. |
| UC-A2 / REQ-A2 | Download only changed programs | `install` :501–510 selects changedPrograms once, skips downloads on an empty list, passes that same selection to updateInPlace :469. A replacing marker still differs from a pin. Archive cleanup keeps the original image. | IMP-02 tests 6–12, 16: empty and engine-only updates with absent CLI and Lima archives, failures and retries. |
| UC-A3 / both | Preserve setup and rebuild | Only ENOENT or a pins object with no image key yields null. Install :499–507 clears an unfinished setup, takes all pin names including the image and calls setUp. | IMP-02 tests 3, 5 and 13. |

Scope Guardrail: Yes. Key files: the module above and `tests/computer-engine.test.mjs` only. No core, web, Windows, catalog or release work.

## Assumptions and risks

The approved 770 discriminator is a non-null, non-array pins object **without** an image key. A present but invalid image cannot trigger that rebuild. As designed, an absent file still permits rebuilding. This does not restore already missing records or repair damaged ones. Delivery docs-sync note: extensions README.md:69–71 describes clearing on “no valid stamp” and downloading every pin; align wording with Part A in the documentation step, not in this source-only delta.

## Design health and self-review

- Local implementation defects: the reader collapsed all failures to absence; download selection ignored changedPrograms. No refactor needed; the existing owner enforces both rules before side effects. Design matched; challenge N/A.
- Clean cut: removed both obsolete paths and the obsolete notSetUp expectations. No compatibility wrappers, new dependencies or parallel structures. Checked touched paths for dead code; none left or found elsewhere. Shared guidance reapplied; no new deviations.
- AC-A4: IMP-03, 490 → 500 effective lines (nonblank excluding standalone comments); counting comments too, 589 → 587 nonblank. No growth above the shared guardrail, below the approved 600 single-module cap (808 SR-019/SR-025, existing FU-808-04). Source churn 36 additions / 38 removals.
- Persisted data: current C-D directly usable, no migration. The existing discard/rebuild decision for 770 alone is preserved (design § Intended Change 1). Same stamp projection, marker and atomic writer. C-2 actions, manifest and contract version 4 unchanged. No transition deviation.

## Checks run

Evidence paths relative to `evidence/`. macOS 26.5.2 arm64, Node 22.23.1, uid 501. Clean environment, temporary HOME and fixtures; scripted limactl and docker only. No provider, real VM, user app or Windows PC. One worker for the package under high host load.

| ID | Command / commit | Scope | Result and evidence |
| --- | --- | --- | --- |
| IMP-01 | `node --test --test-name-pattern="792 REQ-" tests/computer-engine.test.mjs` on 43c5911aff + initial regression cases | AC-A1, A3 negative control | Expected fail, 2/2: `IMP-01-reproduce.log` shows rm EISDIR and “Downloading Lima (1 of 3)” with no pin change. |
| IMP-02 | `node --test --test-concurrency=1 "tests/*.test.mjs"` on 9784eb7 | Entire extensions package including AC-A1…A3, contract packing | Pass, 66/66, 0 skipped; `IMP-02-package.log`, tests 1–16 and summary. |
| IMP-03 | `git diff --check 43c5911aff HEAD`, numstat, `node --check` both files, count nonblank/code lines on 9784eb7 | AC-A4, syntax and scope | Pass; `IMP-03-review.log`: “HEAD nonblank 587 effective 500”. |
| IMP-04 | `python3 scripts/check_licensing.py && python3 scripts/check_repository_artifact_hygiene.py` on superrepo 860e41a744 + staged evidence | Ticket artifacts | Pass; `IMP-04-ticket.log`: “Licensing is consistent.” and “Repository artifact hygiene check passed.” |

IMP-02 and IMP-04 commands exited 0; the shell cleanup initially returned 1 because rmdir found fixture/cache files. Inspected and removed both temporary homes and verified absence. No base merge this round.

Not run: superrepo web/server typechecks, guards and module cycles (ticket records only, no installed workspace dependencies; this independently merged extensions repository uses Node built-ins and no TypeScript/build). No live system or API/E2E sign-off here. Frontend rendered-result check: Not Applicable — package error text tested at its source, no UI change.

## Downstream coverage and delivery

API/E2E: evaluate AC-A1…A4 using the package evidence; for any additional probe use temporary data and scripted tools. A useful independent case is repair of an invalid record followed by retry with the disk intact. No real VM required. Delivery: extensions main first as its own merge, remote hash needed by Linux and 801; leave the superrepo ticket active for Part B. No publication, catalog change or release.
