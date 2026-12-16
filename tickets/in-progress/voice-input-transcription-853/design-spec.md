# Design Spec: Voice Input on every node, with a configurable transcription provider (autobyteus-853)

## Solution And Approval Basis

- **Current solution revision ID:** SR-005 (architecture review ARCH-REV-001: AR-001, AR-002, L-001; and the UI consistency findings F1 to F5; see `solution-revision-record.md`).
- **Approved requirements:** `requirements-doc.md` SR-004, approved by the Solution Designer within the founder's direction (2026-12-15/16), user informed. Reference: this conversation; `solution-revision-record.md`.
- **Behavior-defining supplements:**
  - `data-contract.md`, validated 29 of 29 (SR-003); SR-004 adds `status.state`/`status.reason`, the messages' wording and three `setProvider` rules, all Voice Input logic verified by its tests;
  - the Product Team's UI result, requested after this design (the founder, 2026-12-16). Delegated 2026-12-16 to `/product_team` (team run `product_team_fccde36aa92d445bab6abb1607651adb`, coordinator `product_ui_ux_designer_37b29197d5b74e11a8e5a099ce797db3`) on `claude_agent_sdk` model `sonnet` with `reasoning_effort: xhigh`. This node offers no `claude-sonnet-5-5` id; `sonnet` is the SDK's current Sonnet. The brief is `product-design-request.md`. Its result, found consistent at SR-004 and finalized 2026-12-16: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/voice-input-providers-853/ui-ux-spec.md` (Approved; visual references `…/visual-references/` VIS-001 to VIS-030; design repository branch `personal`, design commit `eaeb08f82f`, ticket closed at `02336c304b`). Normative for the page, the texts and the card rules (TR-014 included). Revision 2 (SR-005, found consistent 2026-12-16): finalized (Approved) at `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/voice-input-providers-853/ui-ux-spec.md` (the same path as revision 1, now holding revision 2), visual references `…/visual-references/` (39 images, VIS-001 to VIS-033), design commit `4a890602`, `personal` head `d4cbe723`. **Current (2026-12-16): revision 3** (the founder's provider dropdown), Approved, at the same path; visual references `…/visual-references/` (43 images); design commit `e5445b76`, approval commit `52545f69`, `personal` head `e96a787f`. Earlier revisions 1 and 2 are superseded.
- **User approval of the design:** Approved (2026-12-16). The Solution Designer finds the flow consistent and logical, and the architecture review passed (ARCH-REV-004, 10/10); the founder, 2026-12-16: "you understand the whole like flow, right? … if you think it's consistent and logical and then if you review past then it's a past for me as well. If you have feedback … you should ask … [the] designer to continue to update and until you feel like, okay, it's complete, it's reviewed." Implementation is authorized; releases still need the founder's word. The Task: "Present the reviewed design to the founder before implementation."
- **Design status:** SR-006. Revised for ARCH-REV-001 to ARCH-REV-003 (AR-004's fix not yet reviewed). The Product Team's UI revision 3 (the founder's direction: a "Transcription provider" dropdown, Built-in or Other server) is finalized and integrated. Architecture review passed (ARCH-REV-004, 10/10); approved by the founder's standing word; ready for implementation.
- **Canonical investigation notes:** `investigation-notes.md` (Source Log; Architecture Investigation Findings).
- **Authorities read (design reading gate, 2026-12-16):**
  - `references/design-principles.md` (full);
  - `templates/design-spec-template.md`;
  - `references/design-examples.md`: Example 3 (current-schema runtime with a required data migration) and Example 6 (a runtime with a thin facade and an internal worker loop);
  - `DESIGN.md` of this repository (rules 7, 8, 9 and 13 apply);
  - `autobyteus-voice-runtime` `DESIGN.md` at `v0.3.2` (the worker protocol is add-only; stdout carries protocol messages only; speech libraries are imported inside their backend; tests use stand-in libraries);
  - `autobyteus-extensions`: **Created:** `DESIGN.md` (worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/voice-input-transcription-853-extensions`, branch `codex/voice-input-transcription-853`, commit `88c44e8`, local only).
- **Project design-principle conflicts:** none. One forced constraint, not a choice: an extension's server part is one file (`extension-package.mjs:39-42`, contract §2), so Voice Input's owners are sections of one module (see Deliberate Deviations).

## Current-State Read

**Today's flow** (investigation notes, Source Log rows of 2026-12-15 and 2026-12-16):
- A phone or desktop window records and sends a WAV to a node's N-2 (`extensions.ts:96-97`). The node calls Voice Input's `transcribe` action (`extension-manager.ts:202-223`).
- Voice Input 1.0.0 (`voice-input/server/index.mjs`) bundles everything:
  - it downloads voice runtime 0.3.2 and its model into `ctx.dir` at Install (lines 198-234);
  - it runs one long-lived worker over stdin/stdout JSON lines (lines 134-181);
  - it writes each recording to `temp/` and the worker reads the file (lines 261-285).
- It is offered only on the desktop's own node (`offeredOn: "desktop-node"`, `extension-manager.ts:106-108`) and on four platforms. So the Docker ARM64 node can never dictate (the 853 diagnosis).

**Constraints the target respects:**
- 848's N-1/N-2 and the phone app 1.5.18 are unchanged.
- The extension contract is frozen: it grows by optional fields only, and this design needs none.
- The voice runtime's worker protocol is add-only.
- A server part is one module that opens no ports itself.
- Update stops the old part and runs the new `install` on the same `ctx.dir`, keeping the old package on failure (`extension-manager.ts:444-481`).
- Every error a part throws reaches clients as `ACTION_FAILED` with its message (`extension-manager.ts:218-223`).

**Problems found:** none in the healthy parts. Two places assumed Voice Input lives only on the desktop's own node, and the target changes both:
- the microphone panel under every Voice Input card (`ExtensionsManager.vue:60`);
- the Remove text saying "about 2 GB" (`localization/messages/en/extensions.ts:77`).

## Task Size And Architectural Risk (Mandatory)

- **Task size: Large.**
  - Three repositories change:
    - `autobyteus-voice-runtime`: a new HTTP server command, a backends module split from the worker, the bundle and its docs;
    - `autobyteus-extensions`: Voice Input 2.0.0, a near rewrite of its 305-line server part and its page, tests, README and catalog;
    - `autobyteus-workspace`: one web rule, texts, the extension docs and the privacy policy.
  - It adds a network server, a provider model, a migration and a new page.
- **Architectural risk: High.**
  - Material new contracts: C-1 to C-7, including an HTTP API reachable from other computers.
  - Security: a key, network exposure off by default, the URL rule.
  - Persistence: the 1.0.0 carry-over.
  - Deployment: release order across three repositories and the privacy policy.
  - Concurrency: the server's queue, the provider bring-up and stop within 5 s.
  - Open assumptions: ASM-001 and ASM-002.
- **Escalation trigger:**
  - If implementation finds that the node must change (a new contract field, a route, an error code), it returns a Design Impact. The design's premise is that the node changes only in the web rule and texts.
  - The same holds if the 0.4.0 requirements files must differ from 0.3.2's (C-7 step 1), or if ASM-001 or ASM-002 fails in API/E2E.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Contract validation | `contract-validation/` (`run-scenarios.mjs`, `serve_http.py`, `voice-input-provider-client.mjs`, `results.json`) | 29 of 29 against runtime 0.3.2 MLX and OpenAI | C-1 to C-7 | faster-whisper builds; a container client (ASM-001) |
| Code | `autobyteus-extensions/voice-input/server/index.mjs` | 1.0.0 layout, worker lifecycle, idle stop, "ready while starting" | C-1b, C-4, C-7, UC-015 | none |
| Code | `extension-manager.ts:202-223, 444-481, 524-532` | error wrapping; Update order | F-5; C-7 interruption safety | none |
| Code | `extension-package.mjs:39-42`; `extensions.md` §2, §4 | one server module; no ports in the part | module sections; the program listens | none |
| Code | `voice-input-worker.sh` (`bootstrap_venv`), `v0.3.2` | `.venv` reused while its stamp exists | C-7 keeps the environment | FU-002 for later releases |
| Code | `voice_input_worker.py` `v0.3.2` (313 lines: backends lines 78-180, `serve` lines 224-313) | backends take a file path; MLX decodes it with `ffmpeg`; warm-up goes through the same file path | backends gain a PCM entry; `serve-http` warms up through it | none |
| Code | `voiceInputStore.ts:55-68, 248-262`; `computerDictationHome.ts:43-83`; `ExtensionsManager.vue:60, 100-120` | which node a window dictates on; what clients show for failures | REQ-019's owner; F-5 | none |
| Doc | voice runtime `DESIGN.md` `v0.3.2` | add-only protocol; release lines; tests with stand-ins | `serve-http` beside `serve`; `release/0.4` | none |

## Intended Change

- Voice Input becomes a small extension offered on every node. It transcribes through one provider its owner chooses:
  - **this computer's AutoByteus Transcription Server**, which Voice Input prepares and starts, and which can be shared with other computers with a key;
  - or **a transcription endpoint** speaking the standard API.
- The voice runtime gains the server as a new command.
- AutoByteus changes only one web rule, its texts and its documents.

## Change Scope (Mandatory)

**In scope:**
- UC-001 to UC-006, UC-009, UC-010 and UC-012 to UC-015. UC-007, UC-008 and UC-011 are preserved (Passing through).
- REQ-017: the privacy policy.

**Areas:**
- `autobyteus-voice-runtime` (`release/0.4` from `release/0.3`, tag `v0.4.0` at release):
  - `runtime/` (worker, backends, server, service);
  - `scripts/build-runtime.sh`;
  - `tests/`;
  - `DESIGN.md`, `README.md`, `TESTING.md`.
- `autobyteus-extensions` (branch `codex/voice-input-transcription-853`):
  - `voice-input/` (server part, page, description);
  - `tests/voice-input.test.mjs`;
  - `README.md`; `catalog.json` at release.
