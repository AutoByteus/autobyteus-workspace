# Design Review Report

**Decision: `Pass`, 9.9/10 overall, two `Low` findings.** I-0 holds on every ordinary path: outside mainland China, or without a clear answer, nothing contacts the mirror. One very narrow path is not spelled out (AR-009): the PC falls asleep during the race of at most 8 s and wakes up in another country.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-004)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-004)
- Supplemental Task Artifacts Reviewed: `evidence/pull-prototype.py.txt`, `evidence/source-race-prototype.mjs.txt`, `evidence/pieces-prototype.py.txt`, `evidence/silence-rule-prototype.mjs.txt`, `solution-handoff.md`, `follow-ups.md`; SR-008 in autobyteus-843's record
- Relevant Solution Revision IDs: `SR-001`, `SR-002`, `SR-003`, `SR-004`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger: SR-004, the user's new requirement REQ-009 after the pass of round 3
- Prior Review Round Reviewed: 3
- Latest Authoritative Round: 4
- Current-State Evidence Basis: workspace c11a400ab9 (still equal to `origin/personal`), website 4767b28, branch `codex/autobyteus-843-windows-leftovers` (006fe802f2), GitHub's release list, and one read-only look at the server on 2026-12-30, in round 1. For round 2 I ran the new pieces prototype and applied the definition of "complete" to the real releases. For round 3 I compared the package with SR-002 line by line (only the rule for giving up and its texts changed) and ran the new prototype. For round 4 I read the website's client address, address list, download and plugin code, compared the list with the files of all five address registries, and modelled the new DS-003 on a simulated clock

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: a new address contract across three deployables, a new public service, and the first start of every Windows install
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. `windowsSetup.ts` now changes, but not its states or screens, so the design's escalation trigger is not met. User approval of the design: `Not required`, with his words

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed` for the approved behavior
- Approved requirements / intended behavior understood: mainland China visitors get installers from our server; the Windows app takes its Linux system from the faster source and goes on after a break; everybody else stays on GitHub, and there nothing contacts our server in China (REQ-009, the user's own requirement)
- Relevant existing behavior and evidence confirmed: yes; the two server facts are corrected
- Scope guardrail confirmed: yes. App updates, paid connections and the server's other services stay out
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`
- Remaining material ambiguity: none. The requirements now say that bytes already loaded no longer count as needed
- Use cases missing from the design: none. The certificate's renewal is AC-015
- Statements about existing code, opened: `wslArchive.ts:45-111`, `windowsSetup.ts`, `download-service.ts:91-142`, `download-catalog.ts:90-93`, the client address and `isMainlandChinaIp`: true. The corrected server facts (E-35, E-36) agree with what I saw

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-002 | Passing through | Pass | Pass | Pass: `mirrorFor` decides before the mirror is asked | Confirmed | None |
| UC-003 | Changed | Pass | Pass | Pass: asks our website first | Confirmed | None |
| UC-004 | Changed | Pass | Pass | Pass: asks again after every break | Confirmed | AR-009 (`Low`) |
| UC-005 | New | Pass | Pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/pull-prototype.py.txt` | Pass | Pass | Pass | Pass; DS-005 replaces its endless retry | Pass | None |
| `evidence/source-race-prototype.mjs.txt` | Pass | Pass | Pass | Pass | Pass | None |
| `evidence/pieces-prototype.py.txt` | Pass | Pass | Pass | Pass: my run gave the results of E-37 | Pass | None |
| `evidence/silence-rule-prototype.mjs.txt` | Pass | Pass | Pass | Pass: my run gave the results of E-38 | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | `Feature` | None |
| Root-cause classification is explicit and evidence-backed | Pass | No design issue in today's owners | None |
| Refactor needed now / no refactor needed / deferred decision is explicit | Pass | Transport moves to `ReleaseFiles` | None |
| Refactor decision is supported by the concrete design sections or residual-risk rationale | Pass | Ownership Map | None |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C-1, address and answers | Pass | Pass | Pass | Pass: the names match v1.5.21's files; GitHub answers ranges with 206 | Pass | Pass |
| C-2, may I use the mirror | Pass | Pass: `null`, no answer and an odd answer all mean GitHub | Pass | Pass: an unknown address counts as outside (`client-ip.ts`, `mainland-china-ips.ts`); `/rest/…` is not redirected by the site's plugins; `no-store`, and the app's `fetch` keeps no copy | Pass | Pass |
| I-0, no contact without a yes directly before | Pass | Pass | Pass: race, description, wrong bytes, second try | Pass: the list holds 342,940,160 IPv4 addresses, all registered in mainland China today | Pass; AR-009 | Pass |
| I-1, a public file is complete and was checked | Pass | Pass: a replaced file goes at the next look at the list, before any fetch | Pass: `Content-Range`, hashes and `wrongBytes` protect the app | Pass | Pass | Pass |
| I-2, the newest three complete stable releases | Pass | Pass | Pass: betas, a fourth and an incomplete release | Pass: v1.5.21, v1.5.20, v1.5.19 and v1.5.17 are complete by this definition; v1.5.16 and older have no archive | Pass | Pass |
| `state.json` | Pass | Pass. After a stop between rename and write, the file is fetched again; nothing wrong is offered | Pass | N/A | Pass | Pass |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Representative Reader / Semantic / Invariant Evidence Is Sufficient? | Direct Use, Rebuild, Or Migration Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Unfinished download on a PC | Directly usable | Pass: the name carries the version, the content is a prefix, and hashes decide | Pass | N/A | Pass | `missingBytes` finds the drive that holds it |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Secondary Spine Attached At A Named Node? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass: at "fetch" of DS-004 | Pass |
| DS-006 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `DownloadService` | Pass | Pass | Pass | Pass | One rule, `mirrorFor`, for browser and app. Routes may not ask the mirror |
| `ReleaseFiles` | Pass | Pass | Pass | Pass | The only place in the app that can reach the mirror, and only with the address from C-2 |
| `WslArchive` | Pass | Pass | Pass | Pass | `WindowsSetup` knows no source and never looks into the folder |
| `mirror_releases.py` | Pass | Pass | Pass | Pass | Only writer of its folder |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Mainland China check, client address, release choice on the website | Pass | Pass | N/A | Pass | The app gets no second list and asks no foreign service |
| Continuing a system download | Pass | Pass | N/A | Pass | Taken from 843's `2a8aa1c0d7`; what is taken and what is not is listed |
| `ReleaseFiles` | Pass | Pass | Pass | Pass | Two sources are a rule with choices |
| `DownloadMirror`, the script | Pass | Pass | Pass | Pass | - |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| "Is the file right?" | the script; `wslArchive.ts:36-41, 97, 109`; `DownloadMirror` | Separate owners | Pass | None: digest, parts, size |
| "Who may use the mirror?" | `DownloadService.mirrorFor` | One owner | Pass | None |
| "Which of the allowed sources?" | `ReleaseFiles` | One owner | Pass | None |
| File names | GitHub; the script; `download-catalog.ts:154-160` | Separate owners | Pass | A missing name means GitHub |
| Resume inside a part | this ticket; `wslArchive.ts` on 843's branch | One owner: this ticket | Pass | None: 843's SR-008 says what it drops and keeps |
| "What does the PC already hold?" | `WslArchive.missingBytes` | One owner | Pass | None |

## Dependency Graph Verdict

Module graph of the current code: the TypeScript parser over `server/downloads/`, `server/language/` (4767b28) and `electron/windows/` (c11a400ab9), type-only imports included. `language` imports only its data and `#shared/site-language`, and nothing from `downloads`. `wslArchive.ts` imports no project file. No two of these modules import each other, and none of the planned edges closes a cycle. The new route imports `download-service.ts` and `client-ip.ts`, as `[version].get.ts` does.

