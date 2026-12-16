# Requirements Document: Voice Input on every node, with a configurable transcription provider

## Document Status

- **Status:** Approved
- **Current solution revision ID:** SR-008
- **Package identifier:** `voice-input-transcription-853`
- **Request / ticket:** autobyteus-853 (widened in place 2026-12-15; 855 merged into it)
- **Requested by:** `/project_task_manager` for the founder (the founder also directs this conversation)
- **Requirements owner:** Solution Designer
- **Date:** 2026-12-16
- **Approved by and reference:** the Solution Designer within the founder's direction, user informed.
  - The founder's answers of 2026-12-15/16 settle SR-001's open decisions:
    - "yeah" to: a separate transcription server project with a network API; a key once it listens beyond its own computer; the industry-standard transcription API;
    - "some users have their own transcription endpoints they want to use … they can just configure";
    - "start to write the contract file and validate it. Then we start the design process."
  - The informing message is this conversation, 2026-12-16.
  - SR-003 (2026-12-16) stays within the same direction; approved by the Solution Designer, user informed. It:
    - corrects facts the contract validation and design found: UC-006's trigger, the sizes, and how failures reach the clients (REQ-007, contract F-5);
    - adds UC-014 (where this computer's microphone choice and Test show) and the passing-through UC-015 (memory given back when idle).
  - SR-004 (2026-12-16) answers the Product Team's consistency questions, within the same direction; approved by the Solution Designer, user informed. It:
    - corrects UC-001: an unknown model shows at dictation, with the server's own message, not as Not ready (the readiness check cannot tell; a model list is not a reliable test);
    - adds to REQ-011: a saved key is never sent to an address of another origin;
    - widens REQ-019 with the card's status line, the note on another node's Extensions page and the microphone panel's not-ready line.
  - SR-006 (2026-12-16) records the founder's direction for the settings page, which he approved himself: "it's a very simple UI … the voice input extension basically allows user to provide like different transcription servers. One is built-in … Others allow us to give the URL … Maybe we integrate Google in the future as well." Voice Input's settings offer the transcription provider as options: **Built-in** (download our server once, run it; its own settings include allowing other computers) and **Other server** (address, key, model). Google is a later provider (FU-003). No behavior changes; the names and the page's structure do.
  - SR-008 (2026-12-16) adds the founder's own requests: the founder, 2026-12-16: "By the way this ticket needs a release of beta please. And of course … the testing should make sure that the Docker node can also be used … I guess the API E2E are able to test that part. Yeah, please update in the requirements." It adds REQ-021 (a beta release of this ticket) and AC-020 (a Docker node dictates end to end through Voice Input 2.0.0, proven by API/E2E on a new throwaway container), with AC-021 for the release. Approved by the founder's own words.
- **Exact approved requirements baseline:** SR-008 (this document).
- **Behavior-defining supplements:** `data-contract.md` (validated 29 of 29; SR-004 additions are Voice Input logic, verified by implementation tests). The Product Team's UI/UX spec: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/voice-input-providers-853/ui-ux-spec.md` (Approved; visual references `…/visual-references/` VIS-001 to VIS-030; design repository branch `personal`, design commit `eaeb08f82f`, ticket closed at `02336c304b`). **Current (2026-12-16): revision 3** (the founder's provider dropdown), Approved, at the same path; visual references `…/visual-references/` (43 images); design commit `e5445b76`, approval commit `52545f69`, `personal` head `e96a787f`. Earlier revisions 1 and 2 are superseded.

## Problem And Desired Outcome

- **Problem:** a phone can dictate only on a node that has Voice Input. Voice Input bundles dictation with about 1.8 GB of speech software and model (Apple silicon: a 1.3 GB prepared environment and a 459 MB model) and is offered only on the desktop app's own node and four platforms. The founder's Docker node on Linux ARM64 can never dictate (853 diagnosis).
- **Desired outcome:**
  - **Voice Input** becomes a small extension offered on every node. Each node's Voice Input uses one **transcription provider** chosen by its owner:
    - **Built-in**, the AutoByteus Transcription Server on the node's own computer: our own server, its own project, which Voice Input downloads and starts;
    - or a **transcription endpoint** speaking the industry-standard transcription API, given by its address, plus a key and model when it needs them. Examples: another computer's AutoByteus Transcription Server (the Mac), the user's own endpoint (Speaches, LocalAI, whisper.cpp), or a service with that API.
  - Phones and desktops dictate exactly as today.
- **Observable definition of success:**
  1. On the Mac, Voice Input uses this computer, and "Allow other computers" is on, showing an address and key.
  2. On the Docker ARM64 node, the owner turns on Voice Input and enters that address and key.
  3. A phone connected to the Docker node shows the microphone, and a dictation returns editable text, transcribed by the Mac.
  4. Nothing changes in the phone app or the desktop, and the Mac's existing install keeps dictating without downloading the speech model again.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| Node owner | set up dictation per node | turn on Voice Input anywhere; choose and see the provider; allow other computers to use this computer's server | configured from a desktop window (owner credential) |
