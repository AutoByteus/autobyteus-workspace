# Design Review Report: one list of what a phone may do, and a closed data folder (autobyteus-782)

> **Do not push this folder before the fix is on `personal`**: the repository is public.

**Latest: round 4, ARCH-REV-004, `Pass` (10).** SR-004 resolves AR-004: the rule now judges the file that opens. With SR-003 it closes `/proc` and the server packages folder to a phone. Nothing is open; the design is ready for the next implementation round.

## Review Round Meta

- Requirements: `requirements-doc.md` (SR-004, Approved). Investigation: `investigation-notes.md`. Solution record: `solution-revision-record.md`. Design: `design-spec.md` (SR-004). Supplements: none; the four scripts in `evidence/` were read, and the two phone scripts were run again. Also read: `code-review-report.md` (CRR-001), `follow-ups.md`, `autobyteus-server-ts/docs/design/node_access_model.md`.
- Relevant solution revisions: SR-001 to SR-004. Review record: `architecture-review-revision-record.md`, `ARCH-REV-004`. Prior rounds: ARCH-REV-001 (Fail, 9.4), ARCH-REV-002 (Pass, 10), ARCH-REV-003 (Fail, 9.8). The older design (ARCH-REV-005 of autobyteus-910) is replaced and its AR-008 falls away.
- Evidence basis: commit `7dca63d9e2` (code IR-001, `79bd8d7bae`). Only step 1 of the file rule and one case of AC-011 are new; the rest is carried from ARCH-REV-002 and ARCH-REV-003. I read the code and the Linux manual, and ran a small script on macOS for step 1. No node or container was started, so nothing about `/proc` was run by me.
- `origin/personal` (`d8efb41f67`) changes no file in `src/node-files`, `src/api`, `src/node-access`, `src/computers`, `docker` or the desktop app's `electron` folder.
- Paths: server paths are under `autobyteus-server-ts/src/`, web paths under `autobyteus-web/`.

## Prior Findings

| Finding | Status |
| --- | --- |
| AR-001, AR-002, AR-003 | Resolved in SR-002 (ARCH-REV-002); later revisions do not touch them |
| AR-004 (Medium) | Resolved in SR-004. Step 1 runs `stat` on the given path, then compares it with the real path's file; a missing or different real path is closed. Only `ENOENT` or `ENOTDIR` of the given path answers "not closed". AC-011 has the case |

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
| UC-009 | Confirmed (AR-004 resolved) | `/proc` and the server packages folder; my own search below |

**Not sent by the phone, checked at the callers:** token usage summaries (the meter only applies stream messages), definition problems and agent packages (reloaded only if loaded), Projects and Tasks (the same), notifications and updates (off without `desktopSettings`), skills, archive and delete of runs, workspace removal (its menu is in the desktop variant only), file writing, creating Team and Org runs, provider keys and Gemini settings. This part need not be done again.

**Native phone apps:** the only node routes I found in the Android and iOS source are the status route and media under `/rest/`. Nothing is missing for them.

## Data Contract And Persisted Data

Persisted data: `Not Affected`, correct. One new refusal code in existing shapes; each shape is stated. Pass.

## Secrets Outside The Data Folder: My Own Search (E-10)

I found no third place. What I looked at:

| Where | Result |
| --- | --- |
| The 113 server files that write to disk: all names read; the 17 nearest to tokens, logins, keys and temporary folders opened or searched for the folder they write to | Tokens and logins go to closed folders of the data folder. An Antigravity run's tool address lies in the open `memory` folder, but its listener takes only calls from the node's own computer |
| Owner credential: every place that names its variable | Desktop app, starter, WSL start script, development runtime: environment or standard input only, never a file. All are covered by closing `/proc` |
| WSL start script and settings | No file with the credential. Windows drives are not mounted, except shared folders |
| Starter: self-check, state, status, socket | All inside the server packages folder; the self-check's data is new and empty |
| Setup and access codes | Given over a socket or printed for the person, not stored |
| Docker launcher's own files on the host | Version, image and ports; no secret |
| Desktop app's user data | Credentials only encrypted, or not stored at all |

**Nothing the phone needs is closed by this.** Built-in agents and applications are copied into the data folder before use, so an updated Docker node does not serve them from the server packages folder.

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

