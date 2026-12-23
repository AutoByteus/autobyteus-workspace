# Implementation Revision Record (autobyteus-782)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-002 Pass | `N/A` | `Initial Baseline` | `SR-002`, `ARCH-REV-002` | Implemented at `79bd8d7bae` |
| IR-002 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-004 Pass, after `code-review-report.md` CRR-001 Fail | CR-001, CR-002 | `Requirement Gap` (CR-001, revised upstream), `Local Fix` (CR-002) | `SR-003`, `SR-004`, `ARCH-REV-004`, `CRR-001` | Implemented at `4c7de0e943` |
| IR-003 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-005 Pass, after `code-review-report.md` CRR-003 | CR-003 | `Requirement Gap` (revised upstream) | `SR-006`, `ARCH-REV-005`, `CRR-003`, `API-REV-001` | No code change; `4c7de0e943` meets the new text |

## Revision Entries

### IR-001 — One phone permission list and the data folder rule

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md`, ARCH-REV-002 (Pass)
- Triggering finding IDs: `N/A`
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implementation complete at `79bd8d7bae`; see `implementation-handoff.md`
- Related solution revision IDs: `SR-002`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review / API/E2E / delivery revision IDs: `N/A`
- Why this baseline is recorded: first implementation handoff
- Approved behavior or requirement IDs affected: REQ-001 to REQ-007, UC-001 to UC-008
- Implementation delta: one phone list for REST, WebSocket and GraphQL; a check on every GraphQL root field; the data
  folder rule for phones in every file path; owner-action lists and 31 `requireOwner` calls removed; the web's record of
  what the phone sends; docs
- Changed files or areas: `autobyteus-server-ts/src/{api,node-files,node-access}`, its tests and docs;
  `autobyteus-web/scripts`, `autobyteus-web/demo/graphql`; `GLOSSARY.md`, `docs/future-tickets`
- Commits: `fee2e780b0` (failing tests on the base), `ad5b04f6dd` (the change), `79bd8d7bae` (refusal log line, docs)
- Local validation and result: IMP-01 to IMP-08 in `implementation-handoff.md`
- Next recipient or routing: Code Reviewer (architectural risk `High`)
- Remaining limitations or risks: AC-007 (Docker node), AC-006 on Linux, the fresh-start build and the node desktop screen
  are not run; phone probe case MSP-114 fails on the base too (FU-782-02)

### IR-002 — AutoByteus's own secrets outside the data folder

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md`, CRR-001 (Fail); the revised design
  passed Architecture Review, `design-review-report.md`, ARCH-REV-004
- Triggering finding IDs: CR-001 (High), CR-002 (Low)
- Classification: `Requirement Gap` for CR-001 (solution revisions SR-003, SR-004); `Local Fix` for CR-002
- Prior authoritative result: IR-001 at `79bd8d7bae`; code review `Fail`
- Current authoritative result: implementation complete at `4c7de0e943`; see `implementation-handoff.md`
- Related solution revision IDs: `SR-003`, `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-004`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E / delivery revision IDs: `N/A`
- Why this revision is recorded: a phone could still read the node's owner credential from the process information
- Approved behavior or requirement IDs affected: REQ-008, UC-009, AC-005, AC-011, AC-012
- Implementation delta: the file rule judges the file that opens; the process file system and the server packages folder
  are closed; only a missing given path is left to "not found". The four callers are unchanged. CR-002's six statements
  corrected. NAS-98 and the NA-7 and NA-15 rows documented
- Changed files or areas: `autobyteus-server-ts/src/node-files/phone-file-access.ts`; two comments under `src/api/rest`;
  `tests/unit/node-access/phone-file-access.test.ts` and `tests/e2e/node-access/phone-closed-system-files-docker.e2e.test.ts`
  (new); server, web and project docs
- Commits: `329d3e853a` (merge of `origin/personal`), `458a5fa1f3` (failing test), `af59b349c4` (the rule),
  `397e94a79a` (docs), `4c7de0e943` (a missing server packages folder is looked for once, not for every file; the unit
  test moved to its catalog group)
- Local validation and result: IMP-09 to IMP-21 in `implementation-handoff.md`. Found while validating: the first form of
  this round's rule blocked the node 15 to 20 ms per file on macOS; fixed within the round
- Next recipient or routing: Code Reviewer (architectural risk `High`)
- Remaining limitations or risks: WSL not run; AC-006's Linux half and AC-007 not run; a search of a `/proc/self`
  workspace never answers, for anyone (FU-782-04); the phone's Files screen can miss a folder when the node is slow
  (FU-782-05)

### IR-003 — The node's request log is not part of QR-001 (no code change)

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md`, ARCH-REV-005 (Pass), after
  Code Reviewer, `code-review-report.md`, CRR-003 (origin of the API-13 failure)
- Triggering finding IDs: CR-003 (requirement text), AR-005 (Low, wording, corrected upstream)
- Classification: `Requirement Gap`, revised upstream
- Prior authoritative result: IR-002 at `4c7de0e943`; code review `Pass` (CRR-002); API/E2E round 1 `Fail` on API-13
- Current authoritative result: unchanged at `4c7de0e943`
- Related solution revision IDs: `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-005`
- Related code-review revision IDs: `CRR-002`, `CRR-003`
- Related API/E2E / delivery revision IDs: `API-REV-001`
- Why this revision is recorded: QR-001 and AC-006 changed after IR-002, so the code was compared with the new text
- Approved behavior or requirement IDs affected: QR-001, AC-006 (AC-007 through it), DEC-009
- Implementation delta: none
- Changed files or areas: none
- Commits: none for code or tests
- Local validation and result: read the four callers of the file rule. A refused file request writes no log line of its
  own (`user-file-reply.ts`, `fileContent`, `folderChildren`, `searchFiles`, the file explorer WebSocket), and its
  answer holds a fixed sentence, no path. No check was rerun: no file they exercise changed
- Next recipient or routing: Code Reviewer (architectural risk `High`), for API/E2E to adjust and rerun API-13
- Remaining limitations or risks: as in IR-002; API-13 has not run against the new text