| Phone user | dictate on any node | the microphone appears when the node can dictate; 848 flow | phone app 1.5.18 unchanged |
| Desktop user | dictate in any window | same as today | 848 desktop flow unchanged |
| AutoByteus Transcription Server | turn recordings into text | serves its own computer without a key; other computers only when allowed, with the key | no audio or text kept or logged |
| Third-party endpoint | transcribe | reached only when the owner configured it | its operator's own policy applies |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps → Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | the owner sets up dictation on a node that cannot run our server (a container, Linux ARM64, any node) | the node's Extensions settings → install Voice Input (small) → provider "Transcription endpoint" → address (+ key, model) → status Ready | address unreachable or key refused: Not ready with the reason; a model the server does not know fails at dictation with the server's own message (SR-004); a plain-http address that is not private is refused (REQ-011) | New | not offered (`extension-manager.ts:107`) | as described | the founder's direction |
| UC-002 | User | a phone user dictates on a node whose Voice Input uses an endpoint | the phone records (848) → the node's N-2 → Voice Input sends it to the endpoint → the text returns as an editable draft | unreachable, refused, too large or failed: the 848 error toast; nothing inserted; availability re-read | Changed | local only | as described | the founder's direction |
| UC-003 | User | the owner chooses "Built-in" (the AutoByteus Transcription Server) on a supported platform | Voice Input downloads the server and its speech model, and prepares its environment (about 1.8 GB on Apple silicon, once), starts it on this computer only, status Getting ready → Ready | the platform has no build: the option is unavailable with the reason; download or start failure: Failed with the reason | Changed | one bundled install | the server is its own project; Voice Input installs, starts and stops it | the founder's direction |
| UC-004 | User | the owner allows other computers to use this computer's server, or stops it | turn on "Allow other computers" → the server also listens on this computer's network addresses and requires the key → the settings show the addresses and the key; off → only this computer can reach it | there is no local server: the switch is unavailable | New | none | as described; off by default | the founder agreed (2026-12-15) |
| UC-005 | System | the provider becomes unusable (the Mac asleep or off, unreachable, key changed, the server stopped, the endpoint down) | the node's availability turns false → the microphone hides at the next availability read; the settings show the reason; the configuration is kept and works again when the provider returns | a dictation in flight fails with the 848 error | Changed | N/A | as described | supported |
| UC-006 | Operational | the owner of a desktop node with Voice Input 1.0.0 updates Voice Input (the extension Update in Extensions settings). Updating AutoByteus alone changes nothing: 1.0.0 keeps dictating | after the Update, dictation works with no further action: provider "this computer", same language, same on/off; the speech model is not downloaded again and the prepared environment is reused | carry-over fails: the old install keeps working; nothing deleted | Changed | 1.0.0 holds runtime, model, language | as described | the founder's Mac |
| UC-007 | User | a desktop window of any node | records with this computer's microphone → the embedded node | as today | Passing through | `computerDictationHome.ts` | Same as current, whatever the embedded node's provider | 848 |
| UC-008 | User | a phone on a node whose Voice Input uses this computer | as 848 | as 848 | Passing through | 848 | Same as current | 848 |
| UC-009 | User | the owner changes a node's dictation settings | change the language, the provider, the endpoint's address, key or model, or turn Voice Input off → applies to the next availability read and dictation | a change to an unready provider is saved and shown Not ready with the reason | Changed | language only | as described | supported |
| UC-010 | Contract | every provider | one recording + language → text, with the standard transcription API as the wire contract to endpoints, and our server implementing it | refusals per REQ-007 | New | the local action only | as described | the founder: "the industry-standard transcription API" |
| UC-011 | Contract | a node on an earlier AutoByteus reads the catalog after this ships | its Voice Input 1.0.0 keeps dictating; nothing it cannot run is offered | an entry needing a newer AutoByteus shows "Needs a newer AutoByteus" | Passing through | the contract-version rule | Same as current | extension contract |
| UC-012 | User | the owner uses their own existing endpoint (Speaches, LocalAI, whisper.cpp, or a service with the standard API) | same steps as UC-001 with its address, key and model → dictation through it | as UC-001; its own size and model limits answer with their errors | New | none | as described | the founder: "users have their own transcription endpoints" |
| UC-013 | User | the owner replaces the server's key (for example, it leaked) | "New key" → the old key is refused from then on; the new key is shown | N/A | New | none | as described | security practice |
| UC-014 | User | the owner opens the Extensions page of another node (for example the Docker node) in a desktop window | that node's Voice Input card shows that node's own settings; this computer's microphone choice and Test show only on the card of the node this computer dictates with (the desktop's own node) | N/A | Changed (found in design) | the microphone panel shows under every Voice Input card (`ExtensionsManager.vue:60`); harmless while Voice Input was offered only on the desktop's own node | as described | follows from REQ-001 |
| UC-015 | System | 30 minutes pass without dictation on a computer whose server runs | the speech model's memory is given back; the next dictation loads it again (seconds) and works | N/A | Passing through | 1.0.0 stops its worker after 30 minutes (`voice-input/server/index.mjs:23-24, 124-131`) | Same as current for this computer's memory; the server keeps listening so other computers can still use it | 516 REQ-012 |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why | Evidence |
| --- | --- | --- | --- |
| The phone connects to a second node just for dictation | Unsupported | node-side Voice Input chosen; the phone stays single-node (848) | discussion 2026-12-15 |
| Our server forwards to another server | Unsupported | the server only transcribes with its own model; one destination per recording | DEC-003 |
| Named cloud integrations with their own non-standard APIs (Google Speech-to-Text) and presets | Out of scope | later provider kinds (REQ-015) | Task: no cloud integration now |
| Pairing-based serving (SR-001 REQ-004) | Superseded | the founder chose endpoint + key | SR-002 |
| A phone configures Voice Input | Unsupported | owner-only (NA-7) | `node-route-permissions.ts` |
| Streaming (live) transcription | Out of scope | 848 dictation is record-then-transcribe | 848 |

