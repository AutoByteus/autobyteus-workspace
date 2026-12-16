# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-009
- Package identifier: `anthropic-many-image-limit`
- Request / ticket: Project Task autobyteus-127 (project_f34a9537-07d7-449a-b78f-16368f1aa619)
- Requested by: `/project_task_manager` (run `project_task_manager_2f41a1df4e464bf2aa8970327d9d7ad0`), for the founder
- Requirements owner: Solution Designer (software engineering team run `software_engineering_team_551d8257f3a343f384d36b593db7c8b8`)
- Date: 2026-12-16
- Approved by and reference: Solution Designer within the direction (user informed). The Task says "Decide the design yourselves"; no decision below needs the user (DEC-001..DEC-009 are decided; the release, DEC-009, is the founder's own request of 2026-12-16). Reference: my conversation message of 2026-12-16 announcing the SR-001 approval.
- Exact approved requirements baseline / solution revision: this document at SR-004 (SR-004: UC-013/REQ-011/AC-013/DEC-012 after ARCH-REV-001 AR-001, approved by the Solution Designer within the direction, user informed; SR-002: the founder confirmed shrink only; SR-003: UC-012/REQ-010/AC-012 and the 64 MP bound, approved by the Solution Designer within the direction, user informed in my conversation 2026-12-16)
- Behavior-defining supplements and their approved versions: none

## Problem And Desired Outcome

- Problem: the native runtime sends every image of a run's history to Claude at its original size, on every request. Anthropic refuses a request with more than 20 images if any image is larger than 3000 px on a side ("many-image requests"), any request with an image over 8000 px, and any image over 10 MB as base64. Such an image never leaves the history, so once a run crosses the line every later request (Continue, a new message, a restart, the compaction summary) is the same refused request: the run is stuck for good.
- Affected actors: the founder's Marketing Team (`marketing_content_creator` on `claude-sonnet-5-5`) and any native-runtime agent on Claude that collects images: attachments, `read_file` of images, images returned by tools, messages taken in mid-turn or from other agents.
- Desired outcome: no request to Claude is refused because of an image's size, however many images the history holds; the stored history and what the user sees keep the original images; a run already stuck this way continues after the upgrade.
- Observable definition of success: the reproduction (`probes/stuck-run-probe.ts`, red on the base: `evidence/stuck-run-probe-base-red.json`) is accepted by Claude on the fix; a scripted test is red before and green after; a copy of a stuck history continues; verified on a built server with a real Claude request.

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Founder (run owner) | Long agent runs with many pictures finish real work | Runs never stop for good on an image's size; Continue works | His run and its content are not touched |
| Native-runtime agent on Claude | See the images it took in | Sees each image at the model's own full resolution | — |
| Anthropic API | Enforces per-image limits | Every image within them | Limits from the vision docs and the probes |
| Other providers on the native runtime | Their own limits | Requests unchanged | autobyteus-68 lesson |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | System | A native-runtime agent on a Claude model whose history holds more than 20 images, at least one larger than 3000 px on a side (any source: attachment, `read_file`, tool result, in-turn or inter-agent input) | The next request → Claude accepts it → the turn goes on | An image that cannot be read for reduction is left out of that request with today's "invalid" diagnostic (UC-008) | Changed | 400 `image_dimensions_too_large` on every request (Reproduced: S1) | Each image larger than the send limits is sent as a reduced copy; the request is accepted | Supported Normal Scenario: the founder's run; long agent runs that read photos and screenshots |
| UC-002 | System | A Claude request whose history holds one image over 8000 px, or over 10 MB as base64 (a file of about 7.6–25 MB), whatever the image count | The request → accepted | As UC-001 | Changed | 400 on every request (Measured: probe cases E, G) | Reduced copy; accepted | Supported Normal Scenario: phone photos, design exports and screenshots are such files; the 25 MB inline cap admits them |
| UC-003 | User | The founder presses Continue (or sends a message, or the server restarts) on a run that failed this way before the upgrade | After the upgrade the request reaches Claude and is accepted; the run continues | — | Changed | Same 400 (Reproduced: S1 Continue, S2 restore + Continue) | Continue works, with or without a restart in between | Supported: the founder's run; Task "a run already in this state must continue after the fix (Continue works)" |
| UC-004 | System | Compaction of such a history on a Claude model (the cached-summary request) | The summary request is accepted; compaction completes | — | Changed | The same 400 (Read: `llm-phase-summary-port.ts:104` uses the same path) | Same reduction as UC-001 | Supported Normal Scenario: long runs compact |
| UC-005 | System | Images within the send limits on Claude (the common case: screenshots ≤ 2576 px) | Sent exactly as today | — | Passing through | Sent as is (Measured: cases B, C, D) | Same as current | Supported Normal Scenario |
| UC-006 | System | The first request after the upgrade on a run whose oversized images were already sent at full size earlier (while it had ≤ 20 images), with kept thinking after them | The reduced copy changes an earlier message once; if Anthropic refuses the kept thinking, autobyteus-102's recovery strips it once and resends in the same turn | A second binding refusal ends the turn as today (102) | Passing through (102 UC-002 applies) | 102 REQ-003 | Same as current | Supported: R-001 |
| UC-007 | System | Native runtime on other providers (OpenAI, Gemini, Mistral, Ollama, LM Studio, DeepSeek, …) with images | Same requests as today | — | Passing through | No dimension handling | Same as current | Supported Normal Scenario |
| UC-008 | System | An image whose size is over the send limits but which cannot be decoded for reduction (damaged, a format the reducer cannot read, or larger than 64 megapixels: such an image always has a side over 8000 px, so Claude refuses it today) | Left out of that request with today's "invalid" diagnostic; the rest of the request is sent | — | Changed | Sent and refused on every request | Left out of the request, as today's invalid images are | Supported Explicit Edge Scenario: the provider refuses an oversized image anyway; omitting it is today's rule for an image that cannot be sent |
| UC-009 | System | autobyteus-102's intake copy, restore after a restart, the rollback that drops a failed request's input media, the size-refusal compaction (DS-005), the kept-reasoning binding recovery, a runtime switch | Same as current | — | Passing through | 102, 90 behavior | Same as current | Supported |
| UC-010 | User | The user opens the conversation or the file of an image the agent took in | Sees the original image | — | Passing through | Original | Same as current | Supported |
| UC-011 | System | Images over 25 MB, or of a kind the model does not accept | Today's diagnostics and omission | — | Passing through | `media-input-sanitizer.ts` | Same as current | Supported |
| UC-012 | System | A Claude request whose history holds an image whose name or source states another format than its bytes (a JPEG saved as `.png`, a PNG named `.jpg`; any image not from a local path is labelled JPEG today) | The image is labelled with the format its bytes have; the request is accepted | Bytes that are not JPEG, PNG, GIF or WebP: left out with the "invalid" diagnostic (UC-013) | Changed (found in design, SR-003) | 400 "The image was specified using the image/png media type, but the image appears to be a image/jpeg image" on every request (Measured: `probes/mislabel-probe.ts`, both directions) | Labelled from the bytes | Supported Normal Scenario: agents save downloaded images under whatever name the URL had; the Task's class "every request fails because of an image the provider refuses" |
| UC-013 | System | A Claude request whose history holds an "image" whose bytes are not a JPEG, PNG, GIF or WebP at all (an HTML error page an agent saved under a `.jpg` name and took in with `read_file`; any bytes whose header cannot be read) | Left out of the request with the "invalid" diagnostic; the rest is sent and accepted | — | Changed (found in architecture review, SR-004) | 400 "Could not process image" (`media_processing_failed`) on every request (Measured: `evidence/unreadable-image-probe-base.json`) | Left out, as UC-008 | Supported Explicit Edge Scenario: failed downloads saved under image names; `read_file` checks only the extension and that the file is not empty |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| A request refused for its total size (Anthropic 128 MB) because the history holds very many large images | Unclear | Not observed; a request-level budget needs its own policy (which images to shrink or leave out). The reduction here makes images smaller, which lowers the total | FU-001 with magnitudes |
| Anthropic lowers its many-image limit below 2576 px in future | Unclear | Not documented; 2576 is the models' own native resolution, so a lower limit would make the models see less than they can. The provider's error would show it at once | A new Task if it happens |
| Images on the Claude Agent SDK or Codex runtimes | Technically Possible but Unsupported (here) | Their histories are sent by the provider's own client, not by our renderer | — |
| A Claude image whose header is readable and within the limits but whose data is damaged or truncated | Out of scope (evidence) | Claude accepts it (Measured: `evidence/unreadable-image-probe-base.json`, a truncated 4032 × 3024 JPEG and a damaged 400 × 300 JPEG both accepted); proving every image fully decodable would decode every image on every request | Sent unchanged, as today |

## Scope Guardrail (Mandatory)

### In Scope

UC-001, UC-002, UC-003, UC-004, UC-008, UC-012, UC-013; keeping UC-005, UC-006, UC-007, UC-009, UC-010, UC-011 unchanged. Correcting project rule-file or doc sentences this change makes wrong (founder, 2026-12-07).

### Out Of Scope

- The total request size (FU-001) and other providers' limits (FU-002).
- autobyteus-83 (turn-failure card), autobyteus-44 (runtime switch reliability), autobyteus-92, autobyteus-113.
- The Claude Agent SDK and Codex runtimes.
- Changing what `read_file` or attachments accept at intake.
- Using or changing the founder's live run.

### Non-Goals

- Reducing images for cost or speed beyond the send limits.
- Automatic compaction or any other reaction to an image-size refusal (the founder, 2026-12-16; FU-003 if the problem comes back).
- Rewriting stored histories (they stay as they are; only the request copy is reduced).
- A stable release (DEC-009: a beta only).

### Preserved Behavior Boundary

UC-005, UC-006, UC-007, UC-009, UC-010, UC-011; append-only history and prompt caching (anthropic-prompt-caching ticket); 102's pinned media; DS-005.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up. It is not a required design correction, unless it is a prerequisite.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Every image in a request the native runtime sends to a Claude model (the agent's requests and the compaction summary request) is within the send limits: at most 2576 px on its longer side and at most 5 MB as base64. An image over a limit is sent as a reduced copy that keeps its aspect ratio, is as large as the limits allow (the byte limit may reduce it further), and is in a format Claude accepts. | UC-001, UC-002, UC-004 | Must | The cause; the provider's own remedy | Measured: 21 images with one at 2576 px accepted (case D); 3001 px refused (case A) | DEC-001, DEC-002, DEC-003 |
| REQ-002 | An image within the send limits is sent exactly as today, byte for byte. | UC-005 | Must | No change for the common case; prompt cache and kept thinking stay valid | N/A | DEC-002 |
| REQ-003 | The run's stored history, its pinned media, the workspace files and what the conversation shows keep the original image; only the request copy is reduced. A later request to another model or provider starts again from the original. | UC-010, UC-007 | Must | The history is model-neutral (102 REQ-002); the user's files are theirs | N/A | DEC-004 |
| REQ-004 | The same image is reduced to the same bytes on every request of the run, also after a server restart. | UC-001, UC-003 | Must | A changing copy would restart the prompt cache and break kept thinking on every request | Design to show (deterministic encoder) | DEC-005 |
| REQ-005 | A run that failed with an image-size refusal before the upgrade continues on Continue, a new message or after a restart, with no manual repair. On its first request after the upgrade at most one automatic resend (102's kept-reasoning recovery) and one prompt-cache restart happen. | UC-003, UC-006 | Must | The founder's run | REQ-001 + 102 REQ-003 | Task step 3 |
| REQ-006 | An image over the send limits that cannot be decoded for reduction is left out of that request with the existing "invalid" diagnostic; the rest of the request is sent. | UC-008 | Must | It would be refused anyway; leaving it in would keep the run stuck | N/A | DEC-006 |
| REQ-007 | Requests to other providers are unchanged. | UC-007 | Must | Their limits differ; no refusal of this kind is documented for them | Web (investigation notes) | DEC-007 |
| REQ-008 | UC-009, UC-010 and UC-011 behave as today. | UC-009..UC-011 | Must | autobyteus-68 lesson | N/A | Task step 4 |
| REQ-009 | The reduction works on every platform the server ships on (Desktop macOS and Linux, Docker x64 and arm64, Android Termux). | UC-001..UC-004 | Must | A server that cannot load the fix on one platform would fail there | Design to show | DEC-008 |
| REQ-011 | An image in a request to a Claude model whose bytes are not recognisable as JPEG, PNG, GIF or WebP is left out of that request with the existing "invalid" diagnostic; the rest of the request is sent. A within-limit image whose header is recognisable is sent unchanged even if its data is damaged (Claude accepts it). | UC-013 | Must | Claude refuses it on every request (measured) | `evidence/unreadable-image-probe-base.json` | DEC-012 |
| REQ-012 | This ticket's change ships in the next unused beta release, cut per RELEASE.md after the merge to `origin/personal`. | — | Must | The founder's request | RELEASE.md | DEC-009 |
| REQ-010 | Every image in a request to a Claude model carries the media type its bytes have (JPEG, PNG, GIF or WebP), whatever its file name or source says; the bytes of a within-limit image stay unchanged (REQ-002). | UC-012 | Must | Same class as REQ-001: the provider refuses the request on every retry | Measured: `probes/mislabel-probe.ts` | DEC-010 |

## Acceptance Criteria

| AC ID | Requirement IDs | Use-Case IDs | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | A history with more than 20 images, several larger than 3000 px | Every outbound image is ≤ 2576 px on its longer side and ≤ 5 MB base64, aspect ratio kept (±1 px); a real Claude request is accepted | — | Unit test with a fake SDK (red on the base, green after); `probes/stuck-run-probe.ts` S1 on the fix: both requests accepted |
| AC-002 | REQ-001 | UC-002 | One image 8001 px wide; one image of 11.6 MB base64 (noise) | Both sent reduced; real requests accepted | — | Unit tests; `probes/provider-rule-probe.ts` cases E and G through the fixed product path |
| AC-003 | REQ-002, REQ-004 | UC-005, UC-001 | Images within limits; an oversized image in two consecutive requests and after a restore | Within-limit images byte-identical to the base; the reduced copy identical across both requests and after the restore; live: the second request reads the cached prefix past the reduced image (`cache_read_input_tokens` > 0 covering it) | — | Unit tests; live probe reading usage |
| AC-004 | REQ-005 | UC-003 | A COPY of a stuck history (built on the base: S1's memory folder); the fix | Restore + Continue: accepted (no 400). On built servers: a stuck run created on a scratch node built from the base, its memory folder copied to a scratch node built from the fix, Continue in the UI or API: accepted, the run continues | — | `stuck-run-probe.ts` with `AB_ONLY_CONTINUE=1` on a copy; API/E2E on built scratch servers with the test vault |
| AC-005 | REQ-005 | UC-006 | A history where kept thinking follows an oversized image that was sent at full size before (≤ 20 images then), now > 20 images on the fix | The first request is accepted, or the binding refusal is recovered once in the same turn and the turn continues | A second binding refusal: as 102 | Live probe with thinking on (`claude-sonnet-5-5`, adaptive) |
| AC-006 | REQ-001 | UC-004 | Compaction's cached-summary request over a history with > 20 images, some oversized | Its outbound images are within the limits | — | Unit test on the summary port with a fake LLM |
| AC-007 | REQ-003 | UC-010 | After requests with reduced images | The snapshot's `image_urls` and the pinned files are unchanged (same paths, same sha256); nothing new in `working_context_media` | — | Unit test |
| AC-008 | REQ-006 | UC-008 | An oversized image whose data cannot be decoded (a valid header with damaged data) | Left out of the request; one "invalid" diagnostic; the request is sent | — | Unit test |
| AC-009 | REQ-007, REQ-008 | UC-007, UC-009, UC-011 | Existing suites: media sanitizer, request assembler, compaction, request recovery, restore, runtime switch, other providers' renderers; one live non-Anthropic image request with an image > 3000 px | Pass unchanged; the non-Anthropic request carries the original bytes | — | The suites TESTING.md names; one live OpenAI (or Gemini) request |
| AC-010 | REQ-009 | UC-001 | The built server package | The reduction runs in the built server on this host; the dependency adds no platform-specific native binary, or each shipped platform's build is shown to load it | — | Built server check; package contents |
| AC-013 | REQ-011 | UC-013 | A Claude request whose history holds an HTML page named `.jpg`, and a within-limit JPEG with damaged data | The HTML "image" is left out with one "invalid" diagnostic and the request is accepted; the damaged JPEG is sent with its bytes unchanged | — | Unit test; `probes/mislabel-probe.ts` through the fixed product path |
| AC-014 | REQ-012 | — | The ticket merged on `origin/personal` | The next unused beta version is tagged and published per RELEASE.md, carrying the merge commit; its release checks pass | — | Delivery's release report (version, tag, artifacts, checks) |
| AC-012 | REQ-010 | UC-012 | A JPEG named `.png`, a PNG named `.jpg`, a PNG given as an http(s) URL or a data URI | Each is sent with its bytes' media type; a real Claude request with the first two is accepted | Bytes Claude does not accept: omitted with one "invalid" diagnostic | Unit tests; `probes/mislabel-probe.ts` through the fixed product path |
| AC-011 | REQ-001, REQ-005 | UC-001, UC-003 | A built server on a scratch node, native agent on `claude-sonnet-5-5`, a long history with more than 20 images, several larger than 3000 px | A real Claude request is accepted; the agent answers | — | API/E2E with the test vault (Task "Done when") |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. N/A — not applicable for all Product design fields. The conversation keeps showing the original images (UC-010); the model is not told that an image was reduced, because the provider reduces it to the same resolution itself (DEC-002).

## Quality And Non-Functional Requirements

| Quality ID | Related Requirement / AC IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-001, REQ-004 | Performance | A given image is reduced at most once per server process; a request whose oversized images were already reduced adds under 50 ms for them; the first reduction of a 12-megapixel photo takes under 3 s on this host | Long runs: every request resends every image | Measured in implementation (timings in the handoff) |
| QR-002 | REQ-001 | Reliability | Memory held for reduced copies is bounded (a cap, not one entry per image forever) | Long runs, many runs per server | Unit test / review |
| QR-003 | REQ-009 | Compatibility | No new platform-specific native binary, or proof per shipped platform | All server platforms | AC-010 |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`. Stored histories, pinned media and workspace files are read, never changed.
- Must be preserved: every stored history as it is.
- Acceptable: the first request after the upgrade on a run with already-sent oversized images restarts the prompt cache once and may drop kept reasoning once (102's recovery).
- Privacy: no image leaves the node in a new way; reduced copies are not written into the run's folder.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Anthropic image limits | > 20 images: ≤ 3000 px per side; ≤ 8000 px; ≤ 10 MB base64 (5 MB on Bedrock); native resolution 2576 px long edge / 4784 visual tokens | Vision docs (2026-12-16); probe cases A–H | The 3000 may change; 2576 keeps a margin |
| Anthropic kept thinking | An edited earlier image invalidates later kept thinking once | claude-api skill; 102 | Recovered by 102 REQ-003 |

## Supplemental Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- |
| `probes/provider-rule-probe.ts`, `probes/stuck-run-probe.ts`, `probes/synthetic-png.ts`, `evidence/*-base*.json` | Measurement, reproduction and recovery check | AC-001, AC-002, AC-004 | Complete | Evidence only |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | The founder's stuck run is the shape reproduced: > 20 images, ≥ 6 over 3000 px | Recovery by REQ-001/REQ-005 | The screenshots' error lists 6 paths and the many-image text; the provider applies it only above 20 images | Confirmed (from the error) |
| ASM-002 | Every model in our Anthropic catalog uses the 2576 px native tier | REQ-001's limit loses nothing the model would see | Catalog: opus-5-5, sonnet-5-5, haiku-5-5, sonnet-5, opus-5, fable-5, fable-5-1 (all "Claude 4.7 and later") | Confirmed (read) |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Prevent (reduce before sending) or react (on this refusal, fix the history and resend)? | The class must hold, and stuck runs must recover | (a) reduce every request's copy; (b) on `image_dimensions_too_large`, edit the history and resend; (c) both | The provider documents the remedy and the limits; (a) never sends a refused request, recovers stuck runs without any history edit, and covers compaction through the same path. (b) needs mapping provider message indices back to history messages (the renderer merges tool results) and edits the stored history. Recommend (a). The founder, 2026-12-16, in my conversation, after comparing with the Claude Agent SDK (which shrinks images and only suggests `/compact`): "let's just do the shrink. Do not do automatic compact … if we still experience problem in the future … our next ticket will do automatic compact" (FU-003) | Founder (2026-12-16), Solution Designer | Decided |
| DEC-002 | Which limit: the provider's refusal line (3000/8000) or the model's native resolution (2576)? Always, or only when the request has > 20 images? | Bytes must not depend on the image count, or the 21st image would change all earlier ones | Docs: the provider downscales anything over 2576 px / 4784 tokens anyway; case D accepted | 2576 px always: the model sees exactly what it would see anyway, the bytes never depend on the image count, and it keeps a margin under 3000. Images within it stay byte-identical (REQ-002) | Solution Designer | Decided |
| DEC-003 | Which byte limit? | 10 MB base64 on the Claude API, 5 MB on Bedrock | Case G refused at 11.6 MB; case H accepted at 9.6 MB | 5 MB base64: valid on every Claude platform, smaller requests; almost every image ≤ 2576 px is far below it (only dense, noisy PNGs exceed it and are re-encoded) | Solution Designer | Decided |
| DEC-004 | Reduce the stored copy (at intake) or only the request copy? What does the user see? | The history is model-neutral; the user's files are theirs | Intake reduction would lose detail for providers that use more, and would not fix histories already stored | Request copy only; the user sees the original; nothing in the run's folder changes | Solution Designer | Decided |
| DEC-005 | Stable bytes | Prompt cache and kept thinking | — | Same input → same output, also across restarts (deterministic encoding, no timestamps or randomness) | Solution Designer | Decided |
| DEC-006 | An oversized image that cannot be decoded | Otherwise still stuck | Today's rule for invalid images: omitted with a diagnostic | Leave it out of the request with the existing "invalid" diagnostic | Solution Designer | Decided |
| DEC-007 | Other providers | autobyteus-68: a correct change broke a neighbour | No per-image dimension refusal documented for OpenAI or Gemini; their total-size limits differ | Only Claude models declare send limits; other providers' requests are unchanged; their limits are FU-002 | Solution Designer | Decided |
| DEC-008 | Platforms | A server package that cannot load the reducer fails on that platform | Native image modules need per-platform binaries and signing (RELEASE.md); Termux is a target | The design chooses a reducer that runs everywhere the server runs, with evidence (AC-010) | Solution Designer | Decided |
| DEC-010 | An image whose name or source states another format than its bytes (found in design) | Measured: Claude refuses it on every request, the same stuck state; the Task asks to fix "the whole class" | (a) label from the bytes for Claude requests; (b) leave it (a separate Task) | (a): the reduction reads every image's header anyway, the fix is the media type on the request copy, and nothing else changes; within the Task's direction | Solution Designer | Decided (SR-003) |
| DEC-011 | How large an oversized image may be decoded for reduction (found in design) | A decoded image takes 4 bytes per pixel in memory | Every image over 64 megapixels has a side over 8000 px, so Claude refuses it today whatever the image count (case E) | Decode up to 64 MP (≈ 256 MB of pixels); above that the image is left out with the "invalid" diagnostic (UC-008), so the run is never stuck and memory stays bounded | Solution Designer | Decided (SR-003) |
| DEC-012 | An image whose bytes cannot be identified (ARCH-REV-001 AR-001: SR-003 said both "sent as today" and "left out") | Reachable, and Claude refuses it on every request (measured) | (a) omit with "invalid"; (b) send as today (stuck) | (a), consistent with UC-008 and the Task's class; a within-limit image with a readable header but damaged data is sent unchanged, because Claude accepts it (measured) and checking it would decode every image every request | Solution Designer | Decided (SR-004) |
| DEC-013 | Evidence for AC-009's live non-Anthropic request (API/E2E evidence request, `evidence/API-09.log`) | The test vault holds only the Anthropic key; no other key source is allowed | (a) obtain an OpenAI/Gemini key (credentials: needs the user); (b) a loopback OpenAI-compatible endpoint through `LLMFactory`'s endpoint option with the real OpenAI SDK and renderer, asserting the request's image payload equals the original (> 3000 px) bytes, sha256; (c) accept with no proof | (b). REQ-007's guarantee is that requests to other providers are unchanged; (b) proves exactly that on the real client path. Untested scope: a real provider's acceptance of that request, which this change does not alter (same bytes as on the base), so the risk is low and bounded; existing renderer, catalog and runtime-switch suites cover the rest. Option (a) not taken (needs a credential). Update 2026-12-16: the founder asked (via the API/E2E engineer) for a live OpenAI test with a key he enters himself in an editable test app; coordinated through `/project_task_manager` with the Mac-side agent (his Mac's test vault; the probe runs there). The Mac path was cancelled: the founder wanted the key in this container's own test vault; he imported it himself (CLI import into the existing vault, import file removed). Live run on Linux arm64, Node 22.23.5, commit a6870f526d: PASS, one request to `gpt-5.4-mini`, HTTP 200, the image sent byte for byte as the original (sha256 `ac9599f6…fd6e` on both sides) (`evidence/API-09A.log`). AC-009 is fully covered; no untested scope remains | Solution Designer; the founder (live test, key import) | Closed (SR-007): live evidence recorded |
| DEC-009 | Release | The Task: "NO release in this Task unless the founder asks for one in his conversation with you: if he does, the delivery engineer cuts the next unused beta per RELEASE.md" | — | The founder asked in my conversation, 2026-12-16: "This ticket needs to do a beta release, okay? Add this in the requirement." After the merge to `origin/personal`, the delivery engineer cuts the next unused beta per RELEASE.md and reports its version, tag and published artifacts; the manager is told the commit and that beta | Founder (2026-12-16) | Decided (SR-009) |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001, UC-002, UC-004 | AC-001, AC-002, AC-006, AC-011 | probes, evidence |
| REQ-002 | UC-005 | AC-003 | — |
| REQ-003 | UC-010, UC-007 | AC-007 | — |
| REQ-004 | UC-001, UC-003 | AC-003 | — |
| REQ-005 | UC-003, UC-006 | AC-004, AC-005, AC-011 | `stuck-run-probe.ts` |
| REQ-006 | UC-008 | AC-008 | — |
| REQ-007 | UC-007 | AC-009 | — |
| REQ-008 | UC-009..UC-011 | AC-009 | — |
| REQ-009 | UC-001..UC-004 | AC-010 | — |
| REQ-010 | UC-012 | AC-012 | `probes/mislabel-probe.ts` |
| REQ-011 | UC-013 | AC-013 | `evidence/unreadable-image-probe-base.json` |
| REQ-012 | — | AC-014 | Delivery's release report |

## Architecture Phase Input

- Approved use cases and paths: UC-001..UC-004 and UC-008 through the outbound copy built per request (`sanitizeMediaInputMessages`, called by the request assembler and the compaction summary port) and the Anthropic renderer.
- Constraints to preserve: stored history unchanged; within-limit images byte-identical; deterministic reduced bytes; other providers unchanged; every shipped platform.
- Deferred to architecture: where the limits are declared (model metadata), how the reduced copy reaches the renderer and its `media_type`, the image library, the per-process cache and its bound, decode memory bounds.
- Technical facts to verify: the library's determinism and speed on this host; the renderer's handling of non-path sources; 102's binding recovery on a history whose old image bytes changed.
- Known risks: R-001 (one-time cache restart / kept-reasoning recovery), R-002 (platforms).

## Readiness Check

### Content Ready For Approval

- Every use case, side paths and error outcomes included, is listed with its status, evidence-backed current behavior and desired behavior: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Each use case has a supported scenario basis with evidence, and rejected scenarios are recorded: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible, each decision with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: none

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Solution Designer within the direction; user informed 2026-12-16)
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: none
