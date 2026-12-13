# Implementation handoff — autobyteus-792 Part A: Computer Engine setup record

## Upstream artifact package

- Ticket: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-windows-computer-engine/tickets/in-progress/autobyteus-792-windows-computer-engine`, superrepo branch `codex/autobyteus-792-windows-computer-engine`.
- Solution Designer's `implementation-handoff-request.md`, `requirements-doc.md` Part A (approved), `investigation-notes.md` Part A, `solution-revision-record.md` SR-001…002 and `design-spec.md` at `205ad52072`. Former 819 is included here. Part B is separate.
- Architecture and code review not selected; review reports and review records: N/A. Rework trigger: Solution Designer's SR-002, Linux SR-014 A1 (`evidence/linux-sr014/finding.md` at c07e30eed5). The original handoff request names the prior base; SR-002 uses the delivered main d46741823d.

## Current implementation summary

Rework, IR-002 in `implementation-revision-record.md`. Related SR-002, Linux SR-014 A1; prior IR-001, API-REV-001, DR-001. ARCH-REV and CRR: N/A.

Code: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-stamp-read` (extensions branch `codex/autobyteus-792-stamp-read`), `5b097d97b5347cc5144d03ff65b84545239997be` (expanded test matrix) over `b6c7c1d558428de8822fea1313fa40e18e2e548c` (fix and tests) on `d46741823d`. Only a missing setup record or the exact historical four-hash shape permits clearing the machine. Updates use the same set of program names for downloading and replacement.

## Routing classification

Confirmed **Small / Low** from design-spec.md § Task Size And Architectural Risk. Only the package's existing lifecycle owner and its tests changed. No new storage format, ownership, external interface or deployment behavior. No escalation trigger. Lightweight self-review completed; direct API/E2E.

## Reviewed behavior implementation trace

| UC | Outcome | Path in computer-engine/server/index.mjs | Evidence |
| --- | --- | --- | --- |
| UC-A1 / REQ-A1 | Refuse unreadable records without cleanup | `readStamp` :224–240 throws a local StampUnreadable for non-ENOENT reads, malformed JSON or unknown shape. Install/Update :497 fails before clearing or downloading; start :558 propagates it via setUpStamp. Status :614 reports ready:false and the same reason only for this error. | IMP-06 tests 14–15 and IMP-08 subtests 1–21: EISDIR, EACCES as non-root, injected EIO, invalid JSON, malformed or incomplete records. No calls, download or progress; disk contents, image hash and record bytes preserved for all six A1 regressions. A list failure still throws. |
| UC-A2 / REQ-A2 | Download only changed programs | `install` :500–509 selects changedPrograms once, skips downloads on an empty list, passes that same selection to updateInPlace :468. A replacing marker still differs from a pin. Archive cleanup keeps the original image. | IMP-06 tests 6–12, 16: empty and engine-only updates with absent CLI and Lima archives, failures and retries. |
| UC-A3 / both | Preserve setup and rebuild | Only ENOENT or the exact 770 shape below yields null. Install :498–506 clears an unfinished setup, takes all pin names including the image and calls setUp. | IMP-06 tests 3, 5 and 13; IMP-08 subtests 11–16 refuse the six lookalikes. |

Scope Guardrail: Yes. Key files: the module above and `tests/computer-engine.test.mjs` only. No core, web, Windows, catalog or release work.

## Assumptions and risks

The 770 writer (ac4ed3d:232,431) stored only `pins`, with exactly `lima`, `image`, `engine`, `cli`, each a 64-character lowercase hex string. Key order is irrelevant. An absent file still permits rebuilding. This does not restore already missing records or repair damaged ones. Delivery docs-sync: README.md still describes “a pins object without an image field”. Specify all four nested hashes and no other keys for the exception.

## Design health and self-review

- Design correction: the prior absence-of-image test allowed clearing incomplete current records. `hasExactKeys` requires the right count and every own name; the string guard rejects arrays that a regex alone would coerce. Current records still accept replacing markers with a valid image. setUpStamp still maps missing or changed pins to not set up and propagates errors to its two awaiting callers. No refactor needed; the existing owner enforces both rules before side effects. Design matched; challenge N/A.
- Clean cut: removed the broad 770 test; no old-format read for normal use. No compatibility wrappers, new dependencies or parallel structures. Checked touched paths for dead code; none left or found elsewhere. Shared guidance reapplied; no new deviations.
- AC-A4: IMP-07, 500 → 500 effective lines (nonblank excluding standalone comments); counting comments too, 587 → 586 nonblank. No growth above the shared guardrail, below the approved 600 single-module cap (808 SR-019/SR-025, existing FU-808-04). Source churn 7 additions / 8 removals.
- Persisted data: current C-D directly usable, no migration. The existing discard/rebuild decision for 770 alone is preserved (design § Intended Change 1). Same stamp projection, marker and atomic writer. C-2 actions, manifest and contract version 4 unchanged. No transition deviation.