## Scope Guardrail (Mandatory)

### In Scope

- UC-001 to UC-006, UC-009, UC-010, UC-012, UC-013, UC-014 and UC-015.
- REQ-017 (the privacy policy).
- Three repositories:
  - `autobyteus-voice-runtime`, evolving into the AutoByteus Transcription Server;
  - `autobyteus-extensions`: Voice Input and the catalog;
  - `autobyteus-workspace`: offering, compatibility, docs, privacy policy.

### Out Of Scope

- The phone app, its bridge and UI.
- Desktop recording, the microphone choice and the Test.
- The composer.
- Named cloud integrations and presets.
- The speech model's selection and quality.
- Pairing.
- Releases beyond REQ-021's beta: no stable release. (Until SR-008, this line read "none is authorized by this Task"; the founder's 2026-12-16 request superseded it, see DEC-017.)

### Non-Goals

- Failover between providers.
- Load balancing.
- Streaming.
- Making the phone explain the missing microphone.

### Preserved Behavior Boundary

- UC-007, UC-008 and UC-011.
- 848 N-1/N-2 shapes and codes.
- The rule that the microphone shows only when the node answers `available`.
- Extension lifecycle semantics.

### Prerequisites

None found. ASM-001 and ASM-002 are verified in design; a failure becomes a prerequisite or a requirement change.

### Review Authority

