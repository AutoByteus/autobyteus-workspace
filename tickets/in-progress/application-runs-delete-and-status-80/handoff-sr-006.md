# Handoff SR-006: Architecture Design Complete, revised after ARCH-REV-003 (autobyteus-80)

- From: Solution Designer, 2026-12-09.
- To: Architecture Reviewer. Handoff rule: Large / High.
- Supersedes: `handoff-sr-005.md`.
- Answers: ARCH-REV-003 (Fail): AR-010…AR-012.

## Changes

- **AR-010 (Medium).**
  - `applicationRunVisibility` is required in `AgentRunHistoryService`, `TeamRunHistoryService` and `composeCollaboration`. The `?.requireDeletable` / `?? null` uses are gone.
  - Each host builds one late application host and passes it to the supervisor (`applicationHost`) and to `composeCollaboration`. That is one source, with two construction sites because each history service is built where it is today.
  - New test: in the standalone host, the user's delete of an app agent run and of an app team run is refused.
  - I ran the search for the same smell that I should have run in SR-005 (`use-case-spines.md` §11, a table of every optional input in the touched owners). It also found the supervisor's `platformInputNotices?` and `runtimeSwitching?`, which are now required. The `?? getInstance()` defaults that resolve to the one process owner are kept, with the reason given.
- **AR-011 (Low).** `createApplicationExecutionRunRows` and its type move to `run-history/services/application-run-rows.ts` (`ApplicationRunRows`). The supervisor builds the rows; the platform imports only the type.
- **AR-012 (Low).** Principle citations now use the current numbering.
- **Updated skill.**
  - One use-case identity: `requirements-doc.md` now has the full Use Cases table UC-001…UC-024. The design's U1…U22 are renamed to these IDs in `design-spec.md`, `use-case-spines.md` and `investigation-notes.md`. Mapping: UC-001=U17, UC-002=U18, UC-003=U20, UC-004=U14, UC-006…UC-018=U1…U13, UC-019=U13b, UC-020=U15, UC-021=U16, UC-022=U19, UC-023=U21, UC-024=U22. This is evidence-only; behavior is unchanged.
  - Design case: `DESIGN.md` "Anti-patterns from this repository" gains "A second instance of a service told apart by what it was not given".
- **Residual noted** (from your report): app-team admission is tested with a real application package, and is in the design spec's test list.

## Read

- `design-spec.md`: Solution basis, Health (SR-006 note), Dependency Rules (application-run visibility; `runRows`), Removal plan, file mapping, Walk, tests.
- `use-case-spines.md`: §11 and UC-022.
- `requirements-doc.md`: In-Scope Use Cases.
- `solution-revision-record.md`: SR-006.

## Downstream

The implementation engineer keeps holding the run-service, publisher and composition parts of steps 2–3. AR-010 adds the history-service inputs to those parts.