The planned graph is explicit (`Pass`): each edge has two paths and a spine, and the forbidden ones are listed. The new pieces are constructor arguments with defaults, as their neighbors do. No new process-wide binding.

| Common Dependency Break (Principle 11) | The Change Adds Or Extends It? | Evidence (Edge, `path:line`) | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules, directly or through a third | No | Graph above | - | Pass |
| An edge pointing back against a spine whose need none of Principle 11's cases resolves | No | `releaseFiles.ts -> wslArchive.ts` is forbidden | - | Pass |
| A shared, core, or lower-level module depending on a feature or higher-level module | No | - | - | Pass |
| A boundary bypass | No | `windowsSetup.ts -> releaseFiles.ts` is forbidden | - | Pass |
| A hidden dependency | No | - | - | Pass |
| An edge no spine step or off-spine concern uses, or a missing edge | No | - | - | Pass |

Each claim in the design about imports: `Pass`

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `DownloadMirror.urlFor(download)` | Pass | Pass | Pass: tag and file name from the address | Low | Pass |
| `DownloadService.mirrorFor(clientIp)` | Pass | Pass | Pass | Low | Pass; the source of the base address isn't named: AR-010 |
| `ReleaseFiles.json`, `.bytes` | Pass | Pass | Pass | Low | Pass |
| `ReleaseFiles.wrongBytes(name)`, `WslArchive.missingBytes(folder, description)`, `setupDrives` | Pass | Pass | Pass | Low | Pass |
| `WslArchive(version, files)` | Pass | Pass | Pass | Low | Pass |
| `mirror_releases.py --folder` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. Each new piece decides something.

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Website downloads | Pass | Pass | Pass | Pass | - |
| Windows setup | Pass | Pass | Pass | Pass | - |
| `scripts/release/download-mirror/` | Pass | Pass | Pass | Pass | Beside `build-wsl-archive.sh` |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The mirror's address in two repositories and nginx | Pass | N/A | Pass: C-1 | Pass — deviation recorded, reason holds | Website and nginx only; the app gets it through C-2 |

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant / Composition Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ReleaseDownload` | Pass | Pass | Pass | N/A | Pass | Unchanged |

Derived consumers of a changed structure: `N/A`. Domain words: `Pass`, "Download mirror" goes into `GLOSSARY.md`.

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Responsibilities Were Re-Tightened After Shared-Structure Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `releaseFiles.ts`, `wslArchive.ts`, `windowsSetup.ts` | Pass | Pass | Pass | Pass | - |
| `download-mirror.ts`, `download-service.ts`, `routes/rest/download-mirror.get.ts` | Pass | Pass | N/A | Pass | - |
| Script, service, timer, the nginx site file | Pass | Pass | N/A | Pass | - |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All files in the inventory | Pass | Pass | Low | Pass | The site file goes into `sites-enabled/` and sorts second |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `releases`, `WslArchive.get`, the `request` argument, truncating on a transport error | Pass | Pass | Pass | Pass | No dead code found in the touched files |
| Removing the mirror from the server | Pass | Pass | Pass | Pass | With the certificate |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Two sources | No | Pass | Pass | Approved behavior |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| App, website, server | Pass: without the website's route the app stays on GitHub | Pass | Pass | Pass |
| The paused branch of 843 | Pass: 843 updates from `personal` when it goes on | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Going on after a break; a file still being copied | Yes | Pass | Pass | Pass | - |

## Design Walk Verdict

`Pass`.

- **UC-001, UC-002:** hold. A visitor elsewhere, or with an unknown address, causes no `HEAD`.
- **UC-003:** holds. My search for a way to the mirror from outside China:
  - App outside China, website down or answering nonsense: GitHub only.
  - The description: the mirror's only when GitHub's can't be read and the website allows it now.
  - Wrong bytes: bound to the description's source; if that is the mirror, only after a new yes.
  - VPN switched on, or the PC taken abroad, during the stream or a pause: the break leads to a new question, and then GitHub.
  - Next part: asks again.
  - The PC falls asleep during the race and wakes abroad: AR-009.
- **UC-004:**
  - Restart: my two cases of round 1 now end on the right drive, because that drive misses fewer bytes. The drive with 1 GB to spare still fits.
  - Offline for less than 2 minutes: goes on by itself. Offline for good: the message after 2 minutes of trying.
  - Wrong bytes from the mirror: `wrongBytes` binds that file to the description's source, and Try again gets the right ones.
  - The PC sleeps: goes on after waking with the full 2 minutes, whether a stream was open, a pause was running, or most of the 2 minutes was already used.
- **UC-005:** holds.
  - Many betas, or a published release without files, remove nothing.
  - A republished release can be incomplete for some minutes. The script may then fetch one file of an older release, but it deletes nothing that is needed, and the next look at the list corrects it.
  - A file that never arrives fails in bounded time, and its pieces stay.
- **Certificate:** its own deploy hook, proven by a test renewal and the web server's log.

## Material Premise Validation (Only When Needed)

### `MP-001` — the app starts again while a system download is unfinished

- Related approved requirement or established contract: REQ-006, AC-009
- Relevant use case(s): UC-004
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: the user closes the app or the PC during a download of over an hour
- Support evidence: AC-009 names the restart
- Forward path: `check()` starts with no chosen drive (`windowsSetup.ts:90`; `--resume-wsl` exists only after the Windows restart) → `setupDrives` puts C: last and sorts the others by free space (`:30`) → the first that fits is preselected (`:109`) → `fetch` opens that drive's folder
- Lifecycle preconditions and material consequence: he had picked another drive than the default, or two data drives have similar free space. The finished part stays on the first drive and the download starts from zero
- Reachability: `Reachable`, reproduced with the current `WindowsSetup`
- Review consequence: AR-002, resolved in SR-002

### `MP-002` — the connection is away for some seconds, or the PC sleeps

- Related approved requirement or established contract: REQ-006, UC-004 ("goes on by itself")
- Relevant use case(s): UC-004
- Initiating basis kind: `System`
- Independent product-supported initiating trigger: Wi-Fi reconnects; or Windows puts the PC to sleep while the user is away
- Support evidence: the download takes over an hour. Windows 11 sleeps after 5 minutes without input on mains and 3 on battery on newer laptops, by default ([Microsoft](https://support.microsoft.com/en-us/kb/5017185), [Neowin](https://www.neowin.net/news/microsoft-quietly-improved-windows-11-25h2-24h2-modern-standby/)). The app doesn't keep the PC awake: no `powerSaveBlocker` in `autobyteus-web/electron`
- Forward path, short break: resolved in SR-002
- Forward path, sleep: resolved in SR-003. The step that contains the sleep takes far longer than its limit, so the sum goes back to zero
- Lifecycle preconditions and material consequence: no coincidence. Without the rule, the user would have to press Try again after each sleep
- Reachability: `Reachable`, from the text of DS-003; not run on a Windows PC. Older laptops sleep later by default (15 to 30 minutes), still within the download
- Review consequence: AR-003, resolved in SR-003

### `MP-003` — a file of a stable release is replaced on GitHub

- Related approved requirement or established contract: UC-005; `RELEASE.md`, "Acting on it": "republish an existing tag with `pnpm release:manual-dispatch`"
- Relevant use case(s): UC-004, UC-005
- Initiating basis kind: `Operational`
- Independent product-supported initiating trigger: the operator republishes a tag, which builds all files again and uploads them under the same names
- Support evidence: `RELEASE.md`; `release-desktop.yml:811-850`. The design walks this case itself
- Forward path: GitHub's description is new → the mirror still holds the old parts → the race in China picks the mirror → the hash doesn't match
- Lifecycle preconditions and material consequence: rare, but then it lasts as long as the script needs to reach the archive, hours by E-21
- Reachability: `Reachable`
- Review consequence: AR-004, resolved in SR-002

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`: ready for implementation. The missing DNS record blocks only the installation on the server.

