# Requirements Document: Voice Input on every node, with a choice of transcription server

## Document Status

- **Status:** Ready for Approval (two decisions need the founder: DEC-001, DEC-002)
- **Current solution revision ID:** SR-001
- **Package identifier:** `voice-input-transcription-853`
- **Request / ticket:** autobyteus-853 (widened in place 2026-12-15; 855 merged into it)
- **Requested by:** `/project_task_manager` for the founder (the founder also spoke directly in this conversation)
- **Requirements owner:** Solution Designer
- **Date:** 2026-12-15
- **Approved by and reference:** pending
- **Exact approved requirements baseline:** pending
- **Behavior-defining supplements:** none

## Problem And Desired Outcome

- **Problem:** a phone can dictate only when the node it is connected to has Voice Input. Voice Input bundles the dictation feature with a 2 GB speech model, so it is offered only on the desktop app's own node, and only on four platforms. A server node, such as the founder's Docker node on Linux ARM64, can never dictate, so its phone conversations have no microphone.
- **Affected actors:** the node owner; phone users of a node; desktop users; the nodes themselves.
- **Desired outcome:**
  - **Voice Input**, the dictation feature, is small and can be turned on on any node.
  - Each node's Voice Input uses a **transcription server** chosen by its owner:
    - this computer's own speech model, where one can run;
    - or another of the owner's paired nodes that serves transcription, for example the Mac;
    - later, other providers.
  - Phones and desktops dictate exactly as they do today.
- **Observable definition of success:**
  - The owner turns on Voice Input on the Docker ARM64 node and chooses the Mac as its transcription server.
  - A phone connected to that node shows the microphone.
  - A dictation there comes back as editable text in the draft, transcribed by the Mac.
  - Nothing changes for the phone app or the desktop, and an existing Mac install keeps working without downloading again.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| Node owner | set up dictation for each node | turn on Voice Input anywhere; choose and see where recordings go; allow or stop serving others | configured from a desktop window (owner credential); phones cannot configure |