Every blocking finding cites a UC, REQ or AC; anything new is a Requirement Gap.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Voice Input is offered on every node and every platform, including containers and Linux ARM64. Installing it downloads no speech model. | UC-001 | Must | 853 root cause | the offering rule is ours; the dictation part is plain JavaScript | the founder's direction |
| REQ-002 | Each node's Voice Input uses exactly one provider, chosen by its owner: **Built-in**, the AutoByteus Transcription Server on the node's own computer (only where it has a build), or **Other server**, a transcription endpoint (an address; a key and a model when needed). The configuration belongs to that node's Voice Input. | UC-001, UC-003, UC-009, UC-012 | Must | the founder: "configure the transcription server where it comes from" | N/A | the founder |
| REQ-003 | The AutoByteus Transcription Server is its own project with its own releases (evolving `autobyteus-voice-runtime`). It runs as a server implementing the transcription contract (REQ-010) with today's speech runtime and model, on the platforms the runtime builds for (darwin-arm64, darwin-x64, linux-x64, win32-x64). Voice Input downloads, starts and stops it only when it is the chosen provider. | UC-003 | Must | the founder: "the transcription server belongs to its own project … the extension will download it … it will start the server" | runtime 0.3.2 manifest lists these four builds (investigation notes) | the founder |
| REQ-004 | By default the server accepts requests only from its own computer, without a key. With "Allow other computers" on, it also accepts requests on this computer's network addresses, each needing the server's key. Off by default. The settings show the addresses and the key; "New key" replaces it; turning it off stops network access. | UC-004, UC-013 | Must | open network access without a key would let anyone reachable use the computer | N/A | the founder agreed 2026-12-15 |
| REQ-005 | A node's dictation availability (N-1) is true exactly when Voice Input is on and its provider can transcribe now: this computer's server ready, or the endpoint answering within a bounded check with the configured key. | UC-001, UC-002, UC-005, UC-008 | Must | keeps the 848 microphone rule truthful | N/A | 848 |
| REQ-006 | Recordings up to the 848 limit (10 minutes) from phones and desktops transcribe through the AutoByteus Transcription Server, on this computer or another. Voice Input sends a recording no larger than 25 MB for 10 minutes, the common limit of standard endpoints. A third-party endpoint's own limits answer with its error. | UC-002, UC-010, UC-012 | Must | the clients do not change | 16 kHz mono PCM16 is 19.2 MB per 10 minutes; desktop recordings at 48 kHz are 57.6 MB (design: resample) | 848 DEC-007 |
| REQ-007 | When the provider cannot transcribe, nothing is inserted and the failure reaches the clients through the existing 848 answer: the generic failure (`ACTION_FAILED`) with a message naming the cause (cannot be reached, key refused, too long, busy, or the provider's own message). The desktop shows the message; the phone app 1.5.18 shows its own "Voice transcription failed", unchanged; Voice Input's settings show the cause. The node's own codes (`EXTENSION_OFF`, `EXTENSION_NOT_INSTALLED`, `EXTENSION_BUSY` during a lifecycle change) are unchanged. | UC-002, UC-005 | Must | the phone app and the node are unchanged | `extension-manager.ts:218-223` answers every part error `ACTION_FAILED` with its message; `voiceInputStore.ts:55-61, 259-260` (contract F-5) | 848 error mapping |
| REQ-008 | The language is the dictating node's Voice Input setting (`auto`, `en`, `zh`) and travels with each request: `auto` sends none, the others their ISO-639-1 code. | UC-002, UC-009, UC-010 | Must | the person dictating chose it | the standard API's `language` is ISO-639-1 and optional | DEC-006 |
| REQ-009 | Voice Input and the AutoByteus Transcription Server keep a recording only in memory or a temporary file deleted when its transcription ends, and write neither audio nor text to any log. The server keeps one metadata-only line per request from another computer: time, caller address, duration, outcome. A third-party endpoint's handling is its operator's; the settings say recordings go there. | UC-002, UC-004, UC-012 | Must | the privacy promise | today's local part already does this | 852; DEC-007 |
| REQ-010 | The transcription contract is the standard transcription API's common subset: `POST <base>/v1/audio/transcriptions`, multipart `file` (WAV), `model`, optional `language`, `response_format=json` → `{text}` (plus `language` when the endpoint gives it). An optional key travels as `Authorization: Bearer <key>`. Our server implements it; Voice Input maps the answer to the 848 result `{text, noSpeech, detectedLanguage}`. | UC-010, UC-012 | Must | the founder: industry-standard API; users' own endpoints | OpenAI, Groq, Speaches, LocalAI and whisper.cpp implement it (sources in the investigation notes) | the founder |
| REQ-011 | Only the owner changes Voice Input and server settings (owner credential); phones only dictate. The key is stored with Voice Input's settings on that node, readable only by the node's user account. It is never returned to phones, never logged, and shown to the owner only on request. A saved key is sent only to the origin (scheme, host, port) it was saved with: changing the address to another origin without entering a key clears it (SR-004). Plain `http` is accepted only for this computer's own address and private-network addresses (LAN, Tailscale); any other address needs `https`. | UC-001, UC-004, UC-009 | Must | security | N/A | the founder: "you know the best where to save"; DEC-009, DEC-010 |
| REQ-012 | Voice Input's settings show where recordings go (this computer / the endpoint's host), the language, and the status with the reason when not ready. On a computer whose server allows others, the switch, the addresses and the key. | UC-001, UC-004, UC-005, UC-009 | Must | transparency | N/A | privacy |
| REQ-013 | An existing Voice Input 1.0.0 install keeps dictating until its owner updates Voice Input, and carries over at that Update: provider "this computer", the same language and on/off, dictation without further action. The speech model is not downloaded again, and the prepared environment is reused when the new server needs the same packages. The new server program (a few KB) is downloaded. If the carry-over fails, the old install keeps working and nothing is deleted. | UC-006 | Must | the founder's own Mac | runtime 0.3.2 on darwin-arm64: archive ~4.5 KB, prepared environment ~1.3 GB, model 459 MB (investigation notes) | data continuity; DEC-012 |
| REQ-014 | 848 is preserved: N-1/N-2 shapes and codes, the phone app 1.5.18, the bridge and the desktop flow are unchanged; no phone release is needed. | UC-007, UC-008 | Must | the Task | N/A | the Task |
| REQ-015 | A later provider kind (for example a named cloud API with its own request shape) can be added without changing clients, existing configurations or other kinds. | UC-010 | Should | the founder: "support different providers" | N/A | the founder |
| REQ-016 | Nodes on an earlier AutoByteus keep working with the published catalog: existing installs keep dictating; nothing they cannot run is offered. | UC-011 | Must | nodes update at different times | the contract-version rule | extension contract |
| REQ-017 | The release that delivers providers updates the phone privacy policy (852 text; exact edit in `privacy-policy-update.md`): the recording goes to the connected node, which sends it to the transcription provider its owner set up (that computer, another computer, or a transcription service the owner chose); never to the app developer. | UC-002, UC-012 | Must | 852 says "nowhere else" and "not … an online speech service" | N/A | 851/852 |
| REQ-018 | Voice Input never switches provider by itself: when the provider fails, it stays chosen and shows Not ready. | UC-005 | Must | no surprise recording destination | N/A | privacy |
| REQ-019 | This computer's microphone choice and Test show only on the Voice Input card of the node this computer dictates with (the desktop's own node). Another node's Voice Input card shows only that node's own settings, with a note that this app's microphone buttons use this computer's own node (SR-004). The panel says when this computer's Voice Input is on but not ready. The card's status line shows only while its settings are closed and Voice Input is on, and follows the page's status within one poll (SR-004). | UC-014 | Must | the Test transcribes on the desktop's own node (`computerDictationHome.ts`), so under another node's card it would test a different node than the card shows | `ExtensionsManager.vue:60`; `voiceInputStore.ts:65-68` | follows from REQ-001 |
| REQ-020 | After 30 minutes without dictation, a computer running its transcription server gives the speech model's memory back while the server keeps answering; the next dictation works after the model loads again. | UC-015 | Must | keeps 1.0.0's memory behavior while other computers depend on the server | 1.0.0 `IDLE_STOP_MS` | 516 REQ-012 |
| REQ-021 | This ticket ships in an AutoByteus **beta** release, in this order: voice runtime `v0.4.0`; the Voice Input package `voice-input-v2.0.0`; the AutoByteus beta carrying the web changes and the updated iOS privacy policy (REQ-017; 852 has merged into `personal`); last, the signed catalog entry that offers Voice Input 2.0.0 to every node (older nodes keep working, REQ-016). Each step follows the project's `RELEASE.md`. | UC-001 to UC-015 | Must | the founder: "this ticket needs a release of beta please" | N/A | the founder (2026-12-16) |

