# Requirements: fast downloads in China

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-007`
- Request / ticket: autobyteus-878
- Requested by: the user, through `/project_task_manager`
- Requirements owner: `/solution_designer`
- Date: 2026-12-30
- Approved by and reference: `Solution Designer within the direction (user informed)`. The user's words are in `investigation-notes.md`, "The user's answers": website by IP, Windows system too, all installation files, plain files on the existing server, server changes approved ("You are free to make changes on the server"), design trusted. REQ-009 is the user's own requirement of 2026-12-30
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: in China, files from GitHub arrive at about 22 to 138 KB/s (E-10). The Windows installer (144 MB) takes from 17 minutes to almost 2 hours, the Linux system for Windows (2.8 GB) from 6 to 35 hours. The app downloads that system over one connection and starts a part of up to 1.9 GB again after every break (E-03).
- Affected: people in mainland China who install AutoByteus.
- Desired outcome: they get the files from our Alibaba Cloud server, without choosing anything.
- Success: a file from our server arrives, complete and correct, at the speed of that server's connection (about 0.7 MB/s, shared by everybody).

## Use Cases

| UC ID | Kind | Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current (Evidence) | Desired | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A visitor in mainland China presses Download on autobyteus.com (any platform) | The browser gets the file from our server | Our server lacks the file or doesn't answer: the file comes from GitHub, as today | Changed | Always GitHub (E-01) | From our server | Supported Normal Scenario: the user's request |
| UC-002 | User | A visitor elsewhere presses Download | GitHub, as today | As today | Passing through | E-01 | Unchanged | Supported Normal Scenario |
| UC-003 | User | The Windows app downloads its Linux system at the first start | In mainland China the app uses the faster of our server and GitHub. Anywhere else, or when the place can't be told, it uses GitHub and never contacts our server. Progress is shown as today | See UC-004 | Changed | GitHub only (E-03) | Faster source in China, GitHub elsewhere | Supported Normal Scenario: the user's request |
| UC-004 | User | The download of UC-003 breaks or stands still | The app goes on by itself where it stopped, from the source that is allowed and faster now | No source delivers for 2 minutes, not counting time the PC sleeps: today's message with Try again, which goes on where it stopped. The app was closed: the next start goes on, on the same drive. Damaged data: refused, today's message | Changed | A break ends the step; the current part starts again (E-03) | Goes on inside the part | Supported Normal Scenario: 2.8 GB at 0.7 MB/s take over an hour |
| UC-005 | Operational | A stable release is published | Our server fetches its files from GitHub by itself, checks them and offers them; the newest three stable releases stay, older ones are removed | A failed or damaged fetch is never offered and is tried again | New | Nothing there | As described | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why Not A Use Case |
| --- | --- | --- |
| Somebody in China on a VPN | Supported, as UC-002 | Counts as outside; for them GitHub is the fast source |
| Betas from our server | Unsupported | The website offers stable releases only; a beta's Windows app uses GitHub (UC-003's fallback) |

## Scope Guardrail (Mandatory)

### In Scope

UC-001, UC-003, UC-004, UC-005.

### Out Of Scope

- App updates (`latest*.yml` and the files they name), extensions, server packages, applications. They stay on GitHub.
- WSL itself, which Windows gets from Microsoft.
- A faster or paid connection for the server, a storage service, anything that costs money.
- The server's other sites and services.
- Keeping the PC awake during the download. It stands still while the PC sleeps, as today.
- A visible source choice on the website or in the app. The user didn't ask for one.
- A stable release of the app. It needs the user's word. The website's release and an app beta have it (DEC-009).

### Non-Goals

- A speed above the server's connection. Many downloads at once share it.

### Preserved Behavior Boundary

UC-002; the website's download count and limit; the Windows setup's screens, texts and SHA-256 checks. The free-space checks keep their limits, but bytes that are already loaded no longer count as still needed (REQ-006).

### Prerequisites

None in other tickets. The address `www.niuzhirui.tech` already points to the server (DEC-008), so no DNS record is needed.

### Review Authority

As in the team's template: a blocking finding cites an approved ID here; new behavior is a `Requirement Gap`.

## Requirements

| ID | Requirement | UC | Rationale | Feasibility | Source |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | A download started on the website from a mainland China address goes to our server when it holds that exact file; in every other case to GitHub | UC-001, UC-002 | The user's request | E-26 | User |
| REQ-002 | A problem with our server never prevents a website download and delays it by at most 3 s | UC-001 | One small server | - | Designer |
| REQ-003 | Every installer the website offers and the Windows app's Linux system are on our server for the newest three stable releases | UC-005 | "all the installation files and also the operating system" | E-21, E-29 | User |
| REQ-004 | Our server offers a file only when it is complete and equals GitHub's SHA-256 | UC-005 | People run these files | E-21, E-29 | Designer |
| REQ-005 | In mainland China, the Windows app downloads its Linux system from whichever of the two sources is faster at that moment | UC-003 | Fast in China, unchanged elsewhere | E-27 | User ("the Windows app will download the Linux system on Ali cloud") |
| REQ-006 | A broken or stalled system download goes on by itself without losing what has arrived, also after Try again and after an app restart. After a restart, setup preselects the drive that holds the unfinished download, unless it no longer fits | UC-004 | Over an hour of download | E-28 | Designer |
| REQ-007 | The app imports a system only when every part and the whole match the release's SHA-256, whatever the source | UC-003, UC-004 | As today | E-03 | Preserved |
| REQ-009 | Outside mainland China, and whenever the place can't be established, neither the app nor a website visitor's browser contacts our download server in China, not even for a test or a small file | UC-002, UC-003, UC-004 | People in Germany and other western countries are very sensitive about downloads from China | E-39, E-41 | User: "it's extremely important" |
| REQ-008 | Nothing else on the server changes: its other sites and services. The one exception is `www.niuzhirui.tech`, which now only says "Gone" and becomes the download address (DEC-008) | UC-005 | The user's | E-06 | User |

## Acceptance Criteria

| ID | REQ | UC | Given | Expected | Verification |
| --- | --- | --- | --- | --- | --- |
| AC-001 | 001 | UC-001 | Mainland China address, our server holds the file | Redirect to our server's file; counted once | Built website, local fixtures |
| AC-002 | 001, 002 | UC-001 | Same address; the file is missing, has another size, the server refuses or hangs | Redirect to GitHub within 3 s plus normal time; counted once | Same |
| AC-003 | 001 | UC-002 | Address outside mainland China, or unknown | Redirect to GitHub; our server is not asked | Same |
| AC-004 | 003, 004 | UC-005 | A stable release on (a stand-in for) GitHub | The files of REQ-003 are offered with GitHub's SHA-256; a beta's and a draft's are not | Script tests; then the real server with a real release |
| AC-005 | 004 | UC-005 | A fetch breaks, never answers, or its bytes don't match | The run gives up on the file in bounded time and goes on with the others; the file is not offered; the next run goes on with what has arrived, or starts again when the bytes were wrong | Script tests |
| AC-006 | 003 | UC-005 | A fourth stable release is complete on GitHub | The oldest release's files are removed once the newest three are all on our server. An incomplete release or any number of betas removes nothing; nor does a GitHub that can't be read | Script tests |
| AC-007 | 005 | UC-003 | In mainland China, one source clearly slower, missing or hanging | The system comes from the other one | App tests with two local servers |
| AC-008 | 006 | UC-004 | The connection breaks, or no byte arrives for 30 s, inside a part | The download goes on at the same byte; nothing that arrived is loaded again except the speed sample (at most 4 MB) | App tests |
| AC-009 | 006 | UC-004 | Both sources fail for 2 minutes while the PC is awake | Today's "didn't finish" message; Try again and an app restart go on at the same byte and on the same drive, also when another drive has more room now or the rest only just fits | App tests |
| AC-010 | 007 | UC-003 | A source delivers wrong bytes | Refused with today's "damaged" message; not imported; Try again loads that part again | App tests |
| AC-011 | 003, 005 | UC-001, UC-003 | A real file from our server over HTTPS | SHA-256 correct; speed at least 0.6 MB/s with one download running, compared with GitHub measured in China at the same time | Real speed check after the installation |
| AC-012 | 008 | UC-005 | Before and after the installation | The same services and ports; the other sites, an unknown name, and every other service that uses the same web server answer the same. Only `www.niuzhirui.tech` answers differently, as the download address | Comparison on the server; the list of private services stays outside the repository |
| AC-013 | 006 | UC-004 | The network is away for less than 2 minutes; or the PC sleeps for any time and the network is back within 2 minutes after waking | The download goes on by itself | App tests |
| AC-014 | 004, 007 | UC-004, UC-005 | A file of a release is replaced on GitHub under the same name | Our server stops offering the old one before it fetches anything else. An app that got the old bytes refuses them, and Try again gets the right ones | Script and app tests |
| AC-015 | 002 | UC-001 | The mirror's certificate is renewed | The web server uses the new one without a person | Test renewal on the server |
| AC-016 | 009 | UC-003 | The app runs outside mainland China | All bytes and the description come from GitHub. No name lookup of and no connection to our download server, from the first start to the finished setup, after a break and after wrong bytes too | App tests that fail on any request to the mirror; network record of a packaged app outside China |
| AC-017 | 009 | UC-003, UC-004 | The website doesn't answer, answers with an error or with something unexpected | As AC-016 | App tests |
| AC-018 | 009 | UC-004 | The place changes during the download (a VPN is switched on or off) and the connection breaks | The place is asked again before anything goes on; the new answer counts | App tests |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. No screen or text changes; the existing texts name no source and stay true.

## Data Continuity And Acceptable Loss

- Persisted data affected: a half-finished system download on a PC. It may be used or loaded again; both are acceptable. The files on our server can always be fetched again.

## External Contracts And Dependencies

| Dependency | Constraint | Risk |
| --- | --- | --- |
| GitHub releases | Release list, SHA-256 digests, Range requests | From the server, slow and changing: 1.3 to 4.5 hours per release (E-21). Until then GitHub serves the file |
| Server's connection | About 0.72 MB/s outbound for everything on it (E-07) | Downloads can slow its other services; the user was told. A faster connection is his choice (E-18) |
| The domain's China filing (ICP) | Needed for a public site on a mainland server | The user states it exists; seen for certain at the first request over the new name |

## Assumptions

| ID | Assumption | Validation |
| --- | --- | --- |
| ASM-002 | The website's list of mainland China addresses never contains an ordinary connection outside China | It lists what the registry has assigned to China. A Chinese company's network abroad can be in it; accepted |
| ASM-001 | A home connection in China reaches our server at about its full speed | AC-011 as far as a client in China is available |

## Decisions

| ID | Question | Reasoning And Decision | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | How many releases to keep | Three take about 14 GB of 67 GB free; the website offers only the newest, an app that is not updated may need its own older one | Designer | Decided |
| DEC-002 | Does the app always use our server in China? | No: it measures. A user in China with a fast VPN is faster with GitHub, and a full server doesn't slow anybody down | User (confirmed 2026-12-30) | Decided |
| DEC-005 | Who tells the app where it is? | Our own website. It knows visitors from mainland China already, and one rule then holds for browser and app. A public service would get every user's address and could stop or change at any time; the Windows region or time zone says nothing about the connection | Designer | Decided |
| DEC-004 | Where the resume inside a part is delivered: here or in the paused autobyteus-843 | Here: 843 is paused on the user's word and this ticket needs it. Only the finished download code is taken over; 843's folder choice, messages, proxy and installer stay there and stay paused, so nothing of his pause changes | Designer | Decided |
| DEC-006 | Where and when are AC-011, AC-012, AC-015, the real-server part of AC-004 and the website's 3 s limit against the real mirror proven? | On the real server, when it is installed: after API/E2E's round and before the merge. Not accepted as unverified: the Task asks for a real speed check. API/E2E doesn't wait for it. The Delivery Engineer installs with RELEASE.md's guide and runs these checks; a failure stops the merge. Until website and app are released nobody uses the mirror, and the guide can undo the installation. Left unproven: the speed at a home connection in China (ASM-001) | Designer, on the user's "You are free to make changes on the server" (2026-12-30) | Decided |
| DEC-007 | How is the changed app proven on Windows while the user's Windows PC is off limits (AC-016 second half; AC-008, 009, 010, 013, 018)? | On GitHub's Windows machines, before the merge: a build-only Desktop run and a throwaway test workflow. The PC is not touched unless the user releases it. What such a machine can't do (importing the finished download into WSL, real sleep) is accepted unverified for the merge: the import code is unchanged, the sleep rule is tested with a jumping clock, and the worst case is that the user presses Try again. It is checked on a real Windows PC before the app is released (FU-878-03) | Designer; GitHub access by the user's earlier decisions for test runs in this repository (autobyteus-884, 2026-12-21) | Decided |
| DEC-008 | Which web address? | `www.niuzhirui.tech`. It points to the server already and nothing uses it; `download.niuzhirui.tech` needs a DNS record in an account the user can't open now. Not the private services' name, and not the bare domain, which stays free for a website. It can be changed later without an app release, because the app gets it from the website | User ("let's use our main domain as you suggested yeah the 3W version go ahead", 2026-12-30) | Decided |
| DEC-009 | Is this ticket released? | Yes, after the checks on the real server have passed and both parts are merged: first a normal release of the website, then a beta of the app. The mirror holds stable releases only, so the beta's Linux system comes from GitHub everywhere; from the mirror it comes with the next stable release, which needs his word | User ("for this ticket we need two release right? One is the beta release for our software, another one is a real release for our website. Anyway, this ticket needs to be released", 2026-12-30) | Decided |
| DEC-003 | A faster connection | Costs money. Works without it | User | Open, blocks nothing |

## Traceability

REQ-001: AC-001 to 003. REQ-002: AC-002, 015. REQ-003: AC-004, 006, 011. REQ-004: AC-004, 005, 014. REQ-005: AC-007, 011. REQ-006: AC-008, 009, 013. REQ-007: AC-010, 014. REQ-008: AC-012. REQ-009: AC-003, 016 to 018.

## Readiness Check

- Use cases, scope, criteria, decisions complete and traceable: `Yes`
- Approval recorded: `Yes`, within the direction, user informed
- Ready for architecture design: `Yes`
