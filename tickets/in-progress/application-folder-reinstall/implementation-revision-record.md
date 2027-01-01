# Implementation Revision Record · autobyteus-162 · application-folder-reinstall

The current code and `implementation-handoff.md` are the authority.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, round 2 (Pass) | N/A | `Initial Baseline` | SR-001–SR-003, ARCH-REV-001, ARCH-REV-002 | Implemented; to code review |
| IR-002 | Code Reviewer, `code-review-report.md`, round 1 (Fail) | CR-001 | `Local Fix` | CRR-001 | Fixed; back to code review |
| IR-003 | Delivery Engineer, `release-deployment-report.md`, DR-001 (Blocked) | DR-001 blockers 1, 2 | `Local Fix` | DR-001, API-REV-001 | Base merged and checked; to code review |

## Revision Entries

### IR-001 — Installing a folder again replaces it; Reload of a gone folder changes nothing

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md`, round 2
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: implemented and checked; ready for code review
- Related solution revision IDs: SR-001, SR-002, SR-003
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review / API/E2E / delivery revision IDs: N/A
- Why this baseline is recorded: initial implementation handoff
- Approved behavior or requirement IDs affected: UC-001–UC-006, UC-008; REQ-001–REQ-006
- Implementation delta: `evidence/SD-01-trial.diff` unchanged (`1a57177326`). Beyond it: unread plan fields, unread web list fields and unused exports removed (`b55fc6459c`, `c9f1a8447d`); a long path in the card's refusal wraps (`7dc482e741`). The design's docs (`1be30567c7`).
- Changed files or areas: handoff, "Key Files Or Areas"
- Local validation and result: handoff, "Checks Run" (IMP-01 to IMP-27), all Pass
- Next recipient or routing: code review, by Ryan's standing rule (size Small, risk Low)
- Remaining limitations or risks: handoff, "Known Risks"

### IR-002 — The generated GraphQL types follow the smaller package list fragment

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md`, round 1
- Triggering finding IDs: CR-001 (Medium)
- Classification: `Local Fix`
- Prior authoritative result: CRR-001 Fail (9.8; category 10 at 8)
- Current authoritative result: fixed and checked; ready for the reviewer's recheck
- Related solution revision IDs: N/A
- Related architecture-review revision IDs: N/A
- Related code-review revision IDs: CRR-001
- Related API/E2E / delivery revision IDs: N/A
- Why this revision is recorded: `b55fc6459c` removed two fields from the web's query fragment without regenerating `autobyteus-web/generated/graphql.ts`, so `web-generated-graphql-current.test.ts` failed
- Approved behavior or requirement IDs affected: none
- Implementation delta: `pnpm -C autobyteus-web codegen:local`, committed as `52eb9d7ce4`; seven lines of one generated file, the ones the reviewer named
- Changed files or areas: `autobyteus-web/generated/graphql.ts`
- Local validation and result: IMP-28 to IMP-34, all Pass
- Next recipient or routing: Code Reviewer
- Remaining limitations or risks: unchanged

### IR-003 — The base is merged, and the terminal install asks the registry by folder

- Triggering role, report path, and round: Delivery Engineer, `release-deployment-report.md` and `delivery-revision-record.md`, DR-001
- Triggering finding IDs: DR-001 blocker 1 (one merge conflict), blocker 2 (the base's `installOrReloadFolder` calls the replaced `importFolderPackage`)
- Classification: `Local Fix`
- Prior authoritative result: API-REV-001 Pass on `df63240059`; DR-001 Blocked
- Current authoritative result: merged at `a3a70e7606`, rerun plan passed; ready for code review
- Related solution revision IDs: N/A
- Related architecture-review revision IDs: N/A
- Related code-review revision IDs: N/A (CRR-001 and later stand for the ticket's own change)
- Related API/E2E / delivery revision IDs: API-REV-001, DR-001
- Why this revision is recorded: `origin/personal` `02fd3a1d79`, with autobyteus-1028's terminal install, no longer fitted the branch
- Approved behavior or requirement IDs affected: REQ-001–REQ-004 preserved; autobyteus-1028 REQ-011, DEC-009, DEC-013, AC-018, AC-023 preserved; no requirement change
- Implementation delta: merge `2a28f4c8a8`: the conflict keeps `oldUnlistedApplicationIds` and `recoverPreviouslyInactive`; `installOrReloadFolder` asks `findRegistryEntryByRootPath` (AutoByteus's own folder excluded) and installs with `installFolder(path, false)`; the base unit test's stand-in follows. `a3a70e7606`: three unit cases, one integration step, two sentences in the server's module doc
- Changed files or areas: `application-catalog-transition-service.ts`, `application-package-command-service.ts`, both command-service unit files, `local-application-install.integration.test.ts`, `autobyteus-server-ts/docs/modules/applications.md`
- Local validation and result: IMP-35 to IMP-45, all Pass
- Next recipient or routing: Code Reviewer, by Ryan's standing rule, then API/E2E
- Remaining limitations or risks: on the base, `install:app` over a build without `applications/` reloaded and forgot the applications; it is now refused (REQ-004). Replace now recovers a blocked application, as Reload does. A list or file install's folder is reloaded by the tool under its own package ID
