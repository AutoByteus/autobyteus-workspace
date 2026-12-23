# Implementation Revision Record — autobyteus-940 Install an application by one absolute path

The code and `implementation-handoff.md` are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | `architecture_reviewer`, design review pass | N/A | `Initial Baseline` | `SR-004`, `ARCH-REV-002` | Implemented; checks pass; ready for code review |

## Revision Entries

### IR-001 — Install by one absolute path

- Triggering role, report path, and round: `architecture_reviewer`, `design-review-report.md`, ARCH-REV-002
- Triggering finding IDs: N/A
- Classification: Initial Baseline
- Prior authoritative result: N/A
- Current authoritative result: implemented per SR-004; implementation checks IMP-01 to IMP-15 as in the handoff
- Related solution revision IDs: `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: initial implementation handoff
- Approved behavior or requirement IDs affected: REQ-001 to REQ-007; UC-001 to UC-007 (REQ-008, the beta release, is delivery's)
- Implementation delta: the node's import mutation takes an absolute path of a folder or a `.tar.gz`, with a path check and the two answers `acceptUncheckedFile` and `replace`; the upload route, its client, the file button and this dialog's Browse… are removed; the dialog is one field with the node's two questions; docs follow
- Changed files or areas: see "Key Files Or Areas" in the handoff; commits `0b04a77a55`, `53f9462f62`, `1a1db621d4`, `ad6101fc44`
- Local validation and result: pass (handoff, Checks Run)
- Next recipient or routing: code review (Medium / High)
- Remaining limitations or risks: AC-005 (a node in a Linux container) not run; the packaged desktop window not rendered