## Findings

AR-001 to AR-008 are resolved; the revision record has the evidence. Two `Low` findings, both to be settled during implementation:

### AR-009 — DS-003 doesn't say that sleep makes the website's answer old

- Type and severity: `Design Impact`, `Low`; category 11
- Protects: REQ-009, AC-018
- Scope: `Within Approved Scope`. Changes approved behavior: `No`
- Problem: the winner's stream is a new connection after the race. DS-003 resets the sum when a step contained a sleep, but keeps the answer. If the PC falls asleep in the question or the race and wakes up outside China, the stream goes to the mirror. In my model this was the only contact from outside
- Why `Low`: I-0 already decides it, since an answer from before the sleep isn't "directly before"; the text of DS-003 only has to say so. It also takes a lid closed within about 8 s of a start and opened in another country. The consequence is one connection
- Required update: when the question or the race contained a sleep, ask again before any connection to the mirror. The check for the sleep exists already
- Test: the clock jumps an hour during the race and the website then answers `null`: no further request to the mirror

### AR-010 — Where `mirrorFor` gets the base address isn't named

- Type and severity: `Design Impact`, `Low`; category 7
- Protects: REQ-001, C-2
- Scope: `Within Approved Scope`. Changes approved behavior: `No`
- Problem: the Ownership Map gives the mirror's address to `DownloadMirror`, but its interface has only `urlFor`. Read literally, `DownloadService` would have to read `DOWNLOAD_MIRROR_URL` a second time
- Required update: `DownloadMirror` reads the setting once and offers the base address with `/` at the end; `mirrorFor` returns that

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | - |
| 2 | `Data Contract And Persisted Data` | 10 | - |
| 3 | `Data-Flow Spines` | 10 | - |
| 4 | `Boundary Encapsulation` | 10 | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 9.5 | AR-010 |
| 8 | `Shared Structures` | 10 | - |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 9.5 | AR-009 |