## Acceptance Criteria

| AC ID | REQ IDs | UC IDs | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | a test Linux ARM64 container node | Voice Input is offered; installing it downloads no speech model | N/A | API/E2E on a test node |
| AC-002 | REQ-002, REQ-012 | UC-001, UC-012 | the AC-001 node, endpoint = a test Mac node's server address + key | status Ready; the settings show the endpoint's host | wrong key: Not ready "key refused"; unknown address: "unreachable" | API/E2E plus a settings check |
| AC-003 | REQ-005, REQ-006, REQ-014 | UC-002 | AC-002 | N-1 `{available:true}`; a synthesized 16 kHz WAV to N-2 with a phone credential returns `{output:{text,noSpeech,detectedLanguage}}` with the expected words | N/A | API/E2E with synthesized speech; one emulator run with the real phone app |
| AC-004 | REQ-006 | UC-002, UC-007 | 10-minute recordings at 16 kHz and 48 kHz through a remote server | both transcribe; each request sent is ≤ 25 MB | N/A | API/E2E |
| AC-005 | REQ-005, REQ-007, REQ-018 | UC-005 | server stopped / key replaced / unreachable | availability false within the bounded check; transcribe answers `ACTION_FAILED` with the cause's message (the desktop shows it); reason shown in the settings; configuration kept; restored provider → available | in-flight dictation fails with the toast; nothing inserted | API/E2E per cause |
| AC-006 | REQ-004 | UC-004 | "Allow other computers" off | a request from another computer is refused or cannot connect; this computer's Voice Input still works | N/A | API/E2E |
| AC-007 | REQ-004 | UC-004, UC-013 | on, then "New key" | requests with the old key are refused; with the new key they succeed; requests without a key are refused | N/A | API/E2E |
| AC-008 | REQ-008 | UC-002 | node language `zh` | the request carries `language=zh`; Chinese text returns; `auto` sends no language | N/A | API/E2E with synthesized Chinese audio |
| AC-009 | REQ-009 | UC-002, UC-004 | after successful and failed remote dictations | no audio or temporary file remains on either computer; no audio or text in any log; one metadata line per remote request | N/A | API/E2E file and log inspection |
| AC-010 | REQ-011 | UC-001, UC-004 | a phone credential; the settings file | changing settings is refused for phones; the key is never in any phone answer or log; the settings file is readable only by its owner account; a public `http` address is refused | N/A | API/E2E |
| AC-011 | REQ-003 | UC-003 | a test desktop node on a supported platform | choose this computer → download → Ready → local dictation as 848 | unsupported platform: unavailable with the reason | API/E2E (one platform) |
| AC-012 | REQ-013 | UC-006 | a test data folder holding a real 1.0.0 install (language `zh`, on) | before the Voice Input Update, on the new AutoByteus: 1.0.0 dictates. After it: no model download and no environment rebuild (network and process logs), `zh`, on, "this computer", dictation works | carry-over failure keeps the old install working | API/E2E with a copied test install |
| AC-013 | REQ-014 | UC-007, UC-008 | the 848 suites | pass unchanged | N/A | existing tests plus one emulator run |
| AC-014 | REQ-016 | UC-011 | a 1.5.18-beta.3 test node with the new test-signed catalog | its 1.0.0 keeps dictating; nothing unrunnable is offered | N/A | API/E2E against a test catalog |
| AC-015 | REQ-010 | UC-012 | a third-party standard endpoint (a local Speaches or whisper.cpp server, never a paid account) | dictation through it works | N/A | API/E2E with a local open-source server |
| AC-016 | REQ-015 | UC-010 | design review | the data model admits another provider kind without changing clients or other kinds | N/A | architecture review |
| AC-017 | REQ-017 | UC-002 | the release delivering providers | the published policy states the destination rule | N/A | delivery check |
| AC-018 | REQ-019 | UC-014 | a desktop window of a test node other than the desktop's own, with Voice Input installed | its card shows its settings page, the other-node note, and no microphone choice or Test; the desktop's own node's card shows them; no status line while the settings are open | N/A | web component test plus one desktop check |
| AC-019 | REQ-020 | UC-015 | a running server after the idle time | the model's memory is released and `/v1/models` still answers; the next transcription returns the expected text | N/A | runtime unit test with an injected clock, plus one live release-and-reload check |
| AC-020 | REQ-001, REQ-002, REQ-005, REQ-006, REQ-014 | UC-001, UC-002 | a **new throwaway AutoByteus node container** on this Mac's Docker Desktop, started from this ticket's server image with its own state folder and volumes (the founder allowed new containers for this test, 2026-12-16); a test Mac node of this ticket with Built-in and sharing on | the container node offers Voice Input 2.0.0 from a test-signed catalog; installing it downloads no model; Other server = the Mac test node's address + key → status Ready; N-1 `{available:true}`; a synthesized WAV through N-2 with a phone credential returns the expected words | wrong key → Not ready "refused the key"; Mac server stopped → Not ready "cannot be reached" | API/E2E on Docker Desktop with plain `docker run` (never the AutoByteus Docker launcher against the real daemon); `docker ps -a`, `docker volume ls` and `docker network ls` listed before and after, identical apart from the test's own objects, which are removed at the end; the founder's containers, volumes, settings and nodes untouched |
| AC-021 | REQ-021 | all | the merged ticket | the four release steps are published in order and verified as `RELEASE.md` requires; a beta node offered Voice Input 2.0.0 installs it; the AutoByteus beta version is chosen from the current tags and Apple's version state, not from the default next-beta suggestion, and the chosen version is recorded in the release evidence (DEC-015); the iOS upload of step 3 may finish after step 4 (DEC-017 revision) | a failed step stops the later ones; a version on the closed 1.5.18 line is refused | delivery |