- **SR-004.** Comparing the opened file with the judged file covers both cases of AR-004 and does not depend on `/proc`. I found no ordinary file it takes from the phone: on macOS the two were the same for all 12,355 files I compared, and for a link, a hard link, other letter case, `/tmp` and the `/System/Volumes/Data` path. A broken link still answers "not found".
- **SR-003.** Both places belong in this rule; the callers and imports stay as they are. The type of the file system is a better test than the text `/proc`. Checking that a node has no server packages folder, without ending the check, is right. Repeating the path with a test that compares it with the starter is acceptable.
- The default workspace is matched before the data folder, so a workspace configured inside it stays open. A workspace above the data folder is judged file by file. Both are right.
- Folders the server writes secrets to are all on the closed side: `db`, `agent-runtime-accounts`, `codex-relay-home`, `node-access`, `remote-collaboration`, `mcp-gateway`, `integrations`, `node-certificate`, `vault-sharing`, `memory-sync`. The computers' own lists are in `computer-lists`, outside the open folder `computers`.
- Attachments: `finalize` takes stored names, not paths, so a phone can't copy a closed file into an open folder that way.

## Design Walk Verdict

`Pass`. Walked for SR-003 and SR-004:

| Path | Result |
| --- | --- |
| `/proc/self/environ`, `/proc/<pid>/environ`, a link to it, a workspace on `/proc/self` | Closed by step 2 |
| `/proc/self/root/<data folder>`, and an open file of the data folder through `/proc/<pid>/fd/<n>` | The real path lies in the data folder: closed |
| A deleted but still open file through `/proc/<pid>/fd/<n>`, in a workspace on `/proc/<pid>` | Closed by step 1: it opens, but has no real path |
| `/proc/<pid>/root/…` of a program with its own file system | Closed by step 1: no real path here, or another file |
| A path that names nothing, or a broken link | Not closed; the caller answers "not found" |
| The same through `/rest/node-files` | Not found: that route opens the real path only |
| Data copy, partial copy, self-check | Closed by step 3 |
| A node without the server packages folder; macOS | Unchanged |

## Material Premise Validation

### MP-1 — the owner opens an application on his phone

- Who and why: the owner taps an application to use it. No coincidence. Basis: UC-001, autobyteus-781. Reachability: `Reachable`, every first opening.

### MP-2 — someone uses a phone's credential directly

- Contract: NA-7, NAS-86 promise protection against him. Basis: `Contract`. Reachability: `Reachable`; proved in IMP-14 and IMP-15.

### MP-3 — a path has no real path, but opens

- Contract: REQ-008, against the same holder as MP-2. The coincidence it needs: a program of the node's user has a deleted file open.
- Support: `symlink(7)`, "magic links": the links in `/proc/<pid>/fd` are not resolved by their text, but lead straight to the open file, and "allow users to access files which cannot be referenced with normal paths (such as unlinked files still referenced by a running program)". Not run by me.
- Reachability: `Reachable`.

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

Overall: 10 / 10. Category 11 was scored again; the others are carried from ARCH-REV-003.

## Review Decision

`Pass`.

## Classification

N/A.

## Recommended Recipient

`/implementation_engineer`.

## Note For The Implementation (Not A Finding)

- The equality test turns operation names into root fields. I ran `evidence/phone-root-fields.mjs` again: it leaves `StartPendingRemoteStart`, `CancelPendingRemoteStart` and `AgentBackgroundTaskView` unresolved, because it drops the inserted fragments, and finds no document for `PhoneCredentialCheck`, which asks only for `__typename`. The notes list the first three by hand, correctly. The test must resolve all of them, and must fail on a name it can't resolve instead of skipping it. The generated documents (`generated/graphql.ts`) hold only some of them.

## Suggestion (Not A Finding)

- `design-spec.md` still names the notes as "E-1 to E-9"; E-10 exists now.

## Residual Risks

- That `statfs` names the process file system in a container and in WSL comes from the manual (`statfs(2)`: `PROC_SUPER_MAGIC`, `0x9fa0`). AC-011 proves it first, which is the right order.
- The two places are found by search. A third one added later must be added to the rule; the design says so.
- REST and WebSocket entries have no equality test. The design says so; AC-005 is their only proof.
- Files that a runtime itself puts in its account folder (for example a plan or a picture an agent makes with the runtime's own tool) lie under `agent-runtime-accounts` when the account was added in AutoByteus. They will not open on the phone. That fits UC-008 and DEC-005, because the sign-in files lie there too. I did not measure how often it happens.
- File writes, the skills path, a workspace above the data folder and a Docker node are read in code only. They are the build's first failing tests, as the design says.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-004, SR-004 at `7dca63d9e2`).
- Material-Premise Gate: `Pass` (MP-1 to MP-3).
- Score: 10 in every category.