| Phone user | dictate on any node | the microphone appears when that node can dictate; same flow as 848 | phone app 1.5.18 unchanged |
| Desktop user | dictate in any window | same as today | 848 desktop behavior unchanged |
| Dictating node | turn a recording into text | send the recording only to its chosen transcription server | no persistence or logging of audio or text |
| Serving node | transcribe for paired nodes | only when its owner allows it, and only with its own speech model | no persistence or logging of audio or text; metadata-only activity |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps → Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | the owner sets up dictation on a node without a usable local speech model (a container, Linux ARM64, any server node) | open that node's Extensions settings from a desktop window → turn on Voice Input (small; no model download) → choose a paired node that serves transcription → the settings show "Recordings go to <node name>" and Ready | no paired node serves transcription: the choice list explains how to allow one (UC-004); the chosen node is not reachable: the status shows why | New | not offered on non-desktop nodes (`extension-manager.ts:107`, 853 diagnosis) | No current supported behavior; proposed as described | Supported Normal Scenario: the founder's direction 2026-12-15 |
| UC-002 | User | a phone user taps the microphone on a node whose Voice Input uses another node | the phone records (848) → sends to its node's N-2 → the node forwards to the serving node → the text returns as an editable draft | serving node unreachable, refused, busy or failed: the 848 error toast, the draft unchanged, availability re-read | Changed | the phone dictates only on a node with a local model | as described | Supported Normal Scenario: the founder's direction |
| UC-003 | User | the owner sets up local transcription on a computer whose platform has a speech runtime | install the local transcription server (about 2 GB) → turn on Voice Input → its server is "This computer" → Ready | the platform has no runtime build: not offered, with the reason; download or preparation failure: Failed with the reason (as today) | Changed | Voice Input does both in one install | the two are separate; on a desktop node the same two-step result is reachable from one place (DEC-005) | Supported Normal Scenario |
| UC-004 | User | the owner lets a computer transcribe for paired nodes, or stops it | on the serving computer, turn on "Transcribe for my paired nodes" → its paired nodes can choose it; turning it off → their dictation becomes unavailable | there is no local transcription server: the switch is unavailable, with the reason | New | No current supported behavior | as described; default per DEC-002 | Supported Normal Scenario: needed for UC-001 |
| UC-005 | System | the chosen serving node becomes unusable: asleep, off, unreachable, its server removed or off, serving turned off, or unpaired | the dictating node's availability turns false → phones and desktops hide the microphone at their next availability read (848 rule); its Voice Input settings show the reason; the choice is kept and works again when the serving node returns | a dictation already in flight fails with the 848 error; nothing is inserted | Changed | N/A (local only) | as described | Supported Normal Scenario |
| UC-006 | Operational | an existing desktop node with Voice Input 1.0.0 updates AutoByteus | after the update, dictation works with no action, no new download, the same language and the same on/off state; its server is "This computer" | the update cannot carry the install over: the old install keeps working until the owner acts, and nothing is deleted | Changed | 1.0.0 holds runtime, model and language | as described | Supported Normal Scenario: the founder's own Mac |
| UC-007 | User | a desktop window of any node | records with this computer's microphone → the embedded node | as today | Passing through | `computerDictationHome.ts` | Same as current, whatever the embedded node's transcription server is | Supported Normal Scenario (848) |
| UC-008 | User | a phone on a node whose Voice Input uses this computer | as 848 | as 848 | Passing through | 848 delivered | Same as current | Supported Normal Scenario (848) |
| UC-009 | User | the owner changes a node's dictation settings | change the language, switch the transcription server, or turn Voice Input off → the change applies to the next dictation and availability | switching to a server that is not ready: saved, with status Not ready and the reason | Changed | language only | as described | Supported Normal Scenario |
| UC-010 | Contract | every transcription server, local or remote | the same request (one WAV recording + language) → the same result (`text`, `noSpeech`, `detectedLanguage`) or a refusal with a reason | as listed in REQ-007 | New | the local action only | one contract that later providers also implement | Governing contract: the founder's direction |
| UC-011 | Contract | a node on an earlier AutoByteus (for example 1.5.18-beta.3) reads the extension catalog after this ships | its existing Voice Input keeps working; it is not offered anything it cannot run | an entry that needs a newer AutoByteus shows "Needs a newer AutoByteus" (existing contract rule) | Passing through | the contract-version rule | Same as current | Governing contract (extension contract) |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| The phone keeps a second connection to another node only for dictation | Technically Possible but Unsupported | The founder chose node-side Voice Input; the phone stays a single-node client (848 design) | the discussion 2026-12-15 |
| Chained serving (Docker → Mac → a third node) | Technically Possible but Unsupported | A serving node transcribes only with its own speech model: no loops, and one clear destination | DEC-003 |
| A node that is not paired uses this computer's transcription | Unsupported | Pairing is the trust boundary for node-to-node capabilities | `node-route-permissions.ts`, 581 relay precedent |
| A cloud speech provider (Google, OpenAI) now | Out of scope (non-goal) | The founder: designed for, added later | Task direction |
| A phone configures Voice Input | Unsupported | Extension settings are owner-only (NA-7); phones dictate only | `node-route-permissions.ts` |
| Pointing Voice Input at a non-AutoByteus server by URL | Unclear: DEC-001 | Needs a credential scheme outside node pairing | DEC-001 |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-006, UC-009 and UC-010, plus the privacy-policy update (REQ-016).

### Out Of Scope

- Any change to the phone app, its bridge (B-1) or its UI.
- Desktop recording, the microphone choice and the Test.
- The conversation composer.
- Cloud speech providers and their keys.
- New pairing or peer-discovery features: pairing is used as it is.
- Changes to the speech runtime or model itself (version, languages).
- Releases (no release is authorized by this Task).

### Non-Goals

- Load balancing or failover between several serving nodes.
- Transcribing for nodes of other owners beyond what pairing already trusts.
- Streaming (live) transcription.
- Making the phone explain why there is no microphone. That is still an open idea from the 853 discussion and would need a phone change; it is not part of this ticket.

### Preserved Behavior Boundary

- UC-007, UC-008 and UC-011.
- 848 N-1/N-2 request and response shapes and error codes.
- The 848 rule that the microphone shows only when the node answers `available`.
- The phone app 1.5.18 and the desktop dictation flow.
- Extension lifecycle semantics (Install, Update, Remove, On/Off, Failed containment).

### Prerequisites

None found. ASM-001 (pairing a container node with the Mac) is verified in architecture; if it fails, it becomes a prerequisite.

### Review Authority