## UI, Interaction, And Experience Requirements

- **Applicable:** Yes. The Voice Input settings page (the extension's own page, `voice-input/ui/index.html`, in the owner's desktop window), plus three AutoByteus texts and one rule that name Voice Input: the card description (catalog copy), the Remove text (`extensions.remove.text.voice-input`, which today says "about 2 GB") and where the microphone panel shows (REQ-019). No phone or composer UI change.
- **Product Design:** requested by the founder (2026-12-16) after the design. The Product Team's spec, found consistent at SR-004: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/voice-input-providers-853/ui-ux-spec.md` (Approved; visual references `…/visual-references/` VIS-001 to VIS-030; design repository branch `personal`, design commit `eaeb08f82f`, ticket closed at `02336c304b`). **Current (2026-12-16): revision 3** (the founder's provider dropdown), Approved, at the same path; visual references `…/visual-references/` (43 images); design commit `e5445b76`, approval commit `52545f69`, `personal` head `e96a787f`. Earlier revisions 1 and 2 are superseded.
- **Wording:** the UI and every message call the thing "a transcription server" (the code keeps `provider`).
- **Structure (SR-006, the founder):** one setting, the transcription provider, with the options **Built-in** and **Other server**; choosing one shows only its settings. No question phrased as "where". Later providers (Google, FU-003) join as more options.
- **Required states:**
  - Voice Input: Off; On with Getting ready, Ready, or Not ready (with the reason).
  - Provider: this computer (with the "Allow other computers" switch, the addresses, the key and New key), or endpoint (address, key, model).
  - Language.
  - Where recordings go.
- **Product decisions that need the user:** none now. The Product Team brings its own.

## Quality And Non-Functional Requirements

| QR ID | REQ / AC | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-006 | Performance | a remote dictation adds at most the transfer time + 1 s to the server's own time; measured for 10 s, 60 s and 10 min | test nodes on one LAN or tailnet | measured in API/E2E |
| QR-002 | REQ-009 | Privacy | zero audio or text in any log | all paths, including failures | AC-009 |
| QR-003 | REQ-005 | Reliability | an availability answer within 5 s even when the endpoint does not answer | endpoint unreachable | API/E2E |
| QR-004 | REQ-013 | Compatibility | no model re-download on update | existing install | AC-012 |

## Data Continuity And Acceptable Loss

- **Persisted data affected:** Yes.
- **Must be preserved:** the 1.0.0 speech model files, the prepared environment (when the new server needs the same packages), the language, on/off.
- **Acceptable:** downloading a new server program; replacing the 1.0.0 runtime folder once the new server works.
- **Retention:** recordings never outlive one transcription on our components.
- **Transition mechanism:** `data-contract.md` C-7 (Voice Input 2.0.0's `install` at the owner's Update).

## External Contracts And Dependencies

| Contract | Constraint | Authority | Risk |
| --- | --- | --- | --- |
| 848 N-1/N-2, B-1 | unchanged | autobyteus-848 | none |
| the standard transcription API | its common subset only | OpenAI API reference; Groq, Speaches, LocalAI, whisper.cpp docs | variations among implementations: the contract validation covers them |
| the extension contract and signed catalog | older nodes keep working | `docs/modules/extensions.md` | REQ-016 |
| `autobyteus-voice-runtime` releases | the server's builds and model | its repository | its current main branch is mid-redesign (README: macOS only); the design pins the base |
| the iOS privacy policy (852) and the App Store submission (851) | true for what ships | the 852 branch | REQ-017 |

## Supplemental Artifacts

