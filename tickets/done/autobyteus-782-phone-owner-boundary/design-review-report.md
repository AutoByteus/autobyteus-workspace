# Design Review Report: one list of what a phone may do, and a closed data folder (autobyteus-782)

> **Do not push this folder before the fix is on `personal`**: the repository is public.

**Latest: round 5, ARCH-REV-005, `Pass` (9.95; category 1 = 9.5).** SR-006 makes one requirement sentence exact: the node's existing request log is not part of the promise. That is right, and the design and the code stay as they are. One reason given for it is not quite true (AR-005, Low, wording only).

## Review Round Meta

- Requirements: `requirements-doc.md` (SR-006, Approved). Investigation: `investigation-notes.md`. Solution record: `solution-revision-record.md`. Design: `design-spec.md` (SR-004, unchanged by SR-005 and SR-006). Supplements: none; the four scripts in `evidence/` were read, and the two phone scripts were run again. Also read: `code-review-report.md` (CRR-001, CRR-003), `api-e2e-execution-coverage-report.md` (API-13), `follow-ups.md`, `autobyteus-server-ts/docs/design/node_access_model.md`.
- Relevant solution revisions: SR-001 to SR-006. Review record: `architecture-review-revision-record.md`, `ARCH-REV-005`. Prior rounds: ARCH-REV-001 (Fail, 9.4), ARCH-REV-002 (Pass, 10), ARCH-REV-003 (Fail, 9.8), ARCH-REV-004 (Pass, 10). The older design (ARCH-REV-005 of autobyteus-910) is replaced and its AR-008 falls away.
- Evidence basis: commit `c07e9afd66` (code IR-002, `4c7de0e943`; since then only two test files changed outside the ticket). This round read the new text of QR-001, AC-006 and DEC-009, the request log's code and the places the server's output is written to. Everything else is carried from ARCH-REV-004. I started no node or container.
- At ARCH-REV-003, `origin/personal` (`d8efb41f67`) changed no file in `src/node-files`, `src/api`, `src/node-access`, `src/computers`, `docker` or the desktop app's `electron` folder.
- Paths: server paths are under `autobyteus-server-ts/src/`, web paths under `autobyteus-web/`.

## Prior Findings

| Finding | Status |
| --- | --- |
| AR-001, AR-002, AR-003 | Resolved in SR-002 (ARCH-REV-002); later revisions do not touch them |
| AR-004 (Medium) | Resolved in SR-004. Step 1 runs `stat` on the given path, then compares it with the real path's file; a missing or different real path is closed. Only `ENOENT` or `ENOTDIR` of the given path answers "not closed". AC-011 has the case |

## SR-006: The Request Log (DEC-009)

| Claim | Checked |
| --- | --- |
| The log line is the node's general one | Yes. `logging/http-access-log-policy.ts` writes it for every route and client: by default for an answer of 400 or more, with method, address and status. It never has the content |
| autobyteus-436 allowed it for the same route | Yes: "no path in a log beyond the existing access log policy" (its QR-001) |
| The refusal writes nothing of its own | Yes. `sendUserFile` and the file rule log nothing |
| The caller sent that path | Yes |
| The log is closed to phones | Only the node's own log file is (AR-005) |
| New text agrees with itself | Yes: QR-001, AC-006 and DEC-009 say the same; AC-007 follows AC-006 |
| The design stands | Yes. It says nothing about the request log, and the code matches "The Phone File Rule" |

Hiding the path would need a new link between the request log and the file rule. Leaving it as it is, is the proportionate answer.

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

### AR-005 — Low, category 1: DEC-009 says the log is closed to phones, but copies of it are not

- **Classification:** wording, Solution Designer. Relates to QR-001 and DEC-009.
- **What is not right:** the node's own log file lies in the data folder and is closed. The server's output is also written to two places outside it, which the approved rule leaves readable: the desktop app's `~/.autobyteus/logs/app.log` (`electron/appDataPaths.ts:12-14`, `electron/server/baseServerManager.ts:341-359`), and a Docker node's `/var/log/supervisor/autobyteus_server.log` (`docker/supervisor-autobyteus-server.conf:15-16`).
- **What follows:** a phone could read there which addresses were refused, the owner's or another phone's too. That gives names, not contents, as "What Stays Reachable" already accepts. A search of the log calls in the server, the starter and the desktop app found none that writes a credential, and the request log blanks tokens in addresses. So the decision stands without this reason, and nothing has to be built.
- **Update:** in DEC-009, say that the node's own log file is closed and that copies of the output outside the data folder can be read; the request log's lines there hold addresses, never a file's content.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | AR-005 |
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

Overall: 9.95. Category 1 was scored again; the others are carried from ARCH-REV-004.

## Review Decision

`Pass`.

## Classification

N/A.

## Recommended Recipient

`/implementation_engineer`, by the handoff rule, with the note that nothing is to be built: the open work is API/E2E's (case API-13).

## Residual Risks

- My search in round 3 ("Secrets Outside The Data Folder") did not list the two copies of the server's output named in AR-005. They hold no secret that I found, so its result stands.
- That `statfs` names the process file system on a running WSL node is not tested (DEC-008). API/E2E proved it on Linux Docker nodes (AC-011).
- The two places are found by search. A third one added later must be added to the rule; the design says so.
- REST and WebSocket entries have no equality test. The design says so; AC-005 is their only proof.
- Files that a runtime itself puts in its account folder (for example a plan or a picture an agent makes with the runtime's own tool) lie under `agent-runtime-accounts` when the account was added in AutoByteus. They will not open on the phone. That fits UC-008 and DEC-005, because the sign-in files lie there too. I did not measure how often it happens.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-005, SR-006 at `c07e9afd66`).
- Material-Premise Gate: `Pass` (MP-1 to MP-3).
- Score: 9.95; category 1 is 9.5 (AR-005, Low), all others 10.