Overall: 9.9/10 (average). Pass bar: 9.5 in every category. All categories were scored again, because SR-004 adds a contract, an invariant, a spine and a route.

## Classification

N/A: the review passed.

## Recommended Recipient

`/implementation_engineer`, then a notice to `/solution_designer`

## Residual Risks

- **The address list ages.** It is a file in the website, and I-0 now rests on it. Today it holds no address registered outside mainland China. Of the addresses that were Chinese a year ago, about 207,000 of 343 million are registered elsewhere now, nearly all in Singapore and Hong Kong and about 1,000 in the USA, none in Germany. Suggestion: refresh it with `node scripts/update-mainland-china-ips.mjs` from time to time, for example with each website release.
- **A registry entry isn't a place.** A Chinese company's network abroad may be registered in China (ASM-002, accepted).
- **The website doesn't answer in time in China.** The app then stays on slow GitHub until the next break, which can take hours. The design accepts this. The 5 s limit is based on five answers to the server (1.2 to 1.5 s), not on a home connection. Suggestion if it shows up in practice: ask again while GitHub is streaming, only when there was no answer.
- **Shared connection.** One download can use all of it, and the server's other services feel that. The user was told on 2026-12-30.
- **The download stands still while the PC sleeps,** as today; out of scope by the requirements. The rule is tried on a simulated clock only. A sleep of a few seconds, up to a step's limit plus 10 s, counts as trying time; that costs at most 40 s of the 2 minutes.
- **Up to 5 minutes of a wrong "yes".** The website remembers that a file is there. If the mirror goes away or removes the file in that time, a visitor's download fails once. This is the price of not asking every time.
- **Unfinished archives of older app versions,** or on a drive the user left, stay there, as today, now up to 2.8 GB. 843's REQ-006 covers them.
- **A proxy set in Windows is not used** by the app's download, as today. 843's REQ-013 covers it.
- **Not measured:** a home connection in China; the website's host to our server.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (all three premises are reachable)
- Score: overall 9.9/10; category 7: 9.5 (AR-010), category 11: 9.5 (AR-009)
- Notes: AC-016's network record of a packaged app outside China is the proof of REQ-009 and must not be skipped. A real sleep of a Windows PC, a home connection in China and the installation on the server are still to be proven by the later stages.