As the template states: every blocking finding cites a UC, REQ or AC here; anything new is a Requirement Gap for the founder.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Voice Input, the dictation feature, is offered on every node and every platform, including containers and Linux ARM64. Turning it on downloads no speech model. | UC-001 | Must | the root cause of 853 | the offering rule is ours (`isOfferedHere`); the dictation part has no native code | the founder's direction |
| REQ-002 | Each node's Voice Input uses exactly one transcription server chosen by the node owner: **This computer** (its local transcription server), or **a paired node** that transcribes for its paired nodes. The choice and its settings belong to that node's Voice Input. | UC-001, UC-003, UC-009 | Must | the founder: "configure the transcription server where it comes from" | N/A | the founder's direction; DEC-001 |
| REQ-003 | The local transcription server is today's speech runtime and model, installable and removable on its own wherever the runtime has a build (darwin-arm64, darwin-x64, linux-x64, win32-x64), with today's download, preparation, readiness and Failed behavior. | UC-003 | Must | the founder: "build our own transcription server" | the 1.0.0 runtime already works on these platforms on desktop nodes; on other nodes see ASM-002 | the founder's direction; DEC-004 |
| REQ-004 | A node with a local transcription server transcribes for its paired nodes only when its owner turns on "Transcribe for my paired nodes" (default per DEC-002). It does so only with its own local server, never by forwarding further, and only for nodes that are currently paired. | UC-004, UC-005 | Must | trust and cost belong to the serving owner | the peer trust exists (NA-9) | DEC-002, DEC-003 |
| REQ-005 | A node's dictation availability (848 N-1) is true exactly when its Voice Input is on and its chosen server can transcribe for it now. For this computer: installed, on and ready. For a paired node: reachable, serving it, and its local server ready. | UC-001, UC-002, UC-005, UC-008 | Must | keeps the 848 microphone rule truthful | N/A | 848 REQ-002 |
| REQ-006 | Dictation through a paired node returns the same result shape as local dictation, for phone and desktop recordings up to the 848 limits (10 minutes; a body ≤ 100 MiB). | UC-002, UC-010 | Must | the clients do not change | peer body limits today are 32 MiB (RSK-001): the design must cover it | 848 DEC-007 |
| REQ-007 | When the chosen server cannot transcribe (unreachable, serving off, unpaired, busy, not ready, too long, failed), the dictating node answers with a code the 848 clients already handle (`NODE_UNREACHABLE`, `EXTENSION_OFF`, `EXTENSION_BUSY`, `RECORDING_TOO_LONG`) or a generic failure. The message says what failed; nothing is inserted into the draft; the node's availability reflects it. | UC-002, UC-005 | Must | the phone app is unchanged | N/A | 848 error mapping |
| REQ-008 | The language is the dictating node's Voice Input setting (`auto`, `en`, `zh`) and travels with each recording; the serving node uses it. | UC-002, UC-009, UC-010 | Must | the person dictating chose it on their node | the runtime accepts a language per request | DEC-006 |
| REQ-009 | On every node a recording passes through: it is kept only in memory or in a temporary file deleted when its transcription ends (success or failure), and neither the audio nor the text is written to any log. It travels only to the chosen server, over the signed connection between paired nodes. The serving node keeps a metadata-only activity line per request: time, paired node, duration, outcome. | UC-002, UC-004 | Must | privacy promise (852) | today's local behavior already does this | 852 text; DEC-007 |
| REQ-010 | Only the node owner changes Voice Input and serving settings (owner credential); phones only dictate. A paired node is referenced by its node identity, never by a copied address or credential. Secrets a later provider needs are kept in the node's secret store, never in plain settings files. | UC-001, UC-004, UC-009 | Must | security | existing owner gate and secret store | the founder: "you know the best where to save" |
| REQ-011 | Voice Input's settings show where this node's recordings go (This computer / the paired node's name), the language, and the current status with the reason when it is not ready. The serving computer shows whether it transcribes for paired nodes. | UC-001, UC-004, UC-005, UC-009 | Must | transparency about the recording destination | N/A | privacy |
| REQ-012 | An existing Voice Input 1.0.0 install carries over at the AutoByteus update: the runtime and model are not downloaded again; language and on/off are kept; its server is This computer; dictation works without action. If the carry-over cannot complete, the old install keeps working and nothing is deleted. | UC-006 | Must | the founder's own Mac | N/A | data continuity |
| REQ-013 | 848 is preserved: N-1/N-2 request and response shapes, the phone app 1.5.18, the bridge and the desktop flow are unchanged, and no new phone app release is needed. | UC-007, UC-008 | Must | the Task | N/A | the Task |
| REQ-014 | The transcription contract (UC-010) and Voice Input's configuration can take a later kind of server, for example a cloud provider with an API key. Adding one changes no client, no existing configuration and no other server kind. No provider is added now. | UC-010 | Should | the founder: "support different providers" | N/A | the founder's direction |
| REQ-015 | Nodes on an earlier AutoByteus keep working with the published catalog: existing installs keep dictating, and nothing new is offered that they cannot run. | UC-011 | Must | users update nodes at different times | the contract-version rule exists | extension contract |
| REQ-016 | The release that delivers dictation through a paired node also updates the phone privacy policy (852 text) to say: the recording goes to the connected node, which may pass it to one other node of its owner's choosing to transcribe; still never to the app developer or to an online speech service. | UC-002 | Must | 852 says "nowhere else" | N/A | 851/852 |
| REQ-017 | When the chosen paired node is unpaired, or the local server is removed, Voice Input keeps the choice and shows it as unavailable with the reason. It is never switched silently to another server. | UC-005, UC-009 | Must | no surprise recording destination | N/A | privacy |

## Acceptance Criteria

| AC ID | REQ IDs | UC IDs | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | a test node in a Linux ARM64 container | its Extensions list offers Voice Input; Install downloads no speech model (package size measured) | N/A | API/E2E on a test container node (never the founder's) |
| AC-002 | REQ-002, REQ-011 | UC-001 | AC-001 node paired with a test node that serves | Voice Input's server choice lists the serving node by name; after choosing, the settings show "Recordings go to <name>" and Ready | no serving paired node: the list is empty with the explanation | API/E2E plus a UI check of the settings |
| AC-003 | REQ-005, REQ-006, REQ-013 | UC-002 | AC-002 | `GET /rest/voice-input` → `{available:true}`; a synthesized 16 kHz WAV posted to `/rest/voice-input/transcribe` with a phone credential returns `{output:{text,noSpeech,detectedLanguage}}` with the expected words | N/A | API/E2E with synthesized speech; one Android emulator run through the real phone app |
| AC-004 | REQ-006 | UC-002, UC-007 | the longest recordings: a 10-minute phone WAV (16 kHz) and a 10-minute desktop WAV (48 kHz) through a paired node | both transcribe | N/A | API/E2E with synthesized audio |
| AC-005 | REQ-005, REQ-007, REQ-017 | UC-005 | the serving node stopped / serving off / unpaired / local server off | availability turns false (immediately on the next read); a transcribe answers a code from REQ-007; the settings show the reason; the choice is kept; restoring the serving node restores availability | a dictation in flight fails with the toast and inserts nothing | API/E2E per cause |
| AC-006 | REQ-004 | UC-004 | serving switch off (or a node not paired) | a paired node's transcription request is refused; the requesting node shows "<name> does not transcribe for this node" | N/A | API/E2E |
| AC-007 | REQ-004 | UC-004 | a serving node whose own Voice Input uses another node | it does not offer itself as a serving node (no chaining) | N/A | API/E2E |
| AC-008 | REQ-008 | UC-002, UC-009 | dictating node language `zh`, serving node language `en` | the request carries `zh` and the result is Chinese text | N/A | API/E2E with synthesized Chinese audio |
| AC-009 | REQ-009 | UC-002 | after a successful and a failed remote dictation | no audio or temporary file remains on either node; neither node's logs contain the text or audio; the serving node has one metadata line per request | N/A | API/E2E file and log inspection |
| AC-010 | REQ-010 | UC-001, UC-004 | phone credential | changing Voice Input or serving settings is refused; dictation works | N/A | API/E2E |
| AC-011 | REQ-003 | UC-003 | a test desktop node on a supported platform | install the local server → Ready → Voice Input "This computer" → local dictation works as in 848 | an unsupported platform shows "not available on <platform>" | API/E2E (one platform) |
| AC-012 | REQ-012 | UC-006 | a test data folder holding a real Voice Input 1.0.0 install (runtime, model, language `zh`, on) | after the update: no download (network log), language `zh`, on, "This computer", dictation works | carry-over failure keeps the old install working | API/E2E with a copied test install, never the founder's |
| AC-013 | REQ-013 | UC-007, UC-008 | the 848 test suites | pass unchanged; the phone app is unchanged | N/A | the existing 848 tests plus one emulator run |
| AC-014 | REQ-015 | UC-011 | a 1.5.18-beta.3 test node and the new catalog (test-signed) | its installed Voice Input keeps dictating; it is offered nothing it cannot run | N/A | API/E2E against a test catalog |
| AC-015 | REQ-014 | UC-010 | design review | the data model has a place for another server kind with a secret reference, with no change to clients or other kinds | N/A | architecture review |
| AC-016 | REQ-016 | UC-002 | the release containing remote transcription | the privacy policy states the new destination rule | N/A | delivery check of the published policy |

## UI, Interaction, And Experience Requirements

- **Applicable:** Yes, limited to the owner's Extensions settings (desktop window). There is no phone or composer UI change.
- **Required states:**
  - Voice Input: Off; On with Ready, Not ready (with the reason), or Getting ready.
  - Server choice: This computer (when available) or the paired nodes that serve.
  - The serving switch on the local transcription server.
- **Product decisions that need the user:** DEC-001, DEC-002. Layout follows the existing extension cards and pages (decided: DEC-005).

## Quality And Non-Functional Requirements

| QR ID | REQ / AC | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-006 | Performance | Remote dictation adds no more than the transfer time plus 1 s of overhead to the serving node's own transcription time; measured and reported for 10 s, 60 s and 10 min recordings | test nodes on one LAN or tailnet | measured in API/E2E |
| QR-002 | REQ-009 | Privacy | zero audio or text in any log on any node | all paths, including failures | AC-009 |
| QR-003 | REQ-005 | Reliability | an availability answer comes within 5 s even when the serving node does not answer (a bounded check) | serving node unreachable | API/E2E |
| QR-004 | REQ-012 | Compatibility | no re-download of the ~2 GB runtime or model on update | existing install | AC-012 |

## Data Continuity And Acceptable Loss

- **Persisted data affected:** Yes.
- **Must be preserved:** an installed Voice Input 1.0.0's runtime, model, language and on/off.
- **Acceptable loss:** none of these.
- **Retention:** recordings are never kept beyond one transcription on any node (REQ-009).
- **Unknowns:** the transition mechanism (architecture).

## External Contracts And Dependencies

| Contract | Constraint | Authority | Risk |
| --- | --- | --- | --- |
| 848 N-1/N-2 and B-1 | unchanged | autobyteus-848 | none |
| the extension contract and the signed catalog | older nodes keep working | `docs/modules/extensions.md` | the catalog change needs care (REQ-015) |
| node pairing (661) and signed peer requests (NA-9) | the trust boundary for serving | `node-route-permissions.ts` | ASM-001 |
| the iOS privacy policy (852) and App Store submission (851) | must stay true for what is shipped | the 852 branch | REQ-016 |

## Supplemental Artifacts

| Artifact | Purpose | IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| `/Users/normy/autobyteus_org/autobyteus-delivery-records/phone-mic-docker-853-20261215/investigation.md` | the 853 diagnosis | UC-001 | final | evidence only |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | a container node and the Mac's embedded node can pair and reach each other | the main scenario | experiment in architecture investigation, with test nodes | open |
| ASM-002 | the speech runtime runs on non-desktop nodes of supported platforms (for example linux-x64 containers) | REQ-003 offers it there | experiment in architecture; if it fails, the local server stays desktop-only and REQ-003 is narrowed with the founder | open |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How does the owner choose "another node" as the transcription server? | security and setup | (a) pick from paired nodes: existing signed trust, no secret copied, identity survives address changes; (b) type a URL: the founder's first idea, but a URL alone carries no credential, so a separate key would have to be created and copied, a second trust system | (a) reuses the trust nodes already have and keeps recordings inside the owner's paired nodes. A URL option can come later with providers (REQ-014), when a server kind brings its own key. **Recommend (a).** It differs from the founder's URL wording, so his choice is needed. | Founder | Needs user |
| DEC-002 | Is serving paired nodes off or on by default? | security and the serving computer's resources | (a) off until the owner turns it on, per serving computer; (b) on for every paired node (like the 581 provider relay) | Recordings are personal data and transcription uses the serving computer's CPU. One switch on the Mac is a small step and makes the destination a deliberate choice. **Recommend (a): off by default.** | Founder | Needs user |
| DEC-003 | Can a serving node forward to another node? | loops; the destination clarity | no chaining vs chaining | One destination per recording is easy to explain (REQ-016) and has no loops. **Decided: no chaining.** | Solution Designer | Decided |
| DEC-004 | Where is the local transcription server offered? | REQ-003 | desktop only vs every node with a runtime build | A linux-x64 server node could serve its phones itself. Offer it wherever the runtime has a build, subject to ASM-002. **Decided.** | Solution Designer | Decided |
| DEC-005 | How does a desktop owner get the old one-step "install Voice Input" result? | usability on the main platform | two separate installs vs a guided path | Keep the two parts separate (the direction) and let Voice Input on a node with no server offer "Install the speech model on this computer" when the platform supports it. **Decided**; the layout follows the existing cards. | Solution Designer | Decided |
| DEC-006 | Whose language applies? | correct transcripts | the dictating node's or the serving node's | The person dictating set it on their node. **Decided: the dictating node's.** | Solution Designer | Decided |
| DEC-007 | What does the serving node record about requests? | privacy vs transparency | nothing vs metadata only | Metadata (time, peer, duration, outcome) lets the owner see use without content, like the 581 relay activity. **Decided: metadata only.** | Solution Designer | Decided |
| DEC-008 | Should the microphone show with an error when the serving node is down? | 848 consistency | hide (848 rule) vs show and fail | The Task preserves 848; the phone app does not change. **Decided: hide (REQ-005)**, with the reason in the owner's settings. | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001 | AC-001 |
| REQ-002 | UC-001, 003, 009 | AC-002 |
| REQ-003 | UC-003 | AC-011 |
| REQ-004 | UC-004, 005 | AC-006, AC-007 |
| REQ-005 | UC-001, 002, 005, 008 | AC-003, AC-005 |
| REQ-006 | UC-002, 010 | AC-003, AC-004 |
| REQ-007 | UC-002, 005 | AC-005 |
| REQ-008 | UC-002, 009, 010 | AC-008 |
| REQ-009 | UC-002, 004 | AC-009 |
| REQ-010 | UC-001, 004, 009 | AC-010 |
| REQ-011 | UC-001, 004, 005, 009 | AC-002, AC-005 |
| REQ-012 | UC-006 | AC-012 |
| REQ-013 | UC-007, 008 | AC-013 |
| REQ-014 | UC-010 | AC-015 |
| REQ-015 | UC-011 | AC-014 |
| REQ-016 | UC-002 | AC-016 |
| REQ-017 | UC-005, 009 | AC-005 |

## Architecture Phase Input

- **Paths to map:** UC-001 to UC-011.
- **Constraints:**
  - 848 contracts unchanged;
  - no phone change;
  - owner-only configuration;
  - pairing as the trust boundary;
  - the privacy rules (REQ-009);
  - older-node compatibility.
- **Deferred to design:**
  - whether Voice Input remains an extension package or becomes part of the node, and how forwarding is placed (an extension package cannot call peers today);
  - a `transcription` role;
  - the data model (configuration, the serving switch, the transcription request and result, availability);
  - the body-size strategy;
  - the migration of 1.0.0;
  - the catalog and contract versions.
- **Facts to verify:** ASM-001, ASM-002, RSK-001 and RSK-002 (investigation notes).

## Readiness Check

### Content Ready For Approval

- Use cases listed with status, current and desired behavior: Yes
- Scope and non-goals clear: Yes
- Requirements and ACs testable and traceable: Yes
- Scenario basis with evidence; rejected scenarios recorded: Yes
- Product design evidence: N/A
- UI/UX approval basis: N/A
- Decisions visible with reasoning and recommendation: Yes
- Content ready for approval: Yes
- Remaining content blocker: DEC-001 and DEC-002 need the founder.

### Approved Basis Ready For Design

- Approval recorded: No
- Exact basis recorded: No
- Ready for design: No
- Remaining blocker: the founder's answers to DEC-001 and DEC-002.