- `autobyteus-workspace` (this branch):
  - `autobyteus-web`: the microphone panel's rule, the voice store getter and the Voice Input texts; and, from the Product Team's spec (SR-004):
    - Voice Input's card hides its status line while its settings are open (its page shows the status) or while it is off;
    - the Extensions list is read again every 4 s while the Extensions page is open (1 s while an install, update or start runs), so the card follows the page within one read (the UI spec's TR-014: pill, status line and microphone buttons);
    - another node's Extensions page shows `extensions.page.voiceOnThisNode` when that node offers Voice Input (`voiceElsewhere` stays for a node that does not);
    - the microphone panel says when this computer's Voice Input is on but not ready (`extensions.voice.notReadyToTest`);
    - the texts that said the speech model "is starting" (`extensions.voice.firstNote`, `voiceInput.status.slow`) and the two outcome descriptions that name "the worker";
  - `autobyteus-server-ts/docs/modules/extensions.md`, §Voice Input;
  - `docs/privacy/ios-mobile-privacy-policy.md`, once 852 has merged; otherwise in 852's branch, coordinated by delivery.

**Derived consumers of changed structures:**
- **`settings.json` (C-1).** Its only reader is Voice Input. 1.0.0's `{language}` is carried over by C-7.
- **`installation.json` (C-1b).** Same shape. Its readers are Voice Input's server sections and the `getSettings` view.
- **The catalog entry (C-6).** Readers:
  - `isOfferedHere` (unchanged: `every-node`);
  - the item's platform check (`linux-arm64` is now offered);
  - the web card (name and description, the Product Team's copy).
- **Voice Input's `status`.** Readers:
  - `isVoiceInputAvailable` (unchanged rule);
  - the web card's `ready` (`ExtensionsManager.vue:60`, which REQ-019 changes);
  - the Extensions list.
- **`getSettings` (C-5).** The only reader is Voice Input's own page.

**Deliberately left alone:**
- **The node's extension manager, routes, error codes and permissions.** Nothing new is needed (F-5, C-4, C-6).
- **The phone app, its bridge and the composer** (REQ-014).
- **The desktop's recording and the microphone choice itself.** Only where the panel shows changes.
- **The speech model and its quality.**
- **The 0.3 `serve` command.** It stays for an un-updated 1.0.0 (C-7).
- **Other extensions.**
- **The runtime's `main` branch** (the v1.0 redesign).
- **Named cloud integrations, presets and the node's secret store** (REQ-015, DEC-010).

**Follow-ups:** FU-001 and FU-002 (`follow-ups.md`).

## Terminology

No project glossary was found in the three repositories. The domain words this design uses, each with one meaning:

| Word | Meaning |
| --- | --- |
| **Voice Input** | the extension `voice-input`: a node's dictation |
| **transcription provider (provider)** | where one node's Voice Input sends recordings: `built-in` or `endpoint` (C-1). In code and stored data, `provider`, not "server", "backend" or "engine" |
| **AutoByteus Transcription Server (the server)** | the voice runtime's `serve-http` program. It is a product name for one command of the voice runtime; the repository keeps its name, `autobyteus-voice-runtime`, because renaming it would move the release URLs 1.0.0 pins |
| **transcription endpoint (endpoint)** | a base URL speaking C-3: another computer's server, the user's own, or a service |
| **sharing** | other computers may use this computer's server, with its port and key. The page's words are the Product Team's ("Allow other computers") |
| **key** | `apiKey`, the bearer secret of an endpoint or of sharing. Never "token" or "password" |
| **backend** | inside the runtime only: the speech library wrapper (`mlx`, `faster-whisper`) |
| **prepare (preparation)** | the runtime's existing word: download the runtime files and model, and build the environment |
| **cause** | inside Voice Input only: `unreachable`, `key-refused`, `too-large`, `busy`, `failed` (C-3) |

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path (Evidence) | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | New | not offered (`extension-manager.ts:106-108`) | Install (small) → page → `setProvider(endpoint)` → readiness check → status | DS-001, DS-005 |
| UC-002 | Changed | N-2 → `transcribe` → worker over stdin (`index.mjs:261-285`) | N-2 → `transcribe` → provider → HTTP C-3 → map → N-2 answer | DS-002 |
| UC-003 | Changed | Install downloads runtime and model (`index.mjs:198-234`) | `setProvider(built-in)` → preparation → start `serve-http` → `listening` → status | DS-003, DS-007 |
| UC-004 | New | none | `setSharing(on)` → new key → restart on 0.0.0.0 → port saved → addresses shown | DS-004 |
| UC-005 | Changed | N/A (local only) | `status` → stale check → readiness → Not ready → N-1 false; a failed `transcribe` turns status Not ready | DS-005, DS-002 |
| UC-006 | Changed | none | node Update → 2.0.0 `install` → carry-over → start | DS-006 |
| UC-007 | Passing through | desktop → embedded node N-2 (`computerDictationHome.ts`) | unchanged; the embedded node's Voice Input uses its provider | DS-002 |
| UC-008 | Passing through | phone → its node's N-2 | unchanged | DS-002 |
| UC-009 | Changed | `setLanguage` only (`index.mjs:297-303`) | `setLanguage`, `setProvider` and `setSharing` save C-1; the next status and transcription use it | DS-001, DS-003, DS-004, DS-008 |
| UC-010 | New | the local action only | DS-002's HTTP step, with our server implementing C-3 | DS-002, DS-007 |
| UC-011 | Passing through | catalog → Update offered by version | 2.0.0 offered as an Update on beta.3; DS-006 on Update | DS-006 |
| UC-012 | New | none | as UC-001 with a third-party URL, key and model | DS-001, DS-002 |
| UC-013 | New | none | `newApiKey` → restart → old key refused | DS-004 |
| UC-014 | Changed | panel under every Voice Input card (`ExtensionsManager.vue:60`) | panel only when the page's node is the one this computer dictates on | DS-009 |
| UC-015 | Passing through | worker stopped after 30 minutes idle (`index.mjs:124-131`) | the server releases the model after 30 minutes idle and keeps listening | DS-007 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `data-contract.md` | every stored and exchanged shape | REQ-002 to REQ-013, REQ-015 | the design follows it; sections cite C-1 to C-7 | validated (SR-003) |
| `contract-validation/` | the executable validation | as above | evidence; `serve_http.py` and `voice-input-provider-client.mjs` are throwaway prototypes, not code to copy | evidence |
| `follow-ups.md` | FU-001, FU-002 | | outside this ticket | open |
| The Product Team's UI result | the page and texts | REQ-012, REQ-019, UC-001, UC-003, UC-004, UC-009, UC-013 | integrated (revision 3, SR-006) | approved, `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/voice-input-providers-853/ui-ux-spec.md` |

## Task Design Health Assessment (Mandatory)

- **Change posture:** Larger Requirement.
- **Current design issue found:** Yes, small. The microphone panel's rule and the Remove text assumed a desktop-only Voice Input. Separately, the runtime's backends take only file paths, so MLX depends on `ffmpeg` (FU-001's origin).
- **Structural triggers that fire, each with its response:**

| Trigger | Evidence | Response |
| --- | --- | --- |
| Several kinds or forms | Two provider kinds; two callers of `transcribe` (phone and desktop); two server commands (`serve` with files, `serve-http` with PCM). | Each is traced (Design Walk). One owner, the provider section, picks the target per kind. The backend gets one PCM entry, which both commands' decoders feed. |
| Data contract | C-1 to C-7 | Validated first (`data-contract.md`). |
| Persisted-data transition | 1.0.0's `settings.json` lacks `provider`. | Migration Required, in `install` (C-7, below). |
| Capability-area reuse | The new needs are a settings store, downloads, a process, HTTP calls, status and a key. | The Reuse Check below. 1.0.0's `download`, `unpackTarGz` and `run` are reused, as is the runtime's `normalize_language_mode` and no-speech rule. |
| Ownership overlap | Readiness (status vs transcribe), the language rule (Voice Input vs server), the 25 MB limit (client vs server), "which node dictates" (voice store vs Extensions page). | The Overlap Check below. |
| Backward dependency | The runtime's new server needs the backends; the worker's CLI needs the server. | Backends move to `speech_backends.py`, so the graph is one-way (Dependency Rules). |
| Behavior by absence | A missing `provider` could read as "this computer". | `provider: null` means "not chosen", and the carry-over writes it explicitly (C-7). |
| Vocabulary drift | "server", "runtime", "worker", "provider" and "engine" are all nearby. | Terminology above. |
| Responsibility overload | Voice Input's one module would hold settings, preparation, process, client, provider and carry-over. | Sections by owner (Deliberate Deviations). |
| Legacy cleanup | 1.0.0's `temp/` folder and file-based transcription. | Removed (Removal Plan). |

- **Deliberate deviations:**
  - **Principle 15 (one owner per file) in Voice Input's server part.**
    - What the design does instead: seven owners are sections of `voice-input/server/index.mjs`, each headed and ordered by the flow, as `autobyteus-extensions` `DESIGN.md` now states.
    - Why the reason holds: the package format allows one server module (`extension-package.mjs:39-42`; contract §2, frozen). Splitting it needs a bundler and a contract change, which cost more than the reading cost of an estimated ~650-line file. The Computer Engine's 833-line part is precedent.
    - What the reviewer checks instead: section boundaries, meaning no section reads another's state except through its functions (Dependency Rules).
- **Root cause classification:** No Design Issue Found for the node; File Placement Or Responsibility Drift for the runtime's worker module (backends and transport in one file).
- **Refactor needed now:** Yes, only in the runtime: the backends move to their own module, and the backends gain a PCM entry.
- **Evidence:** `voice_input_worker.py` holds the backends and the stdin protocol. A second transport (HTTP) beside them would make the module two transports plus backends, and the server would import the worker that imports it.
- **Design response:** `speech_backends.py` (backends, language, no-speech, warm-up clip); `voice_input_worker.py` (CLI: `prepare`, `serve`, `serve-http`); `transcription_service.py` and `transcription_server.py` (new).
- **Intentional deferrals:**
  - FU-002 (the launcher's stamp);
  - FU-001, which `serve` keeps only for an un-updated 1.0.0.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- **Contract location:** `data-contract.md` (C-1 settings, C-1b server record, C-2 start, C-3 HTTP, C-4 node-facing shapes, C-5 page data, C-6 catalog entry, C-7 carry-over), with validation in its §8.
- **Shown to the user:** in the report that follows this design (the founder asked for the contract and its validation first, then the design). No contract decision needed his answer: every choice is within his direction.

### Data Contract Validation

| UC ID | Flow Step (Refusals Included) | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| UC-001 | save an endpoint; a public `http` URL refused; then the readiness check | C-5 input | C-1 `provider` | Yes (S12, S11a, S11b) |
| UC-002 | transcribe through an endpoint; unreachable, key refused, too large, busy, failed | C-1, the WAV | none | Yes (S1–S5, S6, S7, S8, S9, S11). F-5 changed the error shape |
| UC-003 | choose this computer; prepare; start; the start fails | C-1, C-1b | C-1b, C-1 | Yes (S0). The preparation reuses 1.0.0's steps |
| UC-004 | sharing on and off; addresses shown | C-1 `sharing` | C-1 | Yes (S6a–S6g). F-6 and the `sharing` record came from this walk |
| UC-005 | provider down; status within 5 s; configuration kept | C-1, the last check | the last check (memory) | Yes (S7a: 2 ms; bounded at 3 s) |
| UC-006 | carry-over and its interruption | 1.0.0 files | C-1b, C-1 | Yes (C-7, against `extension-manager.ts:444-481`) |
| UC-009 | language and provider changes | C-1 | C-1 | Yes |
| UC-010 | the standard API, our server and OpenAI | C-3 | none | Yes (F-4) |
| UC-012 | a service that needs a model | C-1 `model` | none | Yes (S11c, S11d) |
| UC-013 | New key | C-1 | C-1 | Yes (S6c: an old key is refused like a wrong one) |
| UC-015 | idle release | none | none | Not a shape; runtime behavior (AC-019) |

- **Checks run:** the prototype on the real runtime and OpenAI (`data-contract.md` §8); the node's error mapping read in code (F-5); Update order read in code.
- **Contract changes the validation caused:** F-1, F-2, F-5, F-6 and the `sharing` record (SR-003).

## Persisted Data / State Transition Decision

- **Stored subject:** a 1.0.0 install in `<data>/extensions/voice-input/data/`: `settings.json {language}`, `installation.json`, `runtime/` (with `.venv`, ~1.3 GB on Apple silicon), `models/<id>/` (459 MB) and possibly `temp/` and `downloads/`. One per desktop node.
- **Change:** `settings.json` gains `provider`; the runtime files go to 0.4.0.
- **Normal reader:** 2.0.0 reads `provider`. A missing one means "not chosen" (C-1).
- **Required semantics:** a 1.0.0 owner dictated on this computer; after the Update they still do, with the same language and on/off (REQ-013).
- **Constraints:**
  - no model download;
  - no environment rebuild;
  - an interrupted Update leaves 1.0.0 working.
- **Decision:** `Migration Required`.
- **Rationale:** direct use would make "missing provider" mean "this computer", which is behavior by absence and wrong for a fresh 2.0.0. Rebuilding would re-download 1.8 GB. The migration writes one field and a few KB of files.

### Migration Plan

- **Current schema:** C-1 (2.0.0).
- **Older schema:** 1.0.0 `{language}` with `installation.json` 0.3.x.
- **Trigger:** Voice Input 2.0.0's `install(ctx)` at the owner's Update (Other: the extension lifecycle's install boundary).
- **Owner:** the carry-over section of `voice-input/server/index.mjs`. Only `install` calls it.
- **Current-schema-only path:** every other section reads C-1 only.
- **Historical knowledge:** the shape test (installation present, `provider` key absent) and the `temp/` and `downloads/` names live only in the carry-over section.
- **Completion marker:** `settings.json` with a `provider` key, written last.
- **Restart safety:** each step is idempotent. Until the last step, the shape is still recognized.
- **Validation before the runtime proceeds:** the node starts 2.0.0 only after `install` returns and the swap succeeds.
- **Recovery:** the node keeps the 1.0.0 package on failure, and 1.0.0 runs on the half-carried folder (C-7 Interruption).
- **Concurrency:** the node stops 1.0.0 before `install` (`extension-manager.ts:444-454`), and one lifecycle operation per extension runs at a time.
- **Retention:** the carry-over section stays while 1.0.0 installs may exist. Removing it is a later ticket's decision once the catalog no longer reaches 1.0.0 installs; that is not a follow-up now.

| Migration Step | Source | Target | Owner | Validation | Failure / Recovery |
| --- | --- | --- | --- | --- | --- |
| 1 unpack 0.4.0 over `runtime/` | runtime 0.3.2 files | 0.4.0 files; `.venv` kept | carry-over (uses the preparation's download and unpack) | SHA-256 of the bundle | throw; 1.0.0 still runs (`serve` unchanged) |
| 2 `installation.json` | `runtimeVersion` 0.3.x | 0.4.0 | carry-over | whole-file write and rename | as above |
| 3 delete `temp/`, `downloads/` | present | absent | carry-over | `rm -rf` (force) | harmless if repeated |
| 4 `settings.json` | `{language}` | `{language, provider: {kind:"built-in", sharing:null}}` | carry-over, through the settings section's writer | written last | completion marker |

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, UC-009, UC-012 | - | owner's page | status Ready or Not ready with reason | Voice Input's provider section | setting up an endpoint |
| DS-002 | Primary End-to-End | UC-002, UC-005, UC-007, UC-008, UC-010, UC-012 | - | phone or desktop recording | editable text, or the failure toast | Voice Input's provider section | the dictation path |
| DS-003 | Primary End-to-End | UC-003, UC-009 | - | owner's page | the server listening; status Ready | Voice Input's provider section | choosing this computer |
| DS-004 | Primary End-to-End | UC-004, UC-013 | - | owner's page | the server restarted with key and address; addresses shown | Voice Input's provider section | sharing and New key |
| DS-005 | Return-Event | UC-001, UC-005 | DS-002 at the node's availability read (N-1); DS-001 at status | `status(ctx)` | N-1 `{available}` | Voice Input's provider section | the microphone follows the provider |
| DS-006 | Primary End-to-End | UC-006, UC-011 | - | node Update | 2.0.0 started with provider built-in | Voice Input's carry-over section, inside the node's Update | the 1.0.0 carry-over |
| DS-007 | Bounded Local | UC-002, UC-003, UC-010, UC-015 | DS-002 at "endpoint answers" (our server); DS-003 at the server start | an HTTP request, or the idle timer | an answer, or the model released | the runtime's `TranscriptionService` (+ the HTTP boundary) | the server's request loop and idle release |
| DS-008 | Bounded Local | UC-003, UC-004, UC-005 | DS-003 and DS-004 at "start the server"; DS-002 at "this computer's server" | `start` / a settings change / stop | the process listening, or ended | Voice Input's server process section | the process lifecycle (start, listening, restart, stop within 5 s, stdin) |
| DS-009 | Primary End-to-End | UC-014 | - | the Extensions page renders a Voice Input card | microphone panel shown or not | the web voice store (computer home) | only the desktop's own node's card has the panel |
| DS-010 | Bounded Local | UC-003 | DS-003 at "prepare" | `prepare` asked | `installation.json` written, or a failure reason | Voice Input's server files section | download, unpack, model, record |

**Area:**
- **The node, unchanged, on the spines:** `extensions.ts` (N-1/N-2, the action route), `extension-manager.ts` (`callAction`, `runUpdate`, `status` containment), `voice-input-availability.ts`, and the web clients `voiceInputStore.ts`, `computerDictationHome.ts` and `phoneDictationHome.ts`.
- **Changed:** `ExtensionsManager.vue`, Voice Input's `server/index.mjs` sections, `ui/index.html`, `extension.json`, and the runtime's `voice_input_worker.py`, `speech_backends.py`, `transcription_service.py` and `transcription_server.py`.

## Primary Execution Spine(s)

- **DS-001 (endpoint):**
  `Owner's page → node action route → Voice Input setProvider → Settings (check the URL rule, write C-1) → Provider (forget the last check; run the readiness check) → Transcription client GET /v1/models → Provider (keep the result) → status`
- **DS-002 (dictation):**
  `Phone/desktop recording → node N-2 → ExtensionManager.callAction → Voice Input transcribe → Provider (read C-1; choose the target: endpoint URL+key, or this computer's server after "listening" with sharing's key) → Transcription client (resample to 16 kHz, 25 MB check, POST C-3) → endpoint (our server: DS-007) → Transcription client (map C-3) → Provider (record success, or cause → Not ready) → node answer → client inserts text / toast`
- **DS-003 (this computer):**
  `Owner's page → setProvider(built-in) → Settings (platform check; write C-1) → Provider (bring-up) → Server files: prepare (DS-010) → Server process: start serve-http (DS-008) → "listening" → Provider (Ready) → status`
- **DS-004 (sharing):**
  `Owner's page → setSharing(on) / newApiKey → Settings (new key; sharing with port 0) → Provider (restart) → Server process (stop; start on 0.0.0.0 with the key env) → "listening" port → Settings (save sharing.port) → getSettings (addresses)`
- **DS-006 (carry-over):**
  `Node Update → (node stops 1.0.0) → 2.0.0 install(ctx) → Carry-over (recognize 1.0.0) → Server files (download and unpack 0.4.0 over runtime/; write installation.json) → Carry-over (delete temp/, downloads/) → Settings (write provider) → node swap → node start → Provider bring-up (DS-003 from "Server process")`
- **DS-009 (panel):**
  `Settings page → ExtensionsManager (window's entryId) → voice store getter dictatesOn(entryId) → computer home (its entryId: EMBEDDED_ENTRY_ID) → render VoiceMicrophonePanel or not`

## Return Or Event Spine(s)

- **DS-005, attached at DS-002's N-1 read and DS-001's status:**
  `Voice Input status (Provider: built-in prepared and running, or the endpoint's last check, refreshed when older than 30 s, bounded at 3 s) → ExtensionManager item.ready → isVoiceInputAvailable → N-1 {available} → client shows or hides the microphone`

## Bounded Local / Internal Spines

- **DS-007, attached at DS-002 "endpoint answers" and DS-003 "start". Owner: the runtime's `TranscriptionService`, behind `TranscriptionServer`.**
  - **Request:** `HTTP request → TranscriptionServer (route, key, Content-Length ≤ 25 MB, multipart, 16 kHz mono PCM16 check) → TranscriptionService.transcribe(pcm, language) (refuse if more than 4 waiting → busy) → wait for its turn (lock) → ensure the model is loaded → no-speech check → backend.transcribe_pcm16 → result → TranscriptionServer answers C-3 and writes the metadata line`
  - **Idle:** `timer (30 minutes after the last request ended) → TranscriptionService.release (under the lock) → backend.unload`
  - **Why it matters:** serial use of one model; the busy rule; the idle memory rule (UC-015).
- **DS-008, attached at DS-003 and DS-004 "start the server" and DS-002 "this computer's server". Owner: Voice Input's server process section.**
  - **Start:** `start(installation, sharing, {signal}) → spawn serve-http (stdin pipe; key in env) → stdout "listening" → resolve the handle {port, ended} | exit before it → reject with the last stderr line`
  - **Stop:** `stop(handle) → SIGTERM → wait ≤ 4 s → SIGKILL; stdin closed; ended settles with requested: true`. A start in flight is stopped the same way: `start` takes the work token's `AbortSignal`, and abort before `listening` kills the starting child and rejects the start with `aborted`. After `listening` the signal no longer applies: a listening server ends only by Provider's `stop(handle)` (AR-003).
  - **Unexpected end:** `exit while listening, not asked to stop → Server process reports {ended, lastLine} → Provider (only if this server's handle is still the current server life, AR-003): restart once automatically when the last automatic restart was more than 10 minutes ago (status `loading` meanwhile); otherwise status Not ready, C-4 code server-stopped, message "The transcription server stopped: <last line>."` Recovery the page offers: Try again (`setProvider(built-in)` while in use restarts it, keeping sharing), or turning Voice Input off and on. A `transcribe` while it is stopped fails with that status message; it does not start the server (the microphone is hidden anyway, since `ready` is false).
  - **Log lines:** each stderr metadata line goes to `ctx.log`, which holds no text or audio.
  - **Why it matters:** stop within 5 s; no orphan; restart on a settings change.
- **DS-010, attached at DS-003 "prepare". Owner: Voice Input's server files section.**
  `manifest (pinned 0.4.0 URL, or the developer override) → asset for ctx.platform → download → SHA-256 → unpack over runtime/ (never delete runtime/) → run "prepare" (model; builds .venv on first run) → write installation.json → done | throw the last stderr line`
  - **Cancel (AR-001):** `prepare(ctx, {signal})`. The signal aborts the archive fetch; it is checked between steps (after the download, after the check, after the unpack, before writing `installation.json`); abort during `prepare` kills the child's whole process tree (POSIX: spawned `detached`, then `kill(-pid, SIGTERM)`, 2 s, `SIGKILL`; win32: `taskkill /PID <pid> /T /F`), because the launcher runs `pip` and Python under it. The promise settles only after the child has exited, so nothing writes `ctx.dir` once it settles.
  - **What an interrupted preparation leaves:** `installation.json` is written last, so `prepared` stays false (or keeps 1.0.0's record during C-7) and the next bring-up runs every step again. Each step is safe to repeat: the archive is small and held in memory; the unpack overwrites; the launcher writes `.venv/.bootstrap-complete` only after `pip` finishes, so an interrupted environment is completed by `pip` again; `snapshot_download` resumes the model into `models/<id>/`. Nothing is half-trusted.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The owner saves an endpoint. Voice Input checks the URL rule, saves, and checks the endpoint answers with the key. Status says where recordings go, or why not. | Settings, Provider, Transcription client | Provider | the URL rule; the 3 s bound |
| DS-002 | A recording reaches the node as today. Voice Input picks its provider's target, makes the 16 kHz WAV, sends one standard request, and maps the answer to the 848 result. A cause turns status Not ready where it should. | Provider, Transcription client, the endpoint | Provider | resampling; the 25 MB check; the cause messages |
| DS-003 | The owner chooses this computer. Voice Input prepares the server once (runtime files, environment, model) and starts it on loopback. Status is Ready (Getting ready while it loads). | Provider, Server files, Server process | Provider | progress messages; platform check |
| DS-004 | Sharing on creates a key and restarts the server on every address. The port it reports is saved, and the page shows this computer's addresses. New key restarts it with a new key. | Settings, Provider, Server process | Provider | key generation; addresses |
| DS-005 | The node asks status as today. Voice Input answers from what it knows, refreshing a stale endpoint check within 3 s. The node's rule makes N-1 follow. | Provider | Provider | one check in flight |
| DS-006 | At the owner's Update, the node stops 1.0.0 and runs 2.0.0's install. It updates the runtime files in place, keeps the model and environment, and writes the provider last. | Carry-over, Server files, Settings | Carry-over | interruption safety |
| DS-007 | The server takes one recording at a time, refuses a fifth waiter, loads the model again if it was released, and releases it after 30 idle minutes. | TranscriptionServer, TranscriptionService, backend | TranscriptionService | the key; limits; metadata log |
| DS-008 | Voice Input owns the process: one start in flight, the `listening` line as the ready signal, SIGTERM then kill within 5 s, and stdin as the lifeline. | Server process | Server process | stderr routing to `ctx.log` |
| DS-009 | The page shows this computer's microphone panel only for the node this computer dictates on. | voice store, computer home | computer home (the fact), voice store (the getter) | none |
| DS-010 | Preparation reuses 1.0.0's download, check and unpack. It never deletes `runtime/`, so the environment survives. | Server files | Server files | the manifest override |

## Spine Actors / Main-Line Nodes

- **Voice Input sections (2.0.0):**
  - Contract object;
  - Provider (governing);
  - Settings;
  - Server files;
  - Server process;
  - Transcription client;
  - Carry-over.
- **Runtime:**
  - `voice_input_worker.main` (CLI);
  - `TranscriptionServer` (HTTP boundary);
  - `TranscriptionService` (governing for requests);
  - backends.
- **Node (unchanged):**
  - N-1/N-2 routes;
  - `ExtensionManager`;
  - `isVoiceInputAvailable`.
- **Web:**
  - `ExtensionsManager.vue`;
  - `voiceInputStore`;
  - `computerDictationHome`.

## Ownership Map

```text
Voice Input contract object (voice-input/server/index.mjs, last section; existing, modified)
- Decides: nothing beyond the contract's dispatch.
- Holds or writes: nothing.
- Creates: nothing.
- Starts: nothing itself.
- Publishes to: the node (return values, thrown Errors).
- Used by: every spine's entry from the node.
- Does not own: what status means (Provider); settings (Settings).
  Now: install, start, status, stop and actions each held logic (index.mjs:197-305).
  After: each calls one section function. install → carry-over.runIfNeeded. start, status and stop → Provider.
  actions → Provider (setProvider, setSharing, newApiKey, transcribe), or Settings (setLanguage, revealApiKey,
  getSettings through Provider.view).
```

```text
Provider (planned; the governing owner)
- Decides:
  - what status answers (C-4 table);
  - when the endpoint is checked (start; status when the last check is older than 30 s; after an
    unreachable or key-refused failure);
  - which target a transcription goes to;
  - the bring-up sequence for this computer (prepare if missing, then start);
  - restarting the server on a provider, sharing or key change;
  - that it never switches provider (REQ-018).
- Holds or writes (memory only):
  - the last endpoint check {at, ready, message} and the one check in flight;
  - the bring-up in flight and its progress message;
  - the last preparation or start failure;
  - the work token and the one AbortController of the current work (AR-001);
  - the server handle and its life token (AR-003).
- The in-flight rule (AR-001, AR-003). Two tokens, each with one job:
  - **The work token** belongs to work in flight: a bring-up (preparation), a server start until `listening`, a
    readiness check. It advances at `start`, at `stop`, at `setSharing`, at `newApiKey`, at every endpoint save, at a
    switch to `built-in` from another provider, and at `setProvider(built-in)` while it is in use only when
    that call begins new work: resuming a failed preparation, or restarting a server that failed to start or stopped.
    While this computer is preparing, starting or listening, that call changes nothing and returns the View (C-5).
    Each piece of work captures the token and gets the AbortSignal of that moment's controller; advancing the token
    aborts that controller and creates a new one.
  - **A step or a result applies only while its work token is current:** writing the progress or failure, starting the
    server after preparation, saving `sharing.port`, keeping a check result, turning status Not ready after a failed
    transcription. A stale one is dropped silently. `status` joins only the current token's check.
  - **The server life token** belongs to a running server. Server process' `start(…, {signal})` uses the signal only
    until `listening`; it then resolves with a handle `{port, ended}`, where `ended` is a promise of `{lastLine,
    requested}`. Provider keeps that handle as the current server life. It stays current until Provider itself stops
    that server: `stop`, a switch to an endpoint, the restart for `setSharing` or `newApiKey`, or Try again's restart.
    So advancing the work token never ends a listening server; only those stops do.
  - **An end report** (`ended` settling with `requested: false`) is acted on only if its handle is still the current
    server life: the automatic restart or `server-stopped` (DS-008). An end Provider asked for, or of a replaced
    server, is ignored.
  - **stop()** advances the work token and clears the server life, then concurrently: aborts the controller (the
    archive fetch and a readiness check end at once), awaits Server files' cancelled `prepare` (≤ 2 s plus the kill)
    and awaits Server process' stop of the current handle (≤ 4 s). It resolves within 4.5 s, inside the node's 5 s
    bound (SERVER_PART_STOP_TIMEOUT_MS). After it resolves no Voice Input work writes `ctx.dir` or runs a child, so the
    node's Remove (`fs.rm`) and Update (the new instance) are safe.
  - **A switch to an endpoint** does the same cancel and stop, without the node stopping the part; the endpoint's check
    starts after they settle. Saving an endpoint again voids and aborts the earlier check.
  - Server files and Server process each take an AbortSignal for what they start and report only through return values
    (a result, a thrown error, the handle's `ended` promise). No callback reaches back into Provider.
  - **A preparation left by a killed node** (AR-004, MP-007). Voice Input never kills a process by a recorded id; it
    kills only a child it spawned and still holds. Two rules in the runtime's `prepare` (runtime 0.4.0, add-only)
    cover a node that was killed rather than stopped:
    - **An OS lock for the whole run.** The launcher runs `prepare` under a small guard, `prepare_guard.py` (standard
      library only, on the system Python the launcher already finds). The guard takes an exclusive OS file lock on
      `--lock-file <ctx.dir>/prepare.lock` (`fcntl.flock` on POSIX, `msvcrt.locking` on win32) before anything writes,
      then runs the environment bootstrap (`pip`) and the model step as its own children, and exits with their result.
      The OS releases the lock however the guard ends. A guard that finds the lock held writes one stderr line
      `{"type":"waiting-for-lock"}` and waits for it; Voice Input keeps status `preparing` meanwhile.
    - **A lifeline.** Voice Input spawns the guard with a stdin pipe, as for `serve-http` (F-6). On stdin's end the
      guard terminates its children and exits. So a killed node's preparation ends by itself within seconds, and the
      lock covers only that gap.
    - **A second bring-up while an earlier `prepare` really still runs:** its guard waits for the lock, then runs every
      step, each safe to repeat (DS-010). Nothing is killed. Voice Input's own cancel (abort, `stop`) ends only its own
      guard tree, through the child handle it holds.
- Creates: nothing durable.
- Starts: the preparation (DS-010) and the server process (DS-008); the readiness check (an async call).
- Publishes to: the node (status); the page (View).
- Used by: DS-001 to DS-005, and DS-006 (start after the swap).
- Does not own:
  - C-1's shape or writes (Settings);
  - the files (Server files);
  - the process (Server process);
  - HTTP (Transcription client).
```

```text
Settings (planned; replaces readLanguage/setLanguage, index.mjs:60-63, 297-303)
- Decides:
  - C-1's invariants (platform has a build; sharing is one record);
  - the URL rule (REQ-011: http only to loopback and private ranges, after a DNS lookup for names);
  - URL normalization (trim, no trailing "/" or "/v1");
  - key creation (32 random bytes, base64url).
- Holds or writes: settings.json (0600, whole-file write and rename).
- Creates: keys.
- Starts: nothing.
- Publishes to: its callers (the parsed settings).
- Used by: every spine.
- Does not own: when to restart (Provider); historical shapes (Carry-over).
```

```text
Server files (planned; from 1.0.0's install, index.mjs:65-114, 198-234)
- Decides: which asset fits ctx.platform; the pinned runtime version (0.4.0) and its manifest URL (or the developer
  override).
- Holds or writes: runtime/, models/<id>/, installation.json (C-1b).
- Creates: nothing else.
- Starts: the runtime's `prepare` (a child process that ends), cancellable by the AbortSignal Provider passes (DS-010 Cancel).
- Publishes to: Provider (progress, errors).
- Used by: DS-003 (DS-010), DS-006.
- Does not own: starting the server (Server process); deleting the environment (never).
```

```text
Server process (planned; replaces the worker section, index.mjs:116-193)
- Decides: the command line and environment from (installation, sharing); what counts as started ("listening");
  the stop sequence (SIGTERM, 4 s, SIGKILL).
- Holds or writes: the child process, its port, its last stderr line (memory).
- Creates: nothing durable.
- Starts: the serve-http process.
- Publishes to: Provider (started with its port; ended with its reason and whether it was asked to stop); ctx.log (metadata lines and
  diagnostics, never text).
- Used by: DS-003, DS-004, DS-002 (this computer), DS-008.
- Does not own: when to start or restart (Provider); the key (Settings).
```

```text
Transcription client (planned)
- Decides: the 16 kHz resampling; the 25 MB limit; the C-3 request; the C-3 answer and error mapping to a result
  or a cause; the readiness answer mapping.
- Holds or writes: nothing.
- Creates: TranscriptionError {cause, message}.
- Starts: HTTP requests (fetch; timeouts 3 s for readiness, 10 minutes for a transcription).
- Publishes to: its caller (Provider).
- Used by: DS-001, DS-002, DS-005.
- Does not own: which URL or key (Provider passes them); status (Provider).
```

```text
Carry-over (planned; migration-owned)
- Decides: whether ctx.dir holds a 1.0.0 install (C-7); the step order.
- Holds or writes: through Server files (runtime/, installation.json) and Settings (settings.json); deletes temp/
  and downloads/.
- Creates: nothing.
- Starts: nothing.
- Publishes to: install's progress.
- Used by: DS-006.
- Does not own: the current shapes (Settings, Server files).
```

```text
Runtime: TranscriptionServer (runtime/transcription_server.py; planned)
- Decides: routes; the key check; the 25 MB rule from Content-Length; multipart parsing; the 16 kHz mono PCM16 check;
  the C-3 JSON answers and status codes; which requests get a metadata line (from a non-loopback address).
- Holds or writes: the listener; stderr lines.
- Creates: nothing.
- Starts: the HTTP server threads; the stdin watcher.
- Publishes to: stdout ("listening", once); stderr; HTTP clients.
- Used by: DS-007, DS-008.
- Does not own: serial use, waiting, idle and the model (TranscriptionService); the language rule (backends).
```

```text
Runtime: TranscriptionService (runtime/transcription_service.py; planned)
- Decides: one transcription at a time; refuse when 4 already wait; release the model after 30 idle minutes; load it
  again before the next transcription; the no-speech answer.
- Holds or writes: the lock, the waiting count, the idle timer, the backend (loaded or released).
- Creates: nothing.
- Starts: the idle timer.
- Publishes to: TranscriptionServer (a result or Busy).
- Used by: DS-007.
- Does not own: HTTP (TranscriptionServer); the libraries (backends).
```

```text
Runtime: backends (runtime/speech_backends.py; moved from voice_input_worker.py:20-217 at v0.3.2, modified: lines 20-26,
  the scoped IPv4 getaddrinfo helper and _ORIGINAL_GETADDRINFO, move with the download code that sets and restores it
  (prepare_model_install, lines 92-106); line 29 onward normalize_language_mode and the backends)
- Decides: library calls; language normalization (normalize_language_mode, unchanged); the no-speech rule (now on PCM,
  with the file form reading the WAV then using it).
- Holds or writes: the loaded model.
- Creates: nothing.
- Starts: nothing.
- Publishes to: callers.
- Used by: `serve` (files, unchanged behavior) and DS-007 (PCM).
- Does not own: transports.
  After: Backend has load(), unload(), transcribe_file(path, language) (unchanged; serve), transcribe_pcm16(pcm, language)
  (new: numpy float32 at 16 kHz, imported inside the backend). Warm-up moves to the command: serve warms up through
  transcribe_file (its protocol says "through the same call real requests use"), serve-http through transcribe_pcm16.
```

```text
Runtime: voice_input_worker.main (runtime/voice_input_worker.py; existing, modified)
- Decides: the commands and their arguments: prepare, serve, serve-http (new: --backend, --model-path, --host, --port;
  the key only from AUTOBYTEUS_TRANSCRIPTION_API_KEY).
- Holds or writes: the `serve` stdin loop (unchanged).
- Used by: the launcher.
- Does not own: HTTP (TranscriptionServer).
```

```text
Web: computer home (autobyteus-web/stores/voiceInput/computerDictationHome.ts; existing, modified)
- Decides: which node this computer dictates on (EMBEDDED_ENTRY_ID, line 83). Now exposed as `entryId`.
- Holds or writes: the microphone choice (unchanged).
- Used by: DS-009, UC-007.
- Does not own: rendering (ExtensionsManager).
```

```text
Web: voiceInputStore (existing, modified)
- Decides: nothing new.
- Gets one getter: dictatesOn(entryId) → state.computer?.entryId === entryId (false on the phone).
- Used by: DS-009.
```

```text
Web: ExtensionsManager.vue (existing, modified at line 60)
- Decides: rendering only.
  Now: the panel shows for every voice-input card.
  After: the panel shows when voice.dictatesOn(windowNode.entryId).
  Also (SR-004): passes Voice Input's card `statusInPage`; shows voiceOnThisNode instead of
  voiceElsewhere when the list holds voice-input; passes the panel whether Voice Input is on but not ready.
```

```text
Web: ExtensionCard.vue (existing, modified)
- Decides: rendering only. With `statusInPage`, the status line shows only while the item is on and its page is closed.
- Does not own: which extension shows its status in its page (ExtensionsManager says it).
```

```text
Web: extensionsStore (existing, modified)
- Decides: when the list is re-read. Now: while an install, update or start runs (isBusy).
  After: every 4 s whenever the Extensions page is open; isBusy keeps 1 s. (SR-004 first said "while a page is open or
  an on extension is not ready"; the Product Team found it misses TR-014, because loading counts as ready and the node's
  list cannot tell loading from listening. One rule while the page is open is simpler than tracking which pages were opened.)
  Cost: one list read per 4 s while the owner looks at the page; every status answers from known state within 5 s (C-4).
  Why here: the card follows the page without a page-to-host message; the bridge stays unchanged.
- Does not own: what any extension's page shows.
```

## Thin Entry Facades / Public Wrappers

| Facade / Entry Wrapper | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| Voice Input's contract object | Provider, Settings, Carry-over | the extension contract's required shape | status rules; settings validation |
| `voice_input_worker.main` | `TranscriptionServer` and `serve` | the launcher runs one entry | HTTP handling |

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| URL rule (with a DNS lookup) | DS-001 | Settings | http only to private addresses | REQ-011 | checking it at send time would let a saved public http URL exist |
| Resampling to 16 kHz | DS-002 | Transcription client | a desktop WAV at any rate → 16 kHz mono PCM16 | REQ-006, C-3 | in the provider it would mix audio and policy |
| Key creation | DS-004 | Settings | random keys | REQ-004 | none |
| This computer's addresses | DS-004 | Provider's View | non-loopback IPv4 addresses (`os.networkInterfaces()`) + port | REQ-012 | stored, it would go stale |
| Metadata log lines | DS-007, DS-008 | TranscriptionServer → Server process → `ctx.log` | REQ-009 | auditing other computers' use | text in logs |
| Atomic file write (0600) | all | Settings, Server files | whole-file write and rename | `DESIGN.md` of autobyteus-extensions | torn files |
| WAV decoding (PCM16 bytes) | DS-007 | TranscriptionServer | `wave` from bytes; format check | F-1 | numpy in the transport breaks the stand-in tests |

## Existing Capability / Subsystem Reuse Check

| Need / Item | Search Terms | Places Searched | Existing Holder(s) Found | Decision | If New, Why |
| --- | --- | --- | --- | --- | --- |
| Download, checksum, unpack | download, sha256, unpackTarGz, tar | `autobyteus-extensions/*/server/index.mjs` | `voice-input/server/index.mjs:65-99` | Reuse (keep in Server files; never `rm runtime/`) | |
| Running a runtime step | spawn, run | same | `index.mjs:101-114` | Reuse | |
| Long-lived child with a ready line | ready, ensureWorker | same | `index.mjs:134-193` | Extend into Server process (`listening` instead of `ready`; SIGTERM; stdin) | |
| Language rule | normalize_language_mode, languageMode | runtime | `voice_input_worker.py:29-38` | Reuse (moved with backends) | |
| No-speech rule | is_probable_no_speech, rms | runtime | `voice_input_worker.py:40-75` | Extend (PCM form) | |
| Private-address rule | private, isPrivate, 192.168, 100.64, Tailscale range | `autobyteus-server-ts/src`, `autobyteus-web` | `vpn-facts.ts` (node-internal; not reachable from a part) | Create New in Settings | a part cannot import the node's code (contract §4) |
| Secret storage | secret, vault, providerRelay | `autobyteus-server-ts/src/secret-management` | the node's secret store | not reachable from a part (DEC-010) | owner-only file |
| HTTP server in the runtime | http.server, serve | runtime | none | Create New (stdlib `http.server`) | no server exists; no dependency added |
| Which node a window dictates on | EMBEDDED_ENTRY_ID, chooseHomes, isEmbeddedWindow | `autobyteus-web/stores` | `computerDictationHome.ts:83`; `windowNodeContextStore.isEmbeddedWindow` | Reuse the computer home's fact | `isEmbeddedWindow` is a window fact, not the dictation rule; one owner |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Meaning Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| provider | `provider`, `kind: built-in \| endpoint` | Yes | Yes | "server" used for both | Terminology fixes it |
| sharing | `sharing`, `setSharing` | Yes | Yes | page says "Allow other computers" | the page words are the Product Team's; code keeps `sharing` |
| key | `apiKey`, `newApiKey`, `revealApiKey` | Yes | Yes (the standard API's word) | "token" | none |
| the server | `serve-http`, `TranscriptionServer` | Yes | Yes | "worker" | `serve` stays the worker |
| backends module | `speech_backends.py` | Yes | Yes | | |
| dictatesOn | `dictatesOn(entryId)` | Yes | Yes | | |

## Ownership Overlap Check (Mandatory)

### Pass 1

| Item | Owners | Verdict | Owner Chosen, Or The Reason | What Changes |
| --- | --- | --- | --- | --- |
| "Is the provider usable" (status vs transcribe deciding readiness) | Provider (status), Transcription client (errors) | One owner | Provider: the client returns causes; Provider decides what a cause does to status | the client holds no state |
| The language rule | Voice Input (sends en/zh/none), runtime `normalize_language_mode` | Separate owners | Different subjects: Voice Input decides what to send by the standard API (ISO-639-1 or none, REQ-008); the server decides what it accepts (`voice_input_worker.py:29-38`, unchanged). Changing the server to accept more languages would not touch Voice Input. | none |
| The 25 MB limit | Transcription client (before sending), TranscriptionServer (413) | Separate owners | The client's limit protects against any endpoint (F-2); the server's protects the server from any client (S9b). Lowering our server's limit would not change what Voice Input sends to OpenAI. | both cite C-3 |
| Which node this computer dictates on | computer home (`EMBEDDED_ENTRY_ID`), `windowNode.isEmbeddedWindow` | One owner | computer home; the Extensions page asks the store | `dictatesOn` getter |
| Key handling | Settings (create, store), Server process (env), Transcription client (header) | One owner of the fact | Settings owns the value; the others receive it as an argument | none |
| The runtime pin | Server files (0.4.0), Carry-over | One owner | Server files; the carry-over calls its download and unpack | Carry-over has no URL |
| `installation.json` | Server files (writes), Carry-over (rewrites version), Provider (reads) | One owner | Server files writes it in both flows | Carry-over calls Server files' writer |
| The model's memory | Voice Input 1.0.0's idle timer (`index.mjs:124-131`), TranscriptionService | One owner | TranscriptionService; Voice Input 2.0.0 has no idle timer | removed from Voice Input |

### Pass 2

The pass-1 "Separate owners" verdicts were re-checked:
- **Language.** The requirements' own change ("support a third language") touches both, but in different ways: Voice Input's list of languages it sends, and the model's languages. Each can change alone (a service supporting `de` with our server still on en/zh), so they stay separate.
- **25 MB.** Separate, as above.

Nothing new was found. **Settled.**

## Ownership Boundaries

- **Voice Input:**
  - The node reaches Voice Input only through the contract object.
  - Inside it, only Provider starts or stops the process or the preparation.
  - Only Settings reads or writes `settings.json`.
  - Only Server files writes `runtime/`, `models/` and `installation.json`.
  - The carry-over uses Server files' and Settings' functions, never the files directly.
- **Runtime:**
  - HTTP clients reach only `TranscriptionServer`.
  - It reaches the model only through `TranscriptionService`.
- **Web:**
  - `ExtensionsManager` asks the voice store, never `EMBEDDED_ENTRY_ID`.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) | Upstream Callers | Forbidden Bypass Shape | If Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| Provider | Server process, Server files (start), Transcription client | the contract object | an action starting the process or calling the client directly | add a Provider function |
| Settings | `settings.json` | Provider, contract object, Carry-over | reading `settings.json` elsewhere | add a Settings function |
| `TranscriptionService` | backend, lock, idle | `TranscriptionServer` | the server calling a backend directly | add a service method |
| voice store `dictatesOn` | computer home's `entryId` | `ExtensionsManager` | `ExtensionsManager` comparing with `EMBEDDED_ENTRY_ID` | |

## Dependency Rules

The runtime (Python modules) and the web (TypeScript files) are checkable by imports. Voice Input's sections are within one module, so their rules are call rules, checked in review.

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `runtime/voice_input_worker.py` | `runtime/speech_backends.py` | `prepare`, `serve` | Allowed |
| `runtime/voice_input_worker.py` | `runtime/transcription_server.py` | `serve-http` | Allowed |
| `runtime/transcription_server.py` | `runtime/transcription_service.py` | DS-007 | Allowed |
| `runtime/transcription_server.py` | `runtime/speech_backends.py` | `normalize_language_mode`, start (`build_backend`) | Allowed |
| `runtime/transcription_service.py` | `runtime/speech_backends.py` | DS-007 | Allowed |
| `speech_backends.py`, `transcription_service.py`, `transcription_server.py` | `voice_input_worker.py` | none | Forbidden (back edge, cycle) |
| `transcription_server.py` | a backend's library or numpy | none | Forbidden (speech libraries only inside backends; stand-in tests) |
| `autobyteus-web/components/settings/ExtensionsManager.vue` | `~/stores/voiceInputStore` | DS-009 | Allowed |
| `ExtensionsManager.vue` | `~/types/node` (`EMBEDDED_ENTRY_ID`) | none | Forbidden (the fact's owner is the computer home) |
| Voice Input contract object | Provider, Settings (`setLanguage`, `revealApiKey`), Carry-over | entries | Allowed (calls) |
| Voice Input contract object | Server process, Server files, Transcription client | none | Forbidden (bypass) |
| Provider | Settings, Server files, Server process, Transcription client | DS-001 to DS-005 | Allowed |
| Carry-over | Server files, Settings | DS-006 | Allowed |
| Transcription client, Server process, Server files | Settings, Provider | none | Forbidden (they receive values) |

**Contracts shared across files:**

| Contract | Owner: Path | Files That Use It | Spine And Step |
| --- | --- | --- | --- |
| C-2 (command line, env, `listening`, stdin) | runtime `voice_input_worker.py` (arguments) and `transcription_server.py` (lines) | Voice Input's Server process | DS-008 |
| C-3 (HTTP) | `data-contract.md`; implemented by `transcription_server.py` and used by Voice Input's Transcription client | both | DS-002, DS-007 |
| C-5 (View, actions) | Voice Input's contract object and Provider's `view` | `voice-input/ui/index.html` | DS-001, DS-003, DS-004 |

**How owners receive collaborators:**
- Voice Input's sections are module functions taking `ctx` and values as arguments. Provider's memory state is module-level, as 1.0.0's worker state was (`index.mjs:118-122`). A server part is loaded once per package load (`loadedPart`), and the node forgets it on unload, so the state's life is the part's life.
- In the runtime, `transcription_server.main(args)` builds the backend, then `TranscriptionService(backend, clock)`, then the HTTP server with the service. The clock is passed in for AC-019.

**Process-wide bindings:** none added.

## Interface Boundary Mapping

| Interface | Subject Owned | Responsibility | Accepted Identity Shape | Notes |
| --- | --- | --- | --- | --- |
| `setProvider` | the node's provider | save one provider | `{kind:"built-in"}` or `{kind:"endpoint", url, apiKey?, model}` | `kind` selects the shape explicitly |
| `setSharing` | this computer's sharing | on and off | `{on}` | only for `built-in`; refuses otherwise |
| `newApiKey` | sharing's key | replace | none | only while sharing |
| `revealApiKey` | the current key (endpoint or sharing) | show | none | the only key output |
| `getSettings` | the node's Voice Input | the View | none | no keys |
| `serve-http` | one server | serve C-3 | arguments | |
| `TranscriptionService.transcribe(pcm, language)` | one recording | serial transcription | bytes, language | |
| `dictatesOn(entryId)` | this computer's dictation node | yes or no | a node entry id | |

**Added interfaces checked against the empty-indirection rule:**
- `TranscriptionService` combines the lock, the waiting rule, idle and the backend: an invariant, not forwarding.
- `speech_backends` is a move, not a new layer.

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguous Selector Risk | Action |
| --- | --- | --- | --- | --- |
| `setProvider` | Yes | Yes (`kind`) | Low | |
| `revealApiKey` | Yes | Yes: one provider has at most one key | Low | |
| `dictatesOn` | Yes | Yes | Low | |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `autobyteus-voice-runtime` `runtime/` | the server, backends, CLI | DS-007, DS-008 (process side), DS-010 (`prepare`) | Extend |
| `autobyteus-extensions` `voice-input/` | Voice Input sections, the page, the description | DS-001 to DS-006, DS-008, DS-010 | Extend (2.0.0) |
| `autobyteus-web` voice store and settings component | DS-009 | DS-009 | Extend |
| Docs (three repositories) and the privacy policy | descriptions | | Extend |

## Final File Responsibility Mapping

**Voice Input's server part.** `voice-input/server/index.mjs` holds these sections, in this order:
1. constants (runtime pin, limits, messages);
2. Settings;
3. Server files;
4. Server process;
5. Transcription client;
6. Provider;
7. Carry-over;
8. the contract object.

The file stays one module (Deliberate Deviations).

**The voice runtime:**

| File | Owner | Concern |
| --- | --- | --- |
| `runtime/speech_backends.py` | backends | libraries, language, no-speech, warm-up clip |
| `runtime/transcription_service.py` | TranscriptionService | serial use, busy, idle |
| `runtime/transcription_server.py` | TranscriptionServer | HTTP, the key, limits, WAV check, lines, stdin |
| `runtime/voice_input_worker.py` | CLI and `serve` | commands |

## Applied Patterns

- **Long-running child process with a ready line** (Server process), as 1.0.0.
- **Worker loop with a lock** (TranscriptionService).
- **Strategy by `kind`** in Provider: two provider kinds, each with its own target and status rule, behind one Provider. REQ-015 adds a kind there.

## Target Subsystem / Folder / File Mapping

| Path | Kind | Change | Owner | Responsibility | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-voice-runtime/runtime/speech_backends.py` | File | Add (moved) | backends | from `voice_input_worker.py:20-217` at v0.3.2 (including `_ORIGINAL_GETADDRINFO` and `_ipv4_only_getaddrinfo`, lines 20-26, with `prepare_model_install`), plus `load`, `unload`, `transcribe_pcm16`, and no-speech on PCM | transports | |
| `…/runtime/transcription_service.py` | File | Add | TranscriptionService | DS-007 | HTTP | |
| `…/runtime/transcription_server.py` | File | Add | TranscriptionServer | C-2 lines, C-3, stdin, SIGTERM | numpy, speech libraries | |
| `…/runtime/voice_input_worker.py` | File | Modify | CLI, `serve` | adds `serve-http`; `serve` warm-up through `transcribe_file` (unchanged behavior) | backends | |
| `…/runtime/voice-input-worker.sh`, `.cmd` | Files | Modify (AR-004) | launchers | `prepare` runs under `prepare_guard.py` with `--lock-file`; `serve` and `serve-http` unchanged; the bootstrap step callable by the guard | | |
| `…/runtime/prepare_guard.py` | File | Add (AR-004) | the guard | the OS lock on `--lock-file`; runs the bootstrap and the model step as children; the stdin lifeline; standard library only | speech libraries; network | |
| `…/runtime/requirements-*.txt`, `run_pip_ipv4.py` | Files | Keep | | requirements unchanged (C-7) | | |
| `…/scripts/build-runtime.sh` | File | Modify | bundle | copies the three new modules | | |
| `…/tests/test_voice_input_worker.py` | File | Modify | | imports from `speech_backends`; `serve` unchanged | | |
| `…/tests/test_transcription_server.py` | File | Add | | C-3 with a stand-in backend; key; limits; busy; WAV check; stdin; lines | | |
| `…/tests/test_transcription_service.py` | File | Add | | serial use, busy, idle release with an injected clock (AC-019) | | |
| `…/tests/test_prepare_guard.py` | File | Add (AR-004) | | a second guard waits while the first holds the lock and runs after it; the lock is released when the first is killed; stdin's end stops the children (stand-in steps, no network) | | |
| `…/DESIGN.md`, `README.md`, `TESTING.md` | Files | Modify | | the `serve-http` protocol (C-2, C-3) beside `serve`; the module list; the PCM entry | | |
| `autobyteus-extensions/voice-input/server/index.mjs` | File | Modify (rewrite by sections) | Voice Input | sections above | the node's code; the key in logs | 1.0.0's install, worker and actions |
| `…/voice-input/ui/index.html` | File | Modify | the page | the Product Team's design over C-5 | network calls (sandbox) | 1.0.0's page |
| `…/voice-input/extension.json` | File | Modify | | C-6 | | |
| `…/tests/voice-input.test.mjs` | File | Modify | | scripted runtime with `serve-http`; a scripted endpoint; carry-over cases; the URL rule; status bounds; stop within 5 s; the in-flight rule (Off, Remove, Update and a switch during a scripted slow `prepare`; a second save during a slow check; Try again while starting and while listening changes nothing; a listening server's crash after a work-token change still restarts once, then `server-stopped`; a second preparation waiting for the guard's lock) | | 1.0.0's tests |
| `…/README.md` | File | Modify | | the Voice Input row and section; the release order | | |
| `…/DESIGN.md` | File | Add (done) | | conventions | | |
| `…/catalog.json` | File | Modify at release | | the 2.0.0 entry | | |
| `autobyteus-web/stores/voiceInput/computerDictationHome.ts` | File | Modify | computer home | expose `entryId` | | |
| `autobyteus-web/stores/voiceInputStore.ts` | File | Modify | voice store | `dictatesOn(entryId)` | | |
| `autobyteus-web/components/settings/ExtensionsManager.vue` | File | Modify | | the condition at line 60 | `EMBEDDED_ENTRY_ID` | |
| `autobyteus-web/components/settings/__tests__/extensions/ExtensionsManager.spec.ts` | File | Modify | | AC-018 | | |
| `autobyteus-web/components/settings/extensions/ExtensionCard.vue` | File | Modify | | `statusInPage` (SR-004) | `item.id` checks | |
| `autobyteus-web/stores/extensionsStore.ts` | File | Modify | | the watch poll (SR-004) | | |
| `autobyteus-web/components/settings/extensions/VoiceMicrophonePanel.vue` | File | Modify | | the not-ready line (SR-004) | | |
| `autobyteus-web/localization/messages/{en,zh-CN}/extensions.ts`, `voiceInput.ts` | Files | Modify | | the Remove text, `voiceOnThisNode`, `notReadyToTest`, `firstNote`, `voiceInput.status.slow`, the two outcome descriptions (Product copy, `ui-ux-spec.md` §AutoByteus texts) | | |
| `autobyteus-server-ts/docs/modules/extensions.md` | File | Modify | | §Voice Input; the §1 example stays an example | | |
| `docs/privacy/ios-mobile-privacy-policy.md` | File | Modify (after 852) | | REQ-017 text | | |
| `autobyteus-server-ts/src/**` | | Keep | | unchanged | | |

## Folder Boundary Check

| Path | Depth | Clear? | Risk | Note |
| --- | --- | --- | --- | --- |
| `runtime/` (flat) | Mixed Justified | Yes | Low | the bundle is one flat folder (`build-runtime.sh`); four modules named by owner |
| `voice-input/server/` | Mixed Justified | Yes | Medium | one file by contract; sections by owner |

## Derived Layering

N/A. The spines and ownership already say it.

## Legacy Removal Policy (Mandatory)

- **Obsolete in this scope:**
  - 1.0.0's install-time download;
  - its temp-file transcription;
  - its idle timer in Voice Input;
  - its `getSettings` shape (`runtimeVersion`, `model`, `folder`);
  - the desktop-only description;
  - the "about 2 GB" Remove text.
- **Compatibility kept:** None in current paths. The carry-over is migration-owned. `serve` is not compatibility code: it is the runtime's own unchanged command, which an un-updated 1.0.0 still calls.

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `index.mjs` install's runtime download and `prepare` at Install (198-234) | Install downloads nothing (REQ-001) | Server files, on choosing this computer | the helpers stay |
| `fs.rm(p.runtime)` before unpacking (218) | it would delete `.venv` | unpack over | |
| the temp-file path in `transcribe` (261-285) and `temp/` | recordings go over HTTP from memory | Transcription client | Carry-over deletes `temp/` |
| the stdin JSON worker client (116-193) | the server replaces it | Server process | |
| the idle timer `IDLE_STOP_MS` (23-24, 124-131) | the memory rule moves into the server | TranscriptionService | |
| `MISSING_MESSAGE`, `PREPARING_MESSAGE`, `WARMING_MESSAGE`, `KEEPING_MESSAGE` (27-31) | new statuses | Provider messages (the Product Team's copy) | |
| 1.0.0's `getSettings` output | the View | C-5 | the page is redesigned |
| `ExtensionsManager.vue:60`'s unconditional panel | REQ-019 | `dictatesOn` | |
| The "about 2 GB" Remove text (both languages) | wrong for an endpoint | the Product Team's text | |
| Dead code in the touched runtime files | to be checked by implementation with the project's unused-code check | | none found by reading |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut Replacement |
| --- | --- | --- | --- |
| Read a missing `provider` as built-in | 1.0.0 settings lack it | Rejected | Carry-over writes it (C-7) |
| Keep the stdin worker as a second transport in Voice Input | 1.0.0's path | Rejected | one transport: HTTP |
| A node change passing part error codes through | better phone toasts | Rejected | messages (F-5); the phone's generic text is approved (REQ-007) |
| Make `serve` decode WAV itself to drop `ffmpeg` | FU-001 | Rejected here | `serve-http` decodes; `serve` unchanged (add-only) |

## Concrete Examples / Shape Guidance

| Topic | Good | Bad / Avoided | Why |
| --- | --- | --- | --- |
| Status for an endpoint | `status` returns the kept check, and starts a new one when it is older than 30 s (awaited, ≤ 3 s) | a check per `status` call, or none | N-1 is read often; the node's bound is 5 s |
| Sharing | `{kind:"built-in", sharing:{port, apiKey}}` | `allowOtherComputers: true, apiKey: null` | an impossible state cannot be stored |
| Errors | `throw new Error("The transcription server refused the key.")` and status Not ready | `throw Object.assign(new Error(…), {code:"NODE_UNREACHABLE"})` | the node ignores codes; the phone would blame its own connection |
| Backends | `transcribe_pcm16(pcm, language)` fed by the server's `wave` decode | monkeypatching `mlx_whisper.audio.load_audio` (the prototype did this) | the prototype is throwaway; the backend owns its library |

## UI For The Product Team (consistent at SR-004)

**Current result: revision 3**, Approved (design commit `e5445b76`, `personal` head `e96a787f`, 43 visual references); it supersedes the brief and the revision 1 and 2 notes below.

**Result:** `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/voice-input-providers-853/ui-ux-spec.md` (Approved; visual references `…/visual-references/` VIS-001 to VIS-030; design repository branch `personal`, design commit `eaeb08f82f`, ticket closed at `02336c304b`), found consistent at SR-004. Its "Design needs" 1 to 7 are settled in the contract (C-4's table, C-5's View and `setProvider` rules), the requirements (UC-001, REQ-011, REQ-019) and the web owners above. The page translates `status.reason.code`; a code it does not know shows `message`.

The brief as sent (kept for the record):
- **Voice Input's own page** (`voice-input/ui/index.html`). It talks only to C-5 through the page bridge; it cannot reach the network (contract §5). It must show:
  - where recordings go: the provider choice, with "this computer" unavailable (with the reason) where `builtIn.available` is false;
  - the endpoint's address, key (write-only, with Show, which uses `revealApiKey`) and model, with the note that services usually need a model name (F-3);
  - the status with its reason: Ready, Getting ready with progress, Not ready with the cause;
  - for this computer: what was downloaded and kept (`prepared`); sharing ("Allow other computers", off by default) with the addresses, the key with Show/Copy, and New key with its consequence (other computers must enter the new key);
  - the language (as today).
- **AutoByteus texts:**
  - the card description (C-6, both languages);
  - the Remove text for Voice Input (`extensions.remove.text.voice-input`, both languages), true for both providers;
  - any Voice Input status messages the page shows.
- **REQ-019's rule** is fixed by the design. The Product Team may say how the desktop's own card introduces the microphone panel.
- **Constraints:**
  - the key is never shown without the owner asking;
  - a phone never sees this page;
  - no change to the phone app;
  - English and Chinese, like every page.

## Change / Refactor Sequence

1. **Runtime 0.4.0 on `release/0.4`:**
   - move the backends to `speech_backends.py` and add the PCM entry; `serve` unchanged (its tests green);
   - add `transcription_service.py`, `transcription_server.py` and the `serve-http` command;
   - add the bundle files, tests and docs;
   - build-only CI on the branch push (runtime `DESIGN.md` DC-002).
2. **Voice Input 2.0.0, in the extensions worktree:**
   - write the sections in the order Settings → Server files → Server process → Transcription client → Provider → Carry-over → contract object;
   - pin runtime 0.4.0; for development, use the manifest override pointing at the branch build;
   - the page, from the Product Team's design;
   - tests.
3. **AutoByteus web:** `entryId`, `dictatesOn`, the condition, the texts, the component test.
4. **Docs:** `extensions.md`, the extensions README, the runtime docs.
5. **Release: a beta, requested by the founder (REQ-021, SR-008, 2026-12-16)**, by the delivery engineer per `RELEASE.md`, in this order:
   1. runtime `v0.4.0`;
   2. Voice Input package `voice-input-v2.0.0`;
   3. the AutoByteus **beta** carrying the web rule and texts, together with the updated iOS privacy policy (REQ-017; 852 has merged into `personal`, so the policy text changes on this branch);
      The version is chosen from the current tags and Apple's version state, not the default next-beta suggestion: the 1.5.18 line is closed on iOS and `v1.5.19-beta.1` is published, so expect `v1.5.19-beta.2` or later (DEC-015; the helper fix is 865). The chosen version goes into the release evidence.
   4. last, the catalog entry, which is what makes providers available to every node.

   The catalog is last because it is what changes where recordings can go.

## Key Tradeoffs

- **No node change vs better phone error texts.** Chosen: no node change. Phone failures show the generic text; the settings show the cause.
- **The server listens itself (a network program) vs relaying through the node's peer surface.** Chosen: direct HTTP with a key (the founder's direction; SR-001 superseded). Simpler and standard; the key and "off by default" carry the security.
- **One server module in Voice Input (forced) vs a build step.** Chosen: one module.
- **Idle release in the server vs stopping the process.** Chosen: release. Other computers keep reaching it, and the memory rule is kept.
- **Keep files when switching to an endpoint vs delete them.** Chosen: keep. Switching back needs no download; Remove frees them. The page shows what is kept (Product Team).

## Risks

- **ASM-001 (container to Mac) and ASM-002 (Python in a container image).** API/E2E proves them; a failure is a Design Impact.
- **The founder's Mac carry-over.** AC-012 runs it on a copied test install, never his data.
- **Exposure.** A shared server is reachable on every interface of the computer while on; the key guards it. Over plain http on a LAN, the key and audio are visible to the LAN; the URL rule limits plain http to private ranges, and Tailscale encrypts.
- **The privacy policy.** 852 has merged into `personal`; this ticket updates the policy on its branch after merging `personal`, and the catalog waits for the published policy.
- **The 0.4.0 requirements must equal 0.3.2's.** If a library needs a change, FU-002 becomes this ticket's prerequisite.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001: install on the Docker node; endpoint saved; key wrong; unreachable; public http | Pass | |
| UC-002: phone on the Docker node → endpoint (Mac) → text; each cause → phone toast and desktop message; nothing inserted | Fixed | Codes failed against `extension-manager.ts:218-223` (F-5). Changed to messages, plus status Not ready for unreachable and key-refused. |
| UC-003: choose this computer on darwin-arm64; preparation progress; start fails (port in use); unsupported platform refused | Pass | |
| UC-004: sharing on → addresses and key; off → loopback only, port and key forgotten | Fixed | Separate `port`, `allowOtherComputers` and `apiKey` fields allowed impossible states; now `sharing`. |
| UC-005: Mac asleep → Docker status within 3 s Not ready → N-1 false; restored → Ready at the next stale check | Pass | |
| UC-006: 1.0.0 Update; interrupted after step 1 → 1.0.0 still dictates; repeated Update completes | Fixed | The draft moved `runtime/` to `server/`, which would rebuild `.venv` and break 1.0.0 on interruption. Changed to unpack in place. |
| UC-007, UC-008: desktop and phone on the Mac node → this computer's server | Pass | |
| UC-009: change language, endpoint fields, provider; saved and applied to the next dictation | Pass | |
| UC-010, UC-012: OpenAI and a local server; model missing → the service's message | Pass | |
| UC-011: beta.3 sees the 2.0.0 Update; until then 1.0.0 dictates | Pass | |
| UC-013: New key → old key refused | Pass | |
| UC-014: Docker node's Extensions page in a desktop window → no microphone panel | Fixed | A new use case found in design (REQ-019). |
| UC-015: 30 minutes idle → memory released; next dictation works | Fixed | 1.0.0 stopped its worker; with sharing, the server must keep listening. Moved into TranscriptionService. |
| A killed node | Fixed | The server would orphan (F-6). It now exits when stdin closes (S15). |
| Off while this computer is preparing (ARCH-REV-001 MP-001) | Fixed (SR-005) | The bring-up continued and started a server after Off. Now: `stop` advances the token, kills the `prepare` tree and resolves within 4.5 s; no server starts; status after On restarts the bring-up from the last finished step. |
| Remove while preparing (MP-001) | Fixed (SR-005) | The node's `fs.rm` could race a writing child. Now `stop` settles only after every child exited, before the node's `fs.rm`. |
| Switch to an endpoint while downloading (MP-002) | Fixed (SR-005) | The old bring-up started this computer's server. Now `setProvider` cancels it first; the endpoint check starts after the cancel settles; the files stay for a later switch back. |
| Save the endpoint again while it is checking (MP-003) | Fixed (SR-005) | An earlier check's result could overwrite the later save's status. Now the second save advances the token and aborts the first check; only the current token's result is kept. |
| Update while preparing (MP-004) | Fixed (SR-005) | The old instance kept writing the new instance's folder. Now the node's `unload` calls `stop`, which settles all work before the new `install` runs; C-7's steps tolerate the half-finished preparation (DS-010). |
| Try again or choosing this computer again while it is starting or listening (ARCH-REV-002 MP-006) | Fixed (SR-005) | The work token advanced on every `setProvider`, which would kill a starting server, and the end report was checked against an undefined "life token". Now that call changes nothing while preparing, starting or listening (C-5); the work token advances only for new work; a listening server has its own server-life token, so a later crash is still restarted or shown as `server-stopped`. |
| A node killed while preparing, then started again (ARCH-REV-002 residual; ARCH-REV-003 MP-007) | Fixed (SR-005) | First fix (a lock file naming a process group to kill) could kill an unrelated program once the id was reused (AR-004). Now the guard holds an OS file lock for the whole `prepare` and ends itself when its stdin closes; a second bring-up waits for the lock with status `preparing`, then repeats the steps. Nothing is killed by a recorded id. |
| The server ends after `listening` (MP-005) | Fixed (SR-005) | No status row existed. Now one automatic restart per 10 minutes, else C-4 `server-stopped` with Try again; a stop Voice Input asked for is not reported as an end. |
| Overlap check | Pass | settled in two passes |
| Dependencies | Fixed | the runtime cycle (server ↔ worker); backends moved out |
| Change inventory | Pass | every file in the area listed |

## Guidance For Implementation

- **Reproduction to start from:** none (new behavior). The prototypes in `contract-validation/` show the shapes; do not copy them.
- **Test data:** synthesized speech only (`say` on macOS, or recorded fixtures in the repositories); never the founder's data, nodes or Docker VM.
- **Keys:** for tests against a real service, only through the test vault (`AUTOBYTEUS_TEST_VAULT`), never `.env` or the environment.
- **Developing Voice Input against an unreleased runtime:** `AUTOBYTEUS_VOICE_INPUT_MANIFEST_URL`.
- **Load:** follow the founder's load rule on this Mac: one heavy run at a time.
- **SR-007 copy change (DEC-014), overriding the UI spec's size wording:** every shown size says "up to 1.8 GB" instead of "about 1.8 GB":
  - catalog and `extension.json` description: "Dictate instead of typing, with built-in transcription (up to 1.8 GB, downloaded once) or another server." / "用说话代替打字。可使用内置转写（需一次性下载，最多约 1.8 GB）或其他服务器。";
  - Built-in's line: "AutoByteus Transcription Server. Downloads up to 1.8 GB once." / "AutoByteus 转写服务器。需一次性下载，最多约 1.8 GB。";
  - C-4 `preparing`: "Downloading the transcription server and speech model, up to 1.8 GB. This happens once and takes a few minutes." / page Chinese "正在下载转写服务器和语音模型，最多约 1.8 GB。仅需一次，需要几分钟。".
- **From ARCH-REV-004 (residual risks for implementation):**
  - `msvcrt.locking` gives up after about 10 s, so on win32 the guard waits in its own loop (retry until it gets the lock, or until stdin closes).
  - The launcher runs the environment bootstrap (`pip`) only inside the guard for `prepare`, never before it; `serve` and `serve-http` keep today's order.
  - Still standing from round 1: the URL rule resolves names only at save time; mode 0600 has no effect on win32 (the AppData folder's permissions apply); the Extensions page's 4 s poll; older nodes show the older texts.