| Artifact | Purpose | IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| `/Users/normy/autobyteus_org/autobyteus-delivery-records/phone-mic-docker-853-20261215/investigation.md` | the 853 diagnosis | UC-001 | final | evidence only |
| `data-contract.md` and `contract-validation/` | the data contract and its executable validation | REQ-002 to REQ-013 | validated, 29 of 29; SR-004 additions verified by implementation tests | Solution Designer (SR-004) |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | a Docker container on the Mac reaches the Mac's server on a network address (Tailscale address or `host.docker.internal`) | the founder's scenario | experiment in design with test processes | open |
| ASM-002 | the server's builds run on non-desktop nodes of supported platforms (for example linux-x64 containers) | REQ-003 | experiment in design; else narrowed with the founder | open |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How is another computer chosen? | setup and security | paired node vs address + key | the founder chose address + key (2026-12-16): one model for our server, users' own endpoints and services | Founder | Decided (SR-002) |
| DEC-002 | Can other computers use this computer's server by default? | security and resources | off vs on | off until the owner turns it on; a key is needed (the founder agreed) | Founder | Decided |
| DEC-003 | Can our server forward? | destination clarity | no vs yes | one destination per recording | Solution Designer | Decided |
| DEC-004 | Where is our server offered? | REQ-003 | desktop only vs every node with a build | wherever the runtime builds, subject to ASM-002 | Solution Designer | Decided |
| DEC-005 | One step on a desktop? | usability | separate installs vs Voice Input installs the server when chosen | the founder: "the extension will download it … it will start the server" | Founder | Decided |
| DEC-006 | Whose language? | correct text | dictating node vs server | the dictating node | Solution Designer | Decided |
| DEC-007 | What does our server record? | privacy | nothing vs metadata | metadata only, for requests from other computers | Solution Designer | Decided |
| DEC-008 | The microphone when the provider is down? | 848 consistency | hide vs show and fail | hide (848 rule); the reason is in the settings | Solution Designer | Decided |
| DEC-009 | Plain http? | key and audio exposure | always vs private only | http only to this computer and private networks (Tailscale is encrypted), https otherwise | Solution Designer | Decided |
| DEC-010 | Where is the key kept? | security | Voice Input settings (owner-only file) vs the node's secret store | an extension cannot reach the node's secret store today; an owner-only file on that node, never returned to phones or logged. Revisit for named cloud providers (REQ-015). | Solution Designer | Decided |
| DEC-011 | Are third-party endpoints in scope now? | scope | the founder: "users have their own transcription endpoints … they can just configure" | in scope through the generic endpoint kind; named integrations and presets later | Founder | Decided |
| DEC-012 | Re-download on migration? | data continuity | none vs the server program only | the model and the prepared environment (together about 1.8 GB) are kept; only the new server program (a few KB) downloads | Solution Designer | Decided (SR-003 corrected the sizes) |
| DEC-013 | Where does API/E2E prove the non-Mac platforms and the container path? | evidence | (a) the founder's Docker Desktop VM; (b) GitHub-hosted runners; (c) accept untested | **(b) now, (a) only with the founder's yes (asked 2026-12-16):** throwaway GitHub Actions runs on a throwaway branch of `autobyteus-voice-runtime` (never a release tag; no publish step): **ubuntu-latest (linux-x64)** builds the 0.4.0 bundle, runs a real `prepare` (measures the download, ASM-003), `serve-http` with sharing and a key, and from a `docker run` container on that runner (`--add-host=host.docker.internal:host-gateway`, and the runner's own address) transcribes a committed synthesized WAV through the C-3 client (ASM-001 on Linux), and checks `python3` (3.9+, with `venv`) in the published AutoByteus server image for linux/amd64, which this ticket does not change (ASM-002); **windows-latest** runs `test_prepare_guard.py` (lock wait loop over `msvcrt.locking`, release on kill, stdin lifeline), a real `prepare`, `serve-http` and one transcription (AC-011 on win32). Win32 file permissions (mode 0600) are an accepted residual (the AppData folder's permissions apply). Afterwards the runs and the branch are deleted (`gh api -X DELETE …/actions/runs/<id>`, then the branch). The founder's Docker Desktop, nodes and Windows PC are not used. | Solution Designer | Decided (2026-12-16). **Superseded for the Mac Docker path by the founder's answer (SR-008): (a) is allowed for new throwaway containers, and AC-020 proves the path for real.** Earlier interim decision, kept for the record: **equivalence for the Mac Docker path:** accepted from the hops proven separately: a container reaching a host's server by its private address and `host.docker.internal` (hosted linux-x64 Docker, API-10), and this Mac's server answering on its private addresses with the key (the Mac listener checks). The one unproven hop is Docker Desktop's own NAT on Apple silicon; it is recorded as residual risk, confirmed at the founder's first Docker-node use, or by one throwaway container if he allows (a) later. |
| DEC-014 | ASM-003: the download size on other builds | wording | keep "about 1.8 GB"; a per-platform size in the View; "up to 1.8 GB" | **"up to 1.8 GB"** everywhere the size is shown (catalog description, Built-in's line, the `preparing` message; Chinese "最多约 1.8 GB"). Measured on disk: darwin-arm64 about 1.8 GB, linux-x64 934,275,090 bytes (about 1.25 GB received), win32-x64 800,855,929 bytes, so "about 1.8 GB" overstates Windows by more than half (the review threshold). "Up to" is true on every build and needs no new field. | Solution Designer | Decided (2026-12-16; SR-007) |
| DEC-015 | Which AutoByteus beta version? | release | the default next-beta suggestion vs a version checked against the tags and Apple | **checked:** after 863's release the 1.5.18 line is closed on iOS, 1.5.18 stable was skipped, and `v1.5.19-beta.1` is published (the newest tag on 2026-12-16). Delivery checks the current tags and Apple's version state before tagging and picks the next valid beta (expected `v1.5.19-beta.2` unless a newer tag exists by then). The default helper may still suggest 1.5.18 until 865 lands. The chosen version goes into the release evidence. | Project Task Manager; Solution Designer | Decided (2026-12-16; SR-008 addendum) |
| DEC-016 | API/E2E's remaining runs while this Mac's load is 46–63 (gate 20)? | evidence | (a) run on this Mac despite the load; (b) move what is not Mac-specific to GitHub-hosted runners (as DEC-013); (c) wait | **(b), and the Mac-only rest under TESTING.md as written.** AC-015's whisper.cpp build and real speech go to a GitHub-hosted runner: build from the official source, the verified model, `whisper-server`, and Voice Input's Other server path with synthesized speech (the proof is the HTTP contract, which no Mac detail changes). AC-013's remaining typecheck and caller probes go to a runner too. AC-018's second-window DOM needs the isolated desktop instance and stays on this Mac: it starts when API/E2E returns to it and the 1-minute load is at or below 20, with no wait loop. An exception to the load gate changes a TESTING.md rule, so only the founder can grant it; it was asked of him. The load on 2026-12-16 13:15 came mainly from macOS services (`mediaanalysisd`, `fseventsd`, `mds_stores`) and the Docker Desktop VM, not agent builds; none of them is touched. | Solution Designer | Decided (2026-12-16) |
| DEC-017 | What authorizes REQ-021's publication steps? | release authority (RELEASE.md: nothing in the extensions or runtime repositories is released without the founder's word) | (a) the founder's 2026-12-16 request covers all four steps; (b) ask him to confirm each step | **(a). All four steps are authorized, in order: runtime `v0.4.0` → `voice-input-v2.0.0` → the AutoByteus beta (expected `v1.5.19-beta.2`, rechecked at tagging per DEC-015) with the policy text in `privacy-policy-update.md` → the catalog.** The founder asked for "a release of beta" of this ticket, and when asked to confirm the steps he answered (2026-12-16): "Come on you're the solution designer why are you asking me you make the decisions". That is his word delegating the step decision to the Solution Designer, who decided (a). A failed step stops the later ones (AC-021). No stable release. **Revision (2026-12-16, the founder, directly to delivery):** "But even though the MAC iOS is still undergoing, we can continue with the deployment of the rest, because the MAC iOS is not changed, and it doesn't influence us." Step 4 (the catalog) may proceed once steps 1–3 are published, while the AutoByteus beta's iOS TestFlight upload is still pending. The iOS app has no code change in this ticket: only the policy document changed, and it is published by the merge. The iOS upload stays part of step 3: delivery keeps recovering it, and the release is not complete until the upload succeeds or the founder decides otherwise. Every other step's failure still stops the later ones. | Solution Designer, by the founder's delegation | Decided (2026-12-16) |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001 | AC-001 |
| REQ-002 | UC-001, 003, 009, 012 | AC-002 |
| REQ-003 | UC-003 | AC-011 |
| REQ-004 | UC-004, 013 | AC-006, AC-007 |
| REQ-005 | UC-001, 002, 005, 008 | AC-003, AC-005 |
| REQ-006 | UC-002, 010, 012 | AC-003, AC-004 |
| REQ-007 | UC-002, 005 | AC-005 |
| REQ-008 | UC-002, 009, 010 | AC-008 |
| REQ-009 | UC-002, 004, 012 | AC-009 |
| REQ-010 | UC-010, 012 | AC-015 |
| REQ-011 | UC-001, 004, 009 | AC-010 |
| REQ-012 | UC-001, 004, 005, 009 | AC-002, AC-005 |
| REQ-013 | UC-006 | AC-012 |
| REQ-014 | UC-007, 008 | AC-013 |
| REQ-015 | UC-010 | AC-016 |
| REQ-016 | UC-011 | AC-014 |
| REQ-017 | UC-002, 012 | AC-017 |
| REQ-018 | UC-005 | AC-005 |
| REQ-019 | UC-014 | AC-018 |
| REQ-020 | UC-015 | AC-019 |
| REQ-021 | all | AC-021 |

## Architecture Phase Input

- **Paths to map:** UC-001 to UC-013.
- **Constraints:**
  - 848 unchanged;
  - owner-only configuration;
  - privacy (REQ-009);
  - older-node compatibility;
  - three repositories.
- **Deferred to design:**
  - the data contract (Voice Input configuration, the server's settings and key, the transcription request and result, availability, the 1.0.0 migration);
  - the server's process model and listening;
  - the resampling;
  - the catalog and contract versions.
- **Facts to verify:**
  - ASM-001 and ASM-002;
  - which `autobyteus-voice-runtime` revision to build on;
  - the variations among standard endpoints (the contract validation).

## Readiness Check

### Content Ready For Approval

All items Yes; no content blocker.

### Approved Basis Ready For Design

- Approval recorded: Yes (the Solution Designer within the founder's direction, 2026-12-16; SR-003 and SR-004 the same day)
- Exact basis: SR-008
- Ready for design: Yes