## Checks run

Evidence paths relative to `evidence/`. macOS 26.5.2 arm64, Node 22.23.1, uid 501. Clean environment, temporary HOME and fixtures; scripted limactl and docker only. No provider, real VM, user app or Windows PC. One worker for the package under high host load.

| ID | Command / commit | Scope | Result and evidence |
| --- | --- | --- | --- |
| IMP-01 | `node --test --test-name-pattern="792 REQ-" tests/computer-engine.test.mjs` on 43c5911aff + initial regression cases | AC-A1, A3 negative control | Expected fail, 2/2: `IMP-01-reproduce.log` shows rm EISDIR and “Downloading Lima (1 of 3)” with no pin change. |
| IMP-02 | `node --test --test-concurrency=1 "tests/*.test.mjs"` on 9784eb7 | Entire extensions package including AC-A1…A3, contract packing | Pass, 66/66, 0 skipped; `IMP-02-package.log`, tests 1–16 and summary. |
| IMP-03 | `git diff --check 43c5911aff HEAD`, numstat, `node --check` both files, count nonblank/code lines on 9784eb7 | AC-A4, syntax and scope | Pass; `IMP-03-review.log`: “HEAD nonblank 587 effective 500”. |
| IMP-04 | `python3 scripts/check_licensing.py && python3 scripts/check_repository_artifact_hygiene.py` on superrepo 860e41a744 + staged evidence | Ticket artifacts | Pass; `IMP-04-ticket.log`: “Licensing is consistent.” and “Repository artifact hygiene check passed.” |
| IMP-05 | `node --test --test-name-pattern="792 REQ-A1: an unreadable" tests/computer-engine.test.mjs` on d46741823d + SR-002 regression cases | AC-A2 negative control | Expected fail: `IMP-05-incomplete.log`, “Missing expected rejection.” on the first no-image lookalike (empty pins). |
| IMP-06 | `node --test tests/computer-engine.test.mjs` on b6c7c1d | AC-A1…A4 engine and packing | Pass 29/29, 0 skipped; `IMP-06-engine.log` tests 5 and 13 clear missing and genuine stamps. |
| IMP-07 | `git diff --check d46741823d HEAD`, numstat, `node --check` both files, count lines and inspect ac4ed3d writer on b6c7c1d | AC-A4 | Pass; `IMP-07-review.log`: “HEAD nonblank 586 effective 500”. |
| IMP-08 | Same command as IMP-05 on 5b097d9 after test expansion; node --check test and git diff --check clean | AC-A1/A2, Linux SR-014 A1 | Pass, 21 named cases + parent, 0 skipped; `IMP-08-record.log` lines “ok 11 - empty pins” through “ok 16 - extra pin” cover all six. |
| IMP-09 | Same two scripts as IMP-04 on superrepo c07e30eed5 + staged evidence | Ticket paths | Pass; `IMP-09-ticket.log`: “Repository artifact hygiene check passed.” |

Rerun by impact: no base merge; 9784eb7 → d46741823d was README only. From there the reader and its engine tests changed. IMP-06 replaced the engine portion of IMP-02; the other 37 package tests stand on 9784eb7 (no other suite references the engine). Only the refusal test changed from b6c7c1d to 5b097d9; IMP-08 replaces test 14, not an additional whole-suite run. Linux's record-probe.mjs was used as a case list, not executed. The packed recovery check is for API/E2E to assess against the changed reader.

Round 1: IMP-02 and IMP-04 commands exited 0; the shell cleanup initially returned 1 because rmdir found fixture/cache files. Inspected and removed both temporary homes and verified absence. No base merge this round.

Not run: superrepo web/server typechecks, guards and module cycles (ticket records only, no installed workspace dependencies; this independently merged extensions repository uses Node built-ins and no TypeScript/build). No live system or API/E2E sign-off here. Frontend rendered-result check: Not Applicable — package error text tested at its source, no UI change.

## Downstream coverage and delivery

API/E2E: evaluate AC-A1…A4 using the package evidence; for any additional probe use temporary data and scripted tools. Focus on incomplete v4 and interrupted-update records versus genuine 770 in the packed engine; verify preservation and retry. No real VM required. Delivery: extensions main first as its own merge, remote hash needed by Linux and 801; leave the superrepo ticket active for Part B. No publication, catalog change or release.
