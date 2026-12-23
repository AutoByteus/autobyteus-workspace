# Design Review Report: one list of what a phone may do, and a closed data folder (autobyteus-782)

> **Do not push this folder before the fix is on `personal`**: the repository is public.

**Latest: round 2, ARCH-REV-002, `Pass` (10).** SR-002 resolves AR-001 to AR-003. One list closed by default, one check per way in, one file rule. Nothing is open; the design is ready to build.

## Review Round Meta

- Requirements: `requirements-doc.md` (SR-002, Approved). Investigation: `investigation-notes.md`. Solution record: `solution-revision-record.md`. Design: `design-spec.md` (SR-002). Supplements: none; the four scripts in `evidence/` were read, and the two phone scripts were run again. Also read: `follow-ups.md`, `autobyteus-server-ts/docs/design/node_access_model.md`.
- Relevant solution revisions: SR-001, SR-002. Review record: `architecture-review-revision-record.md`, `ARCH-REV-002`. Prior round: ARCH-REV-001 (Fail, 9.4). The older design (ARCH-REV-005 of autobyteus-910) is replaced and its AR-008 falls away.
- Evidence basis: commit `c03f4586ad`, base `dd3f17beb8`. Round 1 read the code at `9b5dd22c01`, parsed the imports and ran one small GraphQL script. The base refresh changed one server source file (`claude-agent-runtime-strategy.ts`) and none in this design's mapping, so those checks carry over. No node was started and no request was sent.
- Paths: server paths are under `autobyteus-server-ts/src/`, web paths under `autobyteus-web/`.

## Prior Findings

| Finding | Status | Checked in the current documents |
| --- | --- | --- |
| AR-001 (High) | Resolved | `application` is in the phone's queries (notes, "What the phone sends"); `GetApplicationById` is in `phoneApplications` (design, file mapping); the design says what the equality test does not find; AC-005 opens an application for the first time after a page load |
| AR-002 (Medium) | Resolved | AC-001, DS-001 and E-6 say that the refused operation does not run and that a mixed answer may be empty. Leaving out a second check is right: no caller sends such a request |
| AR-003 (Medium) | Resolved | UC-004, AC-006 and the Data Contract describe the same answer for `folderChildren`. The web already reads it (`stores/fileExplorerTreeActions.ts:141`) |

## Routing Classification Review

Medium / High: confirmed, review required. The user's approval is recorded for the direction, and the details are the Solution Designer's within it.

## Use Cases And Behavior Basis

| UC | Status | Checked |
| --- | --- | --- |
| UC-001 | Confirmed (AR-001 resolved) | The import trace from the phone page (856 files) reaches 164 GraphQL documents and fragments. I followed the callers of the ones that are not on the list. Only `GetApplicationById` is really sent, and it is on the list now |
| UC-002 | Confirmed | 295 root fields, 31 `requireOwner` calls in 5 files, no subscriptions |
| UC-003 | Confirmed | The registered REST routes against the design's list. Each REST call I found in the phone's files is on it, except owner actions that are refused today too |
| UC-004, UC-008 | Confirmed | All 11 `sendUserFile` calls, the three file queries, the stream |
| UC-005, UC-006 | Confirmed | Each content folder against the code that creates it |
| UC-007 | Confirmed | The owner passes each check first |

**Not sent by the phone, checked at the callers:** token usage summaries (the meter only applies stream messages), definition problems and agent packages (reloaded only if loaded), Projects and Tasks (the same), notifications and updates (off without `desktopSettings`), skills, archive and delete of runs, workspace removal (its menu is in the desktop variant only), file writing, creating Team and Org runs, provider keys and Gemini settings. This part need not be done again.

**Native phone apps:** the only node routes I found in the Android and iOS source are the status route and media under `/rest/`. Nothing is missing for them.

## Data Contract And Persisted Data

Persisted data: `Not Affected`, correct. One new refusal code in existing shapes; each shape is stated. Pass.

## Structure Verdicts

| Check | Verdict |
| --- | --- |
| Spines DS-001 to DS-003 | Pass. Each starts at the client and names the point of decision |
| Boundary encapsulation | Pass. Handlers read only the identity. `sendUserFile` is the one place for REST files, and an existing test keeps it so |
| Ownership and reuse | Pass. `requireOwner` and the two owner lists go; no second check stays. `InternalWorkspaces.isInternal` answers another question. The folder comparison by identity is a justified new piece |
| Dependency graph | Pass. All ten planned edges checked with an import parser over 2,471 files: no cycle, no new pair of folders that import each other |
| Interfaces | Pass. Three small interfaces, each with one subject |
| Shared structures, file mapping | Pass |
| Removal and legacy | Pass. Nothing is kept beside the new check |

## The File Rule

- The default workspace is matched before the data folder, so a workspace configured inside it stays open. A workspace above the data folder is judged file by file. Both are right.
- Folders the server writes secrets to are all on the closed side: `db`, `agent-runtime-accounts`, `codex-relay-home`, `node-access`, `remote-collaboration`, `mcp-gateway`, `integrations`, `node-certificate`, `vault-sharing`, `memory-sync`. The computers' own lists are in `computer-lists`, outside the open folder `computers`.
- Attachments: `finalize` takes stored names, not paths, so a phone can't copy a closed file into an open folder that way.

## Design Walk Verdict

`Pass`. Walked again: opening an application on the phone, a mixed request, and listing a closed folder. Carried from round 1: aliases and fragments, no identity, the page pass, each file route, search, the stream, links and other names of the same folder.

## Material Premise Validation

### MP-1 — the owner opens an application on his phone

- Who and why: the owner taps an application to use it. No coincidence. Basis: UC-001, autobyteus-781. Reachability: `Reachable`, every first opening.

### MP-2 — someone uses a phone's credential directly

- Contract: NA-7, NAS-86 promise protection against him. Basis: `Contract`. Reachability: `Reachable`; proved in IMP-14 and IMP-15.

## Findings

None.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: 10 / 10. Categories 1, 2 and 11 were scored again; the others are carried from ARCH-REV-001.

## Review Decision

`Pass`.

## Classification

N/A.

## Recommended Recipient

`/implementation_engineer`.

## Note For The Implementation (Not A Finding)

- The equality test turns operation names into root fields. I ran `evidence/phone-root-fields.mjs` again: it leaves `StartPendingRemoteStart`, `CancelPendingRemoteStart` and `AgentBackgroundTaskView` unresolved, because it drops the inserted fragments, and finds no document for `PhoneCredentialCheck`, which asks only for `__typename`. The notes list the first three by hand, correctly. The test must resolve all of them, and must fail on a name it can't resolve instead of skipping it. The generated documents (`generated/graphql.ts`) hold only some of them.

## Residual Risks

- REST and WebSocket entries have no equality test. The design says so; AC-005 is their only proof.
- Files that a runtime itself puts in its account folder (for example a plan or a picture an agent makes with the runtime's own tool) lie under `agent-runtime-accounts` when the account was added in AutoByteus. They will not open on the phone. That fits UC-008 and DEC-005, because the sign-in files lie there too. I did not measure how often it happens.
- File writes, the skills path, a workspace above the data folder and a Docker node are read in code only. They are the build's first failing tests, as the design says.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-002, SR-002 at `c03f4586ad`).
- Material-Premise Gate: `Pass` (MP-1, MP-2).
- Score: 10 in every category.
