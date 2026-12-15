# Investigation Notes: autobyteus-853 (Voice Input on every node, with a choice of transcription server)

## Investigation Meta

- Package identifier: `voice-input-transcription-853`
- Request / ticket: autobyteus-853, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, widened in place (855 merged into it) on 2026-12-15.
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/voice-input-transcription-853`
- Repository mode: Git. A second repository, `AutoByteus/autobyteus-extensions` (local checkout `/Users/normy/autobyteus_org/autobyteus-extensions`, `main` at `0b81a63`), holds the extension packages and the signed catalog. It was read only.
- Task worktree / branch: the path above, branch `codex/voice-input-transcription-853`.
- Resolved base: `origin/personal` at `cf9c0e4b0f` (2026-12-15). The released `v1.5.18-beta.3` (tag `e39e4e934c`, peeled `7570ade7f8`) was used for the beta.3 facts.
- Finalization target: `origin/personal`. This Task covers requirements and design only; no finalization is authorized.
- Bootstrap result: OK.
- Bootstrap blocker: none.
- Current solution revision ID: SR-001.
- Authorities read (requirements reading gate, 2026-12-15): the skill's `SKILL.md`, `references/requirements-engineering.md`, `references/ticket-scope.md`, `templates/requirements-doc-template.md`, `templates/investigation-notes-template.md`, `templates/solution-revision-record-template.md`.
- Investigation status: requirements investigation complete for SR-001. Architecture investigation follows approval.

## Initial Request And Clarifications

- Original request (the founder, 2026-12-15): asked why the phone shows no microphone on the Docker node at 8001, while it shows one on the same phone connected to the Mac, and in Mac desktop windows for either node.
- Clarifications received (the founder, in the discussion, 2026-12-15, quoted):
  - "if we make the audio input extension as one server … the voice input extension supports like a URL … in the future we could also support a Google … on the Docker node, if I install this extension, I can configure this extension to use … the Mac … transcription server … even though my phone is connected to the 8001 node, that node still has audio input but it's just using the audio input server, which is installed on the Mac node."
  - "the voice input extension itself is able to call a transcription server … when we install this voice input extension, we can also configure the transcription server where it comes from … this enables us to configure different transcription servers."
  - "Build our own transcription server. By default, the voice input extension is able to use different transcription servers … for different transcription servers you might need different configurations … those configurations are saved in the extension itself."
  - "you know the best where to save those and the config."
  - "if this is the architecture we want to go to, then, yeah, let's do it, write it in the requirement … after you finish the design, make sure that you have a good data model."
  - "change the ticket scope and then you still work on the same ticket."
- The Task's direction (PM, recording the founder):
  - a lightweight Voice Input on every node and platform;
  - a configurable choice of transcription server and its settings;
  - a common WAV + language → text contract;
  - the AutoByteus Transcription Server (today's runtime and model), another node's server (Docker using the Mac), and extensibility to later cloud providers;
  - no cloud integration now;
  - 848 phone and desktop behavior and contract preserved;
  - the data model, configuration ownership, compatibility with existing installations, trust and authorization, recording destination, retention, privacy implications for 851/852, and validation criteria;
  - present the reviewed requirements and design to the founder before implementation.
- User-supplied facts: the Docker node on 8001 runs on the same Mac; the phone was connected to it over Tailscale (the screenshots were not used as evidence of node state).

## Product And Domain Understanding

- **Product area:** dictation (autobyteus-848) and extensions (autobyteus-516, 661, 736, 770, 808).
- **Affected actors:**
  - the node owner, who configures nodes from a desktop window;
  - the phone user (the same person), who dictates;
  - a dictating node (the node a phone or desktop window sends the recording to);
  - a serving node (a node whose own speech model transcribes for others);
  - a paired peer node.
- **Terms:**
  - **Voice Input:** the node's dictation feature, today an extension.
  - **Transcription server:** where a recording becomes text.
  - **Paired node (peer):** another AutoByteus node paired with this one (autobyteus-661), listed on the Nodes page, which calls this node with node-key-signed requests.

## Source Log

| Date | Type | Exact Source / Command | Why | Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-15 | Runtime | `docker ps`, `docker inspect autobyteus-server-0`, process list inside the container (read-only) | the 853 diagnosis | 8001 → container `autobyteus-server-0`, image tag `autobyteus/autobyteus-server:beta`, started 2026-12-13. The running server is `/home/autobyteus/server-packages/packages/1.5.18-beta.3/dist/app.js`, installed by the starter's update. | none |
| 2026-12-15 | Runtime | `ls /home/autobyteus/data/extensions` in the container | Voice Input state on 8001 | empty: no extension is installed | none |
| 2026-12-15 | Runtime | `node -p process.platform+"-"+process.arch` in the container | platform | `linux-arm64` | none |
| 2026-12-15 | Contract | public catalog `extensions-catalog.json`; `autobyteus-extensions/voice-input/extension.json` | Voice Input offering | voice-input 1.0.0: `offeredOn: "desktop-node"`; platforms `darwin-arm64, darwin-x64, linux-x64, win32-x64`; contract version 1; "downloads about 2 GB on install" | none |
| 2026-12-15 | Code | `autobyteus-server-ts/src/extensions/services/extension-manager.ts:107` (`isOfferedHere`) | why Docker does not list it | `entry.offeredOn === "every-node" \|\| this.deps.isDesktopNode`: a non-desktop node does not offer Voice Input, whatever its CPU | requirement: Voice Input on every node |
| 2026-12-15 | Code | `autobyteus-web/stores/voiceInputStore.ts` (`chooseHomes`, `refreshAvailability`, `isVoiceButtonShownFor`), `stores/voiceInput/computerDictationHome.ts`, `stores/voiceInput/phoneDictationHome.ts` | the client side of 848 | The desktop always dictates on the embedded node; the phone on the node its page is open on. The button shows only when that node's `GET /rest/voice-input` answers `available: true`. | preserved |
| 2026-12-15 | Code | `autobyteus-server-ts/src/api/rest/extensions.ts:60-99`; `src/extensions/domain/voice-input-availability.ts` | the 848 node contract | N-1 `GET /rest/voice-input` → `{available}` = Voice Input installed, on and ready. N-2 `POST /rest/voice-input/transcribe` (audio/wav ≤ 100 MB) → `{output:{text,noSpeech,detectedLanguage}}` or `{code,message}`. Owner and phone (route-table default). | contract preserved |
| 2026-12-15 | Code | `autobyteus-web/services/extensions/extensionActionClient.ts`; `voiceInputStore.ts:55-61, 244-256` | the client's error handling | The phone maps `EXTENSION_OFF`, `EXTENSION_NOT_INSTALLED`, `EXTENSION_BUSY`, `RECORDING_TOO_LONG`, `NODE_UNREACHABLE` to messages; any other code → "voiceTranscriptionFailed". OFF and NOT_INSTALLED re-read availability. | new failure kinds must map onto these or the generic message, because the phone app does not change |
| 2026-12-15 | Code | `autobyteus-extensions/voice-input/server/index.mjs` (305 lines) | today's single package | install downloads voice runtime 0.3.2 plus the speech model into `ctx.dir` (`runtime/`, `models/<id>/`, `installation.json`, `settings.json {language}`); `start` loads a long-lived worker; `stop` after 30 min idle; actions `transcribe` (WAV → temp file → worker → deleted in `finally`), `getSettings`, `setLanguage` (`auto`/`en`/`zh`) | the split must keep the installed runtime, model and language |
| 2026-12-15 | Code | `autobyteus-server-ts/src/extensions/server-parts/server-part-host.ts` | what an extension can do | the server part's context is `dir`, `platform`, `log`, plus optional `privateNetwork` and `hostNetwork`; no access to peers, secrets or other extensions | calling another node cannot live in an extension package without a contract change; architecture question |
| 2026-12-15 | Code | `src/extensions/domain/extension-description.ts` | contract growth | contract versions 1–4; roles (`provides`) `private-network` and `computer-engine`; `manager.enabledProvider(role)` resolves a role's provider | a "transcription" role is one candidate; architecture question |
| 2026-12-15 | Code | `src/api/security/node-route-permissions.ts` | trust | client kinds `owner`, `phone`, `peer`, `memory_sync_source`; `/rest/remote/*` → PEER (node-key signature, NA-9); the dictation routes are OWNER_AND_PHONE; `/rest/extensions*` OWNER | a peer cannot call `/rest/voice-input/transcribe` today |
| 2026-12-15 | Code | `src/api/rest/remote.ts`; `src/credential-proxy/provider-relay-peer/*` (autobyteus-581) | precedent for a node using a paired node's capability | `/rest/remote/provider-relays/:relayId/:kind/*`: any paired peer may relay a provider call through this node's key; one activity line per call; body ≤ `RELAYED_BODY_MAX_BYTES` (32 MiB) | precedent for peer-served capability; the body limit matters for long recordings |
| 2026-12-15 | Code | `src/remote-collaboration/settings/peer-directory.ts` | peers | a peer: `nodeId`, `name`, `address`; lookup by name or node id; `loopbackInContainer` hint for container nodes | a peer reference is a node id, not a URL |
| 2026-12-15 | Code | `src/agent-collaboration/execution/remote/transferred-files.ts`, `src/api/rest/extensions.ts:10` | size limits | peer file pieces ≤ 8 MiB; extension and dictation bodies ≤ 100 MiB | a 10-minute desktop recording at 48 kHz is ~57.6 MB, above the 32 MiB relay limit |
| 2026-12-15 | Doc | `autobyteus-server-ts/docs/modules/extensions.md` §On the node, §Voice Input | stored state | `<data>/extensions/state.json {id:{enabled}}`; `<id>/package/`, `<id>/data/` (`ctx.dir`), `<id>/extension.log`; neither audio nor text is logged | data continuity |
| 2026-12-15 | Doc | branch `codex/ios-privacy-dictation-852`: `docs/privacy/ios-mobile-privacy-policy.md` §Microphone and dictation (autobyteus-852, not merged) | privacy promise | "the recording is sent to the node you are connected to, and nowhere else. On an AutoByteus node with Voice Input, a speech model on that computer turns it into text. The recording is not sent to the app developer or to an online speech service … temporary file … then deletes it. AutoByteus does not write the recording or its text to its logs." Also: "If you connect to a node run by another person … they decide how it is handled." | remote transcription makes "nowhere else" and "on that computer" untrue: the policy must change with it |
| 2026-12-15 | Memory | PM journal: autobyteus-851 = "Submit AutoByteus iOS 1.5.18 (404) for App Store review"; 852 = iOS privacy policy for dictation (prerequisite of 851) | 851/852 implications | 851 ships the 1.5.18 phone app under 852's text | this ticket ships no phone change, so 851/852 stay true until a node release delivers remote transcription |
| 2026-12-15 | Code | `autobyteus-ts/src/multimedia/audio/*` | existing provider support | Gemini and OpenAI audio clients exist for speech generation (TTS) only; no speech-to-text provider | the cloud providers later are new work; out of scope |

## Existing Use Cases And Supported Product Paths

| UC ID | Kind | Trigger | Current Path | Outcome | Evidence | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | phone on a node without a local speech model (Docker, any non-desktop node) | the node does not offer Voice Input; N-1 answers `false` | no microphone | 853 diagnosis | High |
| UC-007 | User | desktop window of any node | records with the Mac's microphone → the embedded node's N-2 | dictation works when the Mac has Voice Input | `computerDictationHome.ts` | High |
| UC-008 | User | phone on the Mac node | phone records → the Mac's N-2 → local model | dictation works | 848 delivery | High |
| UC-006 | Operational | an existing Mac with Voice Input 1.0.0 | runtime, model and language in `extensions/voice-input/data/` | dictation works | extension source | High |

## Relevant Codebase And Technical Facts

See the Source Log. Key implications:
- **Offering:** Voice Input is desktop-only by its manifest (`offeredOn: desktop-node`) and limited to four platforms by its 2 GB runtime. Separating the dictation feature from the speech model removes both limits for the dictation part.
- **Remote calls:** an extension's server part cannot call another node; peer calls exist only in the node (the peer gateway and the provider relay). Whether forwarding lives in the node or through a new contract capability is an architecture question.
- **Peer surface:** the peer surface today does not include transcription. Serving transcription to peers is a new peer capability with its own permission.
- **Size limits:** peer request bodies are limited (32 MiB relay, 8 MiB file pieces); dictation accepts up to 100 MiB. Long desktop recordings need a transfer design.

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- WAV recordings: the phone sends 16 kHz mono PCM16 (B-1), at most 10 min (≈ 19.2 MB); the desktop sends mono PCM16 at the audio context's rate (≈ 57.6 MB for 10 min at 48 kHz). The transcription result is `{text, noSpeech, detectedLanguage}`.
- Settings: `voice-input/data/settings.json {language}`, `extensions/state.json`, `installation.json`.

### Structural Surfaces

- the dictation routes N-1/N-2;
- the extension manager, catalog and contract;
- the route permissions;
- the peer gateway and provider relay;
- the peer directory;
- the secret store (`secret-management`, consumer ids including `providerRelay`);
- the web voice store (unchanged by this ticket);
- the signed catalog in `autobyteus-extensions`.

### Potential Structural Impacts To Investigate

- **API:**
  - N-1/N-2 are unchanged for clients;
  - a new peer-facing transcription call;
  - the owner-facing configuration of Voice Input and serving.
- **Persistence:**
  - Voice Input's configuration (server choice, language);
  - the serving switch;
  - the existing 1.0.0 install (runtime, model, language) must carry over.
- **Security and privacy:**
  - peers gain a new capability;
  - audio crosses nodes;
  - the privacy policy changes.
- **Lifecycle:**
  - availability depends on the serving node;
  - a serving node that is removed, off, unreachable or unpaired.
- **Deployment:**
  - new or changed extension packages and catalog entries;
  - a contract version if the package contract grows;
  - compatibility with older AutoByteus versions reading the new catalog.

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established | Implication | Evidence |
| --- | --- | --- | --- | --- | --- |
| read-only container inspection | 8001 Voice Input | server 1.5.18-beta.3, no extensions, `linux-arm64` | Measured | the gap is real and not a stale client | `/Users/normy/autobyteus_org/autobyteus-delivery-records/phone-mic-docker-853-20261215/investigation.md` |
| unauthenticated `GET /rest/voice-input` on 8001 | availability | 401 (no credential used) | Measured | `available:false` derived from state and code, not observed | same |

- Temporary diagnostics: none.
- Reproduction for implementation: none needed (new behavior).

## Stakeholder And User Evidence

| Source | Need | Strength | Implication | Open Question |
| --- | --- | --- | --- | --- |
| the founder | dictate from the phone on any node, including Docker ARM64, without a model there | explicit | UC-001/UC-002 | none |
| the founder | configurable transcription server; configuration kept by Voice Input; providers later | explicit | REQ-003, REQ-010 | how the other node is chosen: DEC-001 |
| the founder | a good data model | explicit | design: data contract first | none |

## External Contracts, Standards, And Dependencies

| Contract | Authority | Constraint | Evidence | Risk |
| --- | --- | --- | --- | --- |
| 848 bridge B-1 and N-1/N-2 | autobyteus-848 | the phone app 1.5.18 must keep working unchanged | `tickets/done/phone-dictation-848` | none if N-1/N-2 are unchanged |
| the extension contract v1–4 and the signed catalog | `docs/modules/extensions.md`, `autobyteus-extensions` | older AutoByteus versions read the same catalog; an entry needing a newer contract shows "Needs a newer AutoByteus" | `extension-availability.ts` | the catalog change must not break beta.3 nodes |
| node pairing and peer signatures | autobyteus-661, NA-9 | peers are mutually paired nodes; requests are signed | `node-route-permissions.ts`, `remote.ts` | a Docker container pairing with the Mac is assumed supported (ASM-001) |
| the iOS privacy policy | autobyteus-852 | states the recording goes "nowhere else" than the connected node | 852 branch | must be updated in the same release as remote transcription |

## Persisted Data And State Facts

- **Subject:** an installed Voice Input 1.0.0 on desktop nodes: `<data>/extensions/voice-input/{package,data/{runtime,models,installation.json,settings.json}}` and `state.json` `enabled`.
- **Volume:** about 2 GB per install (runtime plus model).
- **Readers and writers:** the extension's server part and the extension manager.
- **Must be preserved:** the runtime and model (no re-download), the language choice, the on/off state, and working dictation after the update.
- **Acceptable loss:** none for these.
- **Privacy:**
  - recordings are temporary files deleted after each transcription;
  - neither audio nor text is logged (the 848 docs);
  - the same must hold on every node a recording passes through.

## Supplemental Artifact Inventory

| Artifact | Owner | Purpose | Scope | IDs | Status | Approval |
| --- | --- | --- | --- | --- | --- | --- |
| `/Users/normy/autobyteus_org/autobyteus-delivery-records/phone-mic-docker-853-20261215/investigation.md` | Solution Designer | the 853 diagnosis (with its correction) | the Docker 8001 evidence | UC-001 | final | evidence only |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why | Resolution | Status |
| --- | --- | --- | --- | --- | --- |
| ASM-001 | Assumption | a Docker node and the Mac's embedded node can be paired as peers and reach each other (container loopback hint, Tailscale) | the founder's main scenario depends on it | verify by experiment in architecture investigation | open |
| RSK-001 | Risk | long recordings exceed today's peer body limits | dictation of up to 10 minutes must work remotely | architecture: transfer design | open |
| RSK-002 | Risk | the serving computer's CPU is shared with its own dictation; concurrent requests queue | user-perceived latency | architecture: queueing and busy answers | open |
| UNK-001 | Unknown | the founder's current pairing between 8001 and the Mac | the setup steps he will follow | not needed for requirements; never read from his data | n/a |

## Architecture Investigation Findings

To be extended after requirements approval.

## Requirement Implications

- Voice Input must be offered on every node and platform.
- The 2 GB speech model becomes a separate local transcription server, offered where its runtime has builds.
- Forwarding to another node needs a peer capability and the serving owner's permission.
- The phone and desktop clients stay unchanged.
- The privacy policy text must change before remote transcription ships.

## Notes For Architecture Design

- Validate the data contract first: Voice Input's configuration, the serving permission, the transcription request and result, availability with a remote server, and the migration of an existing 1.0.0 install.
- Open technical questions:
  - forwarding in the node vs a new extension contract capability;
  - a `transcription` role;
  - the body-size strategy;
  - availability caching vs a live check;
  - the catalog and contract version for older nodes.
