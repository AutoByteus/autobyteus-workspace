# AutoByteus Agent Memory Design

## 1. Purpose And Authority Boundaries

Native memory separates three authorities:

- **WorkingContext** contains the finalized provider-neutral messages used for
  the next parent request, including zero or one compacted-memory region.
- **Raw traces** and their archives retain original activity evidence.
- **Readable presentation** derives bounded model/human-facing copies without
  rewriting canonical evidence.

A native compaction now produces one validated Markdown summary body. Current
continuation authority is `working_context_snapshot.json`, not a lineage head.
The retired compactor's item files (`episodic.jsonl`, `semantic.jsonl`) and the
lineage file are historical data: retired, unread and kept on disk. This library
has no code for the retired items; normal compaction and restore neither consult
nor append these files.
There is no new manifest, compaction pointer, or compatibility strategy branch.
External Codex/Claude provider sessions remain their own continuation authority.

## 2. Direct Compression Boundary

```ts
interface CompressionStrategy {
  compress(content: string): Promise<string>;
}
```

`PendingCompactionExecutor` captures the live baseline, plans a detached message
window, and builds the transcript input **before** asking `CompactionSummarizer`
for the summary once.
`CompactionContentBuilder` renders the selected natural conversation, including
any prior compacted-memory region and new settled raw-backed units. Its plain
START/END target-history separators enclose the renderer's XML history boundary.
Private reasoning and backend call IDs are omitted; settled tool interactions
retain readable names, arguments and result/error facts. Renderer boundary
imitations are escaped.

Derived input copies normalize CR/CRLF, remove non-useful C0 controls except
newline/tab, replace lone UTF-16 surrogates, and preserve valid pairs and
multilingual text. Surrogate-safe head/tail omission never mutates stored raw
facts. Literal U+FFFD and valid emoji are not globally forbidden. A completed
input-construction failure is typed `input_construction_failure` before any
summary generation; it is not a reason to sanitize canonical history.

Compaction always summarizes on the **agent's own model**. `CompactionSummarizer`
(`src/memory/compaction/compaction-summarizer.ts`) owns summary production and talks
only to a `ConversationSummaryPort` (`conversation-summary-port.ts`) that the agent
loop implements (`LlmPhaseSummaryPort` in `src/agent/loop/`); memory never holds the
LLM, the tools or the notifier, and there is no compaction-model setting.

- **Per model.** The cached request is used only when the agent's model selects it
  (`LLMModel.compactionSummaryMode === 'cached_conversation'`, from the catalog:
  the Anthropic and DeepSeek models).
  The port answers `usesCachedSummary()`; memory and agent code name no provider.
  Every other model (and every dynamic or custom model) goes straight to the
  transcript request with its full attempt budget.
- **Cached summary request first.** The agent's own conversation request for the
  compaction baseline — same LLM and settings, same tools, same leading system run,
  same sanitized messages in the same order (built with the shared
  `conversation-request.ts` arguments), sent with `promptCacheScope: 'conversation'`
  — plus one appended user message, `COMPACTION_SUMMARY_INSTRUCTION`. It is written
  to the agent in second person: its context is nearly full, the earlier conversation
  is about to be replaced by a note it writes to itself now, and it will continue from
  that note and the recent messages only (files it wrote stay on disk). It covers the
  conversation from the first user message without restating the system instructions,
  asks the agent to review the whole conversation as a careful reviewer, gives one line
  of guidance per heading (requests received with who said them and their status,
  unverified points and open conflicts, one line per file written with its state,
  evidence for anything called done), asks for full paths and values (commit hashes and
  IDs included), each point once, nothing invented and no names or paths it did not see,
  keeps earlier decisions that still apply and every open doubt, tells the agent that
  the request itself is not part of its work (so it is not recorded), and forbids tool
  calls or continuing the task in that reply (instruction v5). It
  requests the same nine-heading block as `COMPACTION_SUMMARY_PROMPT` (v6), which stays
  the transcript fallback prompt. Both texts are copied verbatim from the approved
  ticket supplement and hash-pinned in `compaction-summary-prompt.test.ts`. The provider reads nearly the whole history from its
  prompt cache. The
  summary covers the whole conversation while the planned recent tail is still kept
  word for word. Up to **two** attempts; skipped when the request plus the model's
  output reservation would not fit the input budget.
- **Summary output limit (REQ-009, SR-010).** Both summary requests use the agent's own
  output limit `R` unless `R` is known and below 16,384. Then the ceiling is
  `L = max(R, min(16,384, model maximum if known, floor(context / 4) if known))`, and each
  request passes `LLMInvocationOptions.maxOutputTokens = max(R, min(L, context − E −
  safety margin))`, where `E` is the estimate of exactly what that request sends (the same
  estimate its input check uses); with an unknown context it passes `L`. Both paths
  accept inputs with the agent's own input budget, so an accepted request always leaves
  room for at least `R` and input plus output stays within `context − margin`. An unknown
  or high limit is unchanged. The agent's own requests and the cached prefix are
  unaffected (the output limit is outside the prompt prefix).
- **Transcript fallback.** Otherwise, or after two cached attempts without a valid
  summary (tool calls, a task answer, invalid format, provider error), the agent's
  own LLM receives `COMPACTION_SUMMARY_PROMPT` as system plus the prepared transcript
  as the user message, without tools or caching (every adapter, Gemini included, takes
  the system prompt from the request's leading SYSTEM messages): up to **three** attempts with
  abortable 1s/2s backoffs. Provider capacity is checked before dispatch.
- Every attempt is exactly one provider call (`single_attempt` transport); its
  execution metadata names it `compaction_<operationId>_<attempt>` (`invocationId`).
  The agent's LLM is never cleaned up by compaction.
- Each attempt's usage is reported to the agent run as a token-usage event
  (`ingestion_kind: 'autobyteus_compaction'`, `llm_call_id:
  <executionTurnId>:compaction:<operationId>:<attempt>`, latest prompt null), so the
  Token Meter includes compaction cost with its cache reads and writes.
- Before compaction, `LLMRequestAssembler` (and `LlmPhase` before the after-final
  compaction) binds retained provider reasoning to the current request prefix, so
  the cached request never replays reasoning bound to a changed prefix; it binds
  again after compaction.
- Abort ends the operation rather than authorizing another attempt; known
  incomplete output, provider errors and invalid summary content do not become
  accepted memory; it returns only the validated, untagged summary body.

The parser accepts exactly one `<compaction_summary>...</compaction_summary>`
block (ignoring exterior prose) or, when the reply has neither marker, the whole
reply as the body (a valid unwrapped summary is accepted; one marker only, two
blocks, out-of-order markers, text before the first heading or a code fence still
fail). Tool-call and `incomplete` replies are rejected before parsing. The body
requires these exact `##` headings in order:

1. Task and constraints
2. Requests and instructions received
3. Decisions and findings
4. Unverified points and open conflicts
5. Files created or changed
6. Completed work
7. Current state
8. Open work and next steps
9. Essential references

Both paths share this one contract (`COMPACTION_SUMMARY_HEADINGS`) and one parser.
Stored summaries are never re-parsed, so older six-heading summaries need no reader.

The body starts with the first heading. Each section must contain specific
bullets, or record that it is empty with a first line starting `(none)` or `(none`
plus a space or dash (an explanation may follow, e.g. `(none) — read-only
investigation`); duplicate/missing/reordered headings or envelope markers
inside the body fail validation. There is no six-array JSON schema, corrective
child run, numeric word/bullet quota or prompt-level target-summary budget.
Provider output caps and final WorkingContext fit checks still apply. Structural
acceptance does not guarantee model factual fidelity or future continuation.

The former structured-JSON strategy, registry/resolver, category normalization,
child-agent runner and built-in Memory Compactor synchronization are removed
from this path. Old `AUTOBYTEUS_COMPACTION_STRATEGY` and compactor-agent selector
values are inert; old on-disk agent configuration is not imported. The server's
startup migration `20261118_remove_retired_built_in_agents` deletes the retired
built-in Memory Compactor's installed definition; its runs stay.

## 3. Composition, Planning And Thresholds

`MemoryCompactionConfiguration` has closed `disabled` and `enabled` variants.
Enabled composition carries one `CompactionPolicy` and a strategy factory with
execution control; disabled has neither. Direct core construction defaults to
disabled. The server composes native runs with the direct strategy. The generic
LLM path always resolves request capacity; disabled runs skip automatic
compaction, not provider capacity checks. No special compactor child exists.

### Operating Premise: Compaction Keeps Every Request Inside The Budget

- Compaction runs before every model request of a native turn (Request
  Boundary below), and the trigger fires while about 20 % of the input budget is
  still free. For a 1M-token Claude model the trigger is 697,395 tokens against
  an input budget of 871,744: about 174,000 tokens of room.
- Between two requests one step is added: a model reply, or a tool call and its
  result. A step is small next to that room. `read_file`, for example, reads a
  large file in parts with `start_line`/`end_line` and tells the model where to
  continue.
- So, when compaction works, no request reaches the provider's limit, and
  `cannot_fit` does not occur in normal use. A provider "too long" refusal (8.2)
  or a `cannot_fit` end means compaction did not run or did not succeed: treat
  it as a compaction bug to find and fix, not as a case to design new handling
  for. autobyteus-90 fixed two such bugs: compaction never ran inside a long
  turn, and the size estimate counted about half of the provider's count.
- The size-refusal recovery (8.2) and the `cannot_fit` end stay only as last
  safety nets. They are not normal paths, and designs do not build features
  around them.

### Trigger-Aligned Planning Budget

Every observed request records the latest planning budget, and a pending
operation is planned from the latest budget when it runs (a user-authorized
retry re-plans from the budget of its time). For an effective input budget `B`
and trigger threshold `T`, planning derives:

```text
quality retention cap = floor(0.35 * B)
trigger headroom       = max(256, ceil(0.10 * T))
post-compaction target = max(0, min(quality retention cap, T - trigger headroom))
replacement reserve   = min(8192, max(1024, floor(0.20 * target)))
```

Estimates are calibrated by the latest observation. The request overhead is the
tool-schema estimate of the observed request; the calibration scale is
`max(1, (observed − overhead) / observed message estimate)`, and an image counts
1,600 tokens. One estimate serves the threshold, the planner, acceptance and the
summary-request fit (`message-budget-strategy.ts`).

The message budget accounts for required leading system messages, a complete
protected final tool-protocol group, the request overhead and the
replacement-memory reserve before retaining the newest complete natural units
that fit. When those mandatory costs reach the input budget, planning fails
with `cannot_fit`: no compaction can make the next request fit, and the turn
ends with an error naming the required and available tokens. When they reach
only the target, the plan keeps no recent unit (`no_recent`) and acceptance
checks the input budget instead of the target. Planning fails with
`no_compactable_prefix` when no settled raw-backed prefix remains.

One summary request must itself fit the input budget. Its transcript capacity is
the input budget minus the summary prompt and transcript frame
(`TRANSCRIPT_FRAME_TEXT`) and the replacement-memory reserve. When the selected
prefix does not fit it, the plan summarizes the oldest units that fit and keeps
the rest as recent units (`partial`); the turn's next boundary continues from
the smaller history. When not even the oldest unit fits, planning fails with
`cannot_fit`, and the message names that unit ("the call and result of tool
'X'", "a user message", ...) and its size. The target and reserve choose how much history to keep, not a limit
on the summary. With recent messages (`normal` or `partial`), acceptance requires
only a smaller calibrated context for the size check. `compaction_no_progress`
reports both sizes. Without recent messages (`no_recent`), the finalized context
plus overhead must fit the input budget.

### Request Boundary

Compaction runs at the request boundary: before every model request of a native
turn, the first one and every tool continuation. `LlmPhase` settles the request
prefix, then the compaction step projects the next request (its tool schemas
plus the calibrated estimate of the stored context, the turn's input and the
inputs waiting in the turn's intake); a projection at or above the
input budget requests a hard-input-cap compaction, and a pending operation runs.
A Stop interrupts the step at once, even while a summary request has not
answered; the attempt is released and the operation stays pending. Then, in one
section a Stop does not cut (it takes effect when the stream starts), the
boundary takes the waiting inputs, processes each through the input pipeline,
appends the turn's input and the taken inputs, in order, and assembles the
request. A compaction summary therefore always precedes the inputs taken at the
same boundary.

### Input Offered To A Running Turn

`Agent.appendToActiveTurn(turnId, message)` offers one input to the running turn
(`TurnInputIntake`, one per turn). An offer is `pending` until the next request
boundary takes it, then `taken` or `refused`, exactly once:

- `taken`: memory recorded the input's user raw trace while the boundary
  processed it. It is part of the turn's history from then on and is never
  replayed, even when the turn then fails or is stopped.
- `refused`: `turn_not_active` (no running turn, or another one),
  `turn_ended` (the turn ended or was stopped before taking it, or memory did not
  record it) or `runtime_stopped`. A refused input was never recorded or sent;
  the server starts the next turn with it.

Only inputs whose trace was recorded are appended to the request, so a refused
input is never sent. Each input's raw trace ids are kept against its own
`UserMessageReceivedEvent`.

### Actual-Observation Threshold Episode

Trigger decisions use the provider-normalized prompt tokens observed for a
completed LLM request. Missing usage or an explicitly missing prompt-token count
logs a skipped observation and does not mutate threshold state; numeric zero is
a genuine below-threshold observation.

After one accepted compaction, the process-local threshold episode waits for an
actual prompt observation below the same threshold before rearming. The first
above-or-equal observation emits one inadequate-reduction diagnostic and moves
the episode into suppression; later above-or-equal observations remain
suppressed instead of requesting repeated successful compactions. A below-
threshold observation rearms the gate, a changed budget key starts a new
episode, and hard-input-cap pressure may request compaction regardless of the
proactive suppression state. An existing pending operation always takes
precedence. After a failed proactive attempt the next automatic attempt waits
until the observed prompt grows by `ceil(0.10 * T)` over the failed attempt's
observation, or for the hard input cap. This episode is runtime state and
resets when the agent runtime is restarted; it is not a persisted memory
contract.

## 4. Failure, Held Input And Retry Permission

A pending operation receives one automatic execution. What an exhausted failure
does depends on whether the turn can go on without it:

- before a request whose projection still fits the input budget, and after a
  final answer: the turn continues (`LLM_COMPACTION_FAILED` or
  `LLM_IMMEDIATE_COMPACTION_FAILED` diagnostic), the operation is cleared and no
  block exists; the next automatic attempt waits for growth (section 3). The failure text says the agent continues with full history and gives the next measured prompt threshold (or the next request if already at the cap). Invalid summary attempts log the failed check, never the reply;
- before a request that cannot be sent without compaction: the turn is held.
  The block names its `heldTurnId` and a failure epoch and shows
  `Compaction failed — send a message to retry`;
- `cannot_fit`: the turn ends with an error; nothing waits.

For a held turn, a later accepted **user-origin** message supplies one permit
for that exact operation/epoch, only while that turn is still the active turn.
Agent/system messages, queued input accepted before failure, and
stale/duplicate permits are not retry authority. There is no background loop.
Accepted input A remains held with its identity, text and attachments; it has
not been dispatched to the parent. A user message B accepted after the failure
permits retry. Success resumes A before B, once each, with no resend required.
Further failure keeps the block and advances the epoch; it does not turn queued
B into future retry credit. Existing consumed reads, tool results and follow-up
work must not be replayed. When the held turn ends (Stop, error), its block and
operation are dropped.

This is live in-memory queue ownership, not durable same-ID workflow replay or
a promise to resume held input across backend restart. Standalone, Team and Org
adapters project the same recovery facts; stream loss is not input authority.

### Accepted Input Identity In New Native History

Native user-input ingestion records the original accepted input's optional
`message_id` and `dedupe_key`, together with sender and attachment facts. The
path is `MemoryIngestInputProcessor` → `MemoryManager.ingestUserMessage` →
`buildNativeUserMessageTrace` → `RawTraceItem`. These keys are presentation
correlation facts, not raw trace IDs, turn IDs, retry permits or a durable queue.
Only nonblank strings are retained; surrounding whitespace is trimmed, while
case and interior characters are preserved. Other trace kinds do not acquire
user-input identity fields.

The ordinary raw codec preserves those known optional fields. Older keyless
rows remain readable and unknown: do not infer keys from text, time, position,
raw IDs or hashes. This is correct **future writing and reading**, with no
migration, backfill, old-live-input retrofit or startup gate. Same-turn recovery
does not ingest held input a second time. Live pending state can therefore join
new saved history after a renderer reload on the same native instance; a backend
restart still does not promise recovery of the in-memory queue.

## 5. Accepted Replacement And Commit Point

A successful replacement summarizes the prior compacted region plus a nonempty
selected settled raw prefix, then retains the planned recent units. Framework
validation checks required leading system messages, media, provenance,
complete tool protocol, zero/one compacted-memory region and final fit. The
strategy neither assigns persistent output IDs nor writes storage.

Publication is owned by `MemoryManager` and `AcceptedCompactionCommitter`:

1. Recheck operation/attempt identity and baseline fingerprint; copy and validate
   the finalized context and serialize the complete snapshot.
2. Prepare/copy and validate the selected raw archive while active evidence is
   still intact; collect retained raw IDs and check cancellation.
3. Atomically replace `working_context_snapshot.json` — the durable commit point.
4. Install the already-owned context, clear the pending operation and set the
   threshold episode without intervening validation, I/O or caller callbacks.
5. Prune prepared active raw records afterwards. Prune failure is diagnostic:
   active duplicates may remain, but committed success is not reclassified.

Failure before snapshot replacement does not publish a new live context or
summary. Prepared archive evidence can remain; no deletion of active evidence
is required before the commit point. Completed/failed/stopped observations are
terminal-latched; late output after cancellation cannot reopen or commit the
operation. This is per-file atomic replacement, **not** multi-file transaction,
whole-machine-power-loss durability, or a universal shutdown guarantee.

## 6. Versionless Snapshot And Restore

New snapshots write exactly:

```json
{ "agent_id": "...", "messages": [] }
```

The normal reader projects current known fields. Obsolete root `schema_version`
and extra root fields have no admission meaning; current identity, message
shapes, provenance, media and tool facts remain mandatory. A historic payload is
not admitted merely because its root version is ignored. Zero or one compacted
region is validated without opening category or lineage files.

Explicit existing-run restore requires a snapshot. Bootstrap decodes the safe
current shape and identity, installs it, puts the run's current system prompt
into it, runs ordinary active-raw tool-protocol repair, then fully validates and
saves the repaired current snapshot. It does not invoke compaction or regenerate
a summary merely to reopen a run.

The restored context works by the agent's current instructions, as the Codex
and Claude runtimes rebuild theirs on resume: the leading system message's
content becomes the current processed system prompt (its provenance kept), or a
system message with it goes first when the snapshot has none
(`MemoryManager.replaceWorkingContextSystemMessage`). An empty current prompt
keeps the stored message. An agent updated since the run was stored therefore
answers by its new prompt; its conversation memory is unchanged.

For each unmatched native tool call, `(turn_id, tool_call_id)` is the durable
identity. A matching committed active-raw result is reused. Otherwise ordinary
repair appends one canonical interrupted result and reconstructs its provider-
safe message. Repeated repair converges; an abandoned tool is not assumed to
have succeeded. Archived raw history is not replayed as new conversation work.
New-run initialization remains a separate path.

Turn ids are `turn_NNNN`, numbered by the run's `TurnTracker`. A `MemoryManager`
built over a run's stored memory (a restore) continues after the highest stored
`turn_NNNN` in its complete raw-trace corpus, archived segments included
(`TurnTracker.continuingAfter`); a new run starts at `turn_0001`. So a turn id
names one turn of a run across any number of restores, which replay turn
groups, stream buffers and the web's segment identity rely on (autobyteus-526).
Runs restored before this keep the duplicate ids already stored.

A tool called through tool search (`call_tool`; see
`tool_schema_and_configuration.md` §4.8) has two records. The raw `tool_call`
trace holds the real tool: `tool_name`, `tool_args` and `called_through`
(`"call_tool"`). The working context keeps the call as the model made it, a
`call_tool` call with `{name, arguments}` and a result named `call_tool`, which
providers replay. Repair answers the working-context call under its own name and
writes its raw recovery trace under the real tool. A raw trace without
`called_through` (a direct call, or any run written before tool search) is read
as it always was.

Every memory JSONL file (active raw traces, archive segments) is read with one
line rule, `src/memory/store/jsonl-log-file.ts`,
working on byte offsets, never on decoded strings:

- Zero bytes and whitespace at the start or end of a line, and lines made only
  of them, are absent. After a power loss a file can keep its new size without
  its data; that removes nothing from any record.
- A line holding a zero byte between other bytes lost real bytes (or joins two
  records) and is never a complete record.
- The damaged end is everything after the last complete record's line when the
  last non-empty line is not a complete record. Any other damaged line is an
  integrity error, `JsonlLogDamagedError` ("line N of <file> is damaged"), and
  is never repaired; relaxing root-version handling does not relax raw facts.

`RunMemoryFileStore` cuts a damaged end (`repairJsonlDamagedEnd`: truncate to
the last complete record's bytes, add a missing final `\n`, log one warning with
file, bytes removed and records kept, never content) when it reads a file for
use, and before its first append to each file path per store instance. That
append check (`jsonlLogEndsCleanly`) scans at most the file's last 64 KiB with
the same rule and falls back to the full repair when the end is not proven
clean, so a torn last line whose `\n` did reach the disk is also cut. Archive
segments are read with the rule but never cut (sealed files are not
rewritten). Whole-file replacements of the active log, archive segments, the
manifest and the snapshots go through `replaceFileDurably` (temp write, file
sync, rename, folder sync). Individual appends are not synced.

The same rule has a backward scan (`scanJsonlRecordsFromEnd`, exposed by `RunMemoryFileStore` as
`scanActiveRawTracesFromEnd` and `scanCompleteArchiveSegmentFromEnd`): read-only, in 64 KiB chunks from the end,
visiting complete records last first until the visitor stops it; a line split across a chunk edge is joined before
it is parsed, a damaged end is skipped as `readLastJsonlRecord` does, and damage before it ends the scan. A reader that
needs only a file's newest facts (the server's failed-turn reader) uses it instead of reading the whole file.

A failed turn is a raw trace of type `turn_failure` (`src/memory/turn-failure-trace.ts`; autobyteus-83): the error
message as content, plus `error_code`, `error_kind`, `runtime_kind` and `llm_model_identifier` that only this trace
type carries. The server's memory recorder writes it after the turn's own records, and a later usage-limit
classification appends a second record of the same turn. The native request builder never reads it: a working-context
message comes from inputs and answers, not from raw trace types.

Provider-native assistant-turn metadata (`provider_native_assistant_turn`, for
example Anthropic's ordered text/thinking/redacted-thinking/`tool_use` blocks)
remains private working context. Memory stores it as an opaque provider-tagged
value after the provider's policy validated it against the executable tool calls
(`nativeTurnMetadata` in `src/llm/provider-native/`); memory code contains no
provider-specific rules. The native history is append-only between compactions:
earlier turns, including their signed reasoning, are replayed unchanged across
tool continuations and new independent turns so provider prompt caches read the
whole previous history. Text-only replies are stored without a native turn.

Reasoning that a provider binds to the request prefix is removed only when the
request would otherwise be rejected. `LLMRequestAssembler` computes a digest of
the leading system run and the exact tool schemas it will send, after compaction
and before the request recovery checkpoint, and calls
`MemoryManager.bindRetainedReasoningToRequestPrefix(digest)`. When the digest
differs from the previous request of this in-memory agent (a tool definition or
the leading system prompt changed, for example after a Settings or tool-schema
reload), or on the first request after the agent was created or restored (the
digest is not persisted), all prefix-bound reasoning is removed once through
`messageWithoutPrefixBoundReasoning` and the stripped context is persisted before
the checkpoint, so a failed request cannot restore it. Otherwise nothing is
rewritten. The digest cannot see a change to earlier history, which the provider
also detects; the history therefore keeps the bytes of its media (below), and a
provider's refusal of reasoning that no longer matches its history is recovered
once by removing all of it on request (`discardPrefixBoundReasoning`; §8.3).
The guard also runs on tool continuations. Compaction runs at every
request boundary, tool continuations included; accepted client-authored compaction removes
stale prefix-bound reasoning and validates protocol. Outward events must not
project private metadata. This does not add a root snapshot version; stored
snapshots keep the same key and value shape.

**Media of the history.** A message's `image_urls`, `audio_urls` and `video_urls` are
media sources the readers resolve at every request: a local path, a `data:` URI
or an `http(s)` URL. A local file can change after the model saw it (a computer-use
agent saves each screenshot to the same path), and a path read again would send
different bytes for an earlier message, which breaks the provider's binding of the
reasoning that follows it (Anthropic) and silently rewrites what the model saw on
every provider. The history therefore keeps the bytes: when
`MemoryManagerWorkingContextController.append` takes a message into the history it
asks `WorkingContextSnapshotStore.pinMedia` for a copy of each local media file and
the message names the copy, before the finalizer can merge the message into a
previous one. The copy is `working_context_media/<sha256><extension>` in the run's
working-context folder, beside `working_context_snapshot.json` (`<base>/agents/<agentId>/`,
or the run's own folder with an explicit memory dir). The name is the SHA-256 of the
bytes and the file's own media extension in lower case, so identical content is stored
once, the media type the readers derive from the extension stays right, and an existing
file is never rewritten (it is written to a temporary file and renamed, so a name
always names a complete file). The message holds the copy's absolute path: no reader
changes, and the stored shape keeps its meaning (a source to read).

What is pinned is what the readers read from disk, by the readers' own test
(`isValidMediaPath`: a media extension and an existing regular file), at most the
25 MB inline limit and readable. Everything else keeps its string as given: `data:` and
`http(s)` sources, a file over the limit or unreadable (the sanitizer treats them as
today), a source already in the run's media folder. Each media list keeps its length and
order, which the request recovery's removal of an input's media by constituent index
relies on. Media the selected model cannot take is pinned too and left out of each
request as before: the history is model-neutral. A failure to write a pinned file
throws, as a failed snapshot write does.

`WorkingContextSnapshotStore.write(agentId, payload, mediaInUse)` is the only writer of
the snapshot. After the snapshot is committed it removes every file of the media
folder that no media string of the written context names, so a run keeps media only
while its history refers to it: a rollback that drops an input's media, and a compaction
commit that replaces the messages that showed it, are both snapshot writes. Both
live writers (`MemoryManagerWorkingContextController.persist` and
`AcceptedCompactionCommitter.commit`) pass `mediaSourcesOf(messages)`; the
argument is required, so a new writer cannot skip it. A string names a pinned file by
name (its last two segments are `working_context_media/<file name>`), whatever
folder it carries before them, so moving a run's folder never deletes its bytes. A
failed removal is logged and retried by the next write; it never fails the snapshot
write. The folder is removed with the run and is never exported by Memory Sync.

Histories written before pinning keep their original paths: they load unchanged and are
not pinned on load (the bytes the model first saw are gone), and the removal touches only
the media folder. A migration that moves run folders must rewrite media strings that
name the run's own media folder (old folder prefix to new); until then those images are
omitted per request with the readers' existing "invalid" diagnostic.

## 7. Files And Frozen Historical Migration

Current native writes use `working_context_snapshot.json`, the `working_context_media/`
folder beside it (the history's pinned media, §6), active raw traces,
`raw_traces_manifest.json` and immutable `raw_traces_<index>.jsonl` archives.
The retired `episodic.jsonl` and `semantic.jsonl` and the historical
`compaction_lineage.jsonl` are not current write/restore dependencies: nothing
reads or writes them, and existing files stay on disk as historical data.
There is no new migration for the direct summary/versionless-writer cutover.

The already-registered server migration
`20260731_migrate_native_working_context_snapshots_v5` remains a historical
converter with a **frozen migration-owned** codec, independent of the relaxed
runtime reader. Exact native location/identity classification, missing-snapshot
no-op and nonempty-lineage byte-preservation eligibility remain unchanged.
Absent/empty-lineage historical v1/v3/v4/strict-v5 inputs use same-location active
raw backing; unsupported/unsourced/old-compacted/incomplete units are omitted,
and the frozen candidate is validated before replacement and obsolete category/
manifest cleanup. Raw evidence and lineage are not rewritten by conversion.

Before that conversion, an exact current versionless successor shape with the
correct identity is preserved **whole-location byte-for-byte**, including valid
pending tool intents, partial result batches and raw-ahead recovery states. This
is a frozen shape guard, not request-ready full validation; normal bootstrap owns
repair. Invalid versionless-current data fails per item without falling through
to historical conversion-to-empty. Migration warnings/failures remain recorded
and retryable while startup continues. Do not reset a successful migration ledger
or invent another historical reader to force the cutover.

## 8. LLM Request Recovery Boundary

`MemoryManager` exposes the named LLM request recovery API. After the request
boundary's compaction step (section 3), the `LLMRequestAssembler` captures the
stable post-compaction checkpoint immediately before request-specific context
mutation and returns it in `RequestPackage`:

1. an assembly failure after capture restores locally;
2. a provider/stream failure restores through `LlmPhase`; and
3. normal final output, real Tool ingestion, and supported retained interruption
   release the exact captured checkpoint without restore.

The request's accepted inputs (the turn's input and the inputs taken at that
boundary) are appended and recorded before the checkpoint, which locates them
(`acceptedInputs`: message index and composed-user constituents, since the
finalizer merges adjacent user messages). A restore keeps them as text: by
default it drops their image, audio and video (`acceptedInputMedia: 'drop'`,
`accepted-input-media.ts`), so a call that failed on its media is not sent with
it again; only that input's media ranges are removed from a merged message. A
size refusal restores with `'keep'`. A Stop commits the request and keeps
everything.

The recovery snapshot is limited to active working context and compaction
state. Restore persists the recovered working-context snapshot and appends a
correlated `llm_request_recovery` raw trace with the request id, reason, and
source event. Raw traces and tool facts committed before the request remain
durable. An accepted compaction is never rolled back. Every returned checkpoint
settles exactly once; recovery returns one diagnostic and does not retry or
select a fallback model.

### 8.1 Output-Limit Recovery And Terminal Finish Errors

`LlmPhase` acts on the response's terminal `LlmResponseFinish` (see
`llm_module_design.md` §4.4):

- **`content_filter`.** This throws a coded error, `LLM_RESPONSE_REFUSED`,
  that names the provider reason. The error goes through the normal rollback and
  error-notification path. No tool runs and no recovery is attempted.
- **`context_window_exceeded`.** A size refusal (section 8.2).
- **`output_limit`.** The response is settled, not rolled back, in this order:
  1. release the request checkpoint;
  2. ingest one plain assistant message with the partial text only, with no
     reasoning and no native turn. Nothing is ingested when there is no text;
  3. `finalizeOutputLimited` (text ends normally; open tool calls are discarded
     and never run);
  4. end the reasoning segment;
  5. emit the usage notification;
  6. evaluate the compaction threshold (no `after_final_response` processing);
  7. return an `output_limited` outcome with the discarded tool names and the
     output limit.

  A truncated response is never stored or replayed as a native provider turn.

`AgentTurnRunner` owns the retry policy (`src/agent/loop/output-limit-recovery.ts`).
It counts consecutive `output_limited` outcomes and resets the count after any
other outcome. Up to `MAX_OUTPUT_LIMIT_RECOVERIES = 3` times in a row, it calls
`MemoryManager.appendOutputLimitRecoveryNote({ turnId, content })` and then
starts a same-turn recovery continuation with no new user input. The note
comes in three variants:

- a discarded tool call: names the tool and the limit and asks for smaller
  pieces;
- kept text: resume directly, with no apology or recap;
- nothing kept: answer again from the start in smaller pieces.

The note is recorded as an `output_limit_recovery` raw trace
(`src/memory/output-limit-recovery-trace.ts`, source event
`OutputLimitRecovery`). It is also recorded as a USER working-context message
linked to that trace through `rawTraceIds` (composed-user provenance), before
the next request's checkpoint. The model sees the note; history replay does
not project this trace type, so users never see it. On the fourth consecutive
cut, the turn ends with an `LLM_OUTPUT_LIMIT_EXHAUSTED` error notification. Its
message names the limit and suggests smaller pieces. The turn completes through
the same final/isError sequence as other errors, and the error is not ingested
into memory. Snapshots stay versionless: the new trace type and note are
additive, and existing snapshots are unchanged.

### 8.2 Provider Size Refusal

`classifyContextLengthRefusal` (`src/llm/errors/context-length-refusal.ts`)
recognizes a provider's "request too long" error (Anthropic, Gemini, OpenAI and
OpenAI-compatible wordings and codes, including nested error messages) and the
`context_window_exceeded` finish, reading the prompt and limit token counts when
given. `LlmPhase` restores the request keeping its media, records the refusal as
an observation and requests a hard-input-cap compaction, then returns
`size_refused`. The observed size is the refused prompt's count, else the limit
plus one, else the context window plus one, and never less than the latest
calibration projects for that request. `AgentTurnRunner` sends the request again
once: the next boundary compacts first. When no compaction can be requested
(compaction is off, or the model's context window is unknown, so there is no
token budget), the same request would be refused again: the turn ends at once.
A second refusal in a row ends the turn the same way. Both ends carry
`LLM_CONTEXT_WINDOW_EXCEEDED` and a message naming the sizes when known; a tool
step in between resets the count.

### 8.3 Provider Reasoning Refusal

`isPrefixBoundReasoningRefusal` (`src/llm/errors/prefix-bound-reasoning-refusal.ts`)
recognizes a provider's refusal of a request because kept reasoning it replays no
longer matches the history before it: Anthropic's 400 "Invalid `signature` in `thinking`
block. The block is bound to a different conversation", also for `redacted_thinking` and
for a changed `tools` list. It reads the error's texts only
(`providerErrorTexts`, shared with the size classifier), so it also matches a provider
error nested in a wrapper. The digest guard of §6 cannot see every such change, and
without a recovery every later request of the run, Continue included, is refused the
same way until the run is restored.

`LlmPhase.settleFailed` handles it after the size refusal and before the generic error
path, and only while the call is not yet settled: it restores the request keeping its
media (the media did not cause the refusal), which records the rollback as an
`llm_request_recovery` trace with source `LlmPhase.reasoningRefused` for every reasoning
refusal the phase handles, whether or not reasoning is then removed (a failed turn can
carry that trace beside its error). It then asks the memory manager to
discard all prefix-bound reasoning (`MemoryManager.discardPrefixBoundReasoning`, persisted
like the digest strip). When some was removed it abandons the call's
output and returns `reasoning_refused`: no error event is emitted. `AgentTurnRunner`
sends again in the same turn with the inputs already in the context, and the resend carries
no kept reasoning. When none was left to remove, the same request would be refused
again: the refusal takes the generic error path and the turn ends with the provider's
message, as every other provider error does. There is no counter: a resend is only
requested after removing reasoning, and only a successful call brings more, so the
loop is bounded by the data. The outcome contract (`LlmPhaseOutcome`) lives in
`src/agent/loop/llm-phase-outcome.ts`.

## 9. Shared Readable Value And Tool Policy

`ReadableValueRenderer` and `CondensedToolCallRenderer` are core-owned,
consumer-neutral presentation policies. They provide deterministic
serialization, secret/backend-field redaction, and explicit head/tail omission
with an omitted-character count. `ProviderSafeCompactionText` owns the shared
derived-copy Unicode invariant and surrogate-safe slice/end-truncation
boundaries. The policy never mutates the canonical input value.

Native compaction and generated Work Evidence reuse this value/tool body policy
but keep separate sources and envelopes:

- compaction renders selected WorkingContext units with its smaller bound,
  target-agent separators, and XML boundary; and
- Work Evidence renders canonical raw-backed historical events with timestamps,
  Markdown files/manifests, and a 20,000-character per-value bound.

Work Evidence is derived and regenerable. Native compaction never reads its
Markdown or manifest as model input or provenance evidence.

## 10. Raw Traces, Event Monitor, And External Runtimes

An agent-to-agent delivery (`input_origin: inter_agent_delivery`) is recorded
as an ordinary `user` raw trace plus its sender: `MemoryIngestInputProcessor`
passes `resolveInterAgentSenderId(metadata)` (the input's `sender_agent_id`) to
`MemoryManager.ingestUserMessage`, which stores it as the trace's `sender_id`.
Every other input records no sender. Replay uses it to show the delivery as
"From <Sender>:" instead of a user message; traces recorded before this field
keep the user presentation (see the server `run_history.md`).

A **platform input preface** combines a platform notice with the next input in
one dispatch. The server uses it for skill update notices. Such an input carries
the generic metadata tag
`platform_input_preface { content, sender_id, original_content, notice_id }`
(`agent/message/platform-input-preface-metadata.ts`; `readPlatformInputPreface`
validates it; a message stored before `notice_id` reads `noticeId: null`). The core holds no feature knowledge about it.

- **Traces.** `MemoryIngestInputProcessor` writes two traces through
  `MemoryManager.appendRawTrace`: a `system_task_notification` raw trace with
  the preface `content`, `sender_id` and `notice_id` as its `message_id` (the
  notice's one id, the same as on its published notice; autobyteus-526), then the `user` trace with
  `original_content` (attachments unchanged). A notice-only input
  (`original_content: null`) writes only the system trace.
- **Shown preface** (autobyteus-83 REQ-011). When the preface has `recordAsNotice: false` (the notice is not its own row; today
  the runtime hand-over) and the input has content, the notice text is kept on the input's own trace as the optional `preface`
  (`RawTraceItem.preface`, serialized as `preface`, only on `user` and `system_task_notification` traces; a trace without it reads
  as before): `prefaceShownWithInput` is the one rule for the native and the external-runtime writers. Nothing is migrated.
- **Turn linkage.** Both trace IDs are recorded on the `AgentTurn`
  (`recordInputRawTraceIds`). `llm-phase` passes them to
  `LLMRequestAssembler.prepareRequest` as explicit `rawTraceIds`. They are not
  recomputed by content match, because the combined content would not match.
- **Working context.** The working-context user entry keeps the **combined**
  content, which is what the model actually saw.
- **Untagged inputs** are handled exactly as before.

Raw traces remain original activity evidence. Successful native compaction may
move selected settled records from active storage to one completed archive
without changing their identity/content.

The exact AutoByteus-owned instruction string supplied to a runtime is recorded
as a run-scoped `system_instruction` raw trace. Its persisted schema is closed
to exactly `id`, `ts`, `trace_type: "system_instruction"`, `content`, and
`source_event: "SYSTEM_INSTRUCTIONS_SUPPLIED"`; it deliberately has no
`turn_id` or `seq`. Native capture happens only after the final prompt has been
successfully configured, including the terminal configured-skills catalog.
Server adapters apply the same storage contract to the exact Claude SDK
`options.systemPrompt` and Codex thread `baseInstructions` handoff strings.
Provider-owned hidden or subsequently effective context is not observable and
must not be reconstructed or labeled as captured.

`recordSystemInstructionSupply(...)` compares the new content with the latest
valid active system-instruction row. Exact equality reuses that row without a
new write or live fact; changed content appends a new row. This is active-file
folding, not a historical backfill, retry ledger, or definition lookup. Existing
runs remain directly readable: absence means the instructions were not
recorded, and malformed system-instruction rows are omitted rather than coerced
into turn traces.

Event Monitor and normal active-history paging remain active-raw views; archived
records are accessed only by evidence projection or explicit inspection paths.
System-instruction rows participate in physical rotation with the active raw
evidence preceding a native compaction boundary, but they are never selected as
turn-scoped compaction input. Once rotated, they honestly disappear from normal
Activity hydration; explicit raw-trace archive inspection remains available.
Event Monitor conversation/count/cursor policy excludes the run-scoped row,
while Activity may render it inside the same bounded active-file horizon.

Codex and Claude use server raw-trace-only memory recording. They share the
native raw-trace and rotation primitives but do not construct, load, or persist
an AutoByteus `WorkingContext` snapshot and do not execute AutoByteus direct
working-context compaction. Provider thread/session state remains the
continuation authority. Provider/session compaction boundaries can append
provenance markers and rotate raw traces; they do not run native
compression, write compaction output, resolve or inject AutoByteus compacted
memory, or change provider session state. The server owns the
metadata-classified, best-effort startup cleanup for pre-cutover external
snapshot copies. A separate exact-native startup migration converts eligible
absent/empty-lineage snapshots to strict v5 without making external snapshots or
imported corpora native continuation state.

## 11. Runtime Settings And Provider Boundaries

| Setting | Meaning |
| --- | --- |
| `AUTOBYTEUS_COMPACTION_TRIGGER_RATIO` | Optional post-response threshold ratio override. |
| `AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE` | Optional effective context budget override. |
| `AUTOBYTEUS_COMPACTION_DEBUG_LOGS` | Detailed diagnostics. |

There is no compaction-model setting: compaction always uses the agent's own model
and LLM settings, because a different model or configuration can never read the
agent's prompt cache. A value saved earlier under the removed
`AUTOBYTEUS_COMPACTION_MODEL_SETTINGS` key is inert (not read; listed only as a
deletable custom setting). The active-context token override has an explicit public
numeric-setting exception to server credential-name protection; the remaining
credential checks stay in force. Compaction never mutates the agent's LLM instance,
tools, conversation state or retry policy.

See [server memory ownership](../../autobyteus-server-ts/docs/modules/agent_memory.md),
[settings](../../autobyteus-web/docs/settings.md#server-settings-working-context-compaction)
and [frontend recovery/activity](../../autobyteus-web/docs/agent_execution_architecture.md#run-level-compaction-activity).

## 12. Key Source Owners

- `src/memory/compaction/compaction-summarizer.ts`
- `src/memory/compaction/conversation-summary-port.ts`
- `src/agent/loop/llm-phase-summary-port.ts`
- `src/agent/loop/conversation-request.ts`
- `src/memory/compaction/compaction-content-builder.ts`
- `src/memory/compaction/compaction-summary-prompt.ts`
- `src/memory/compaction/compaction-summary-parser.ts`
- `src/memory/compaction/pending-compaction-executor.ts`
- `src/memory/compaction/accepted-compaction-builder.ts`
- `src/memory/compaction/accepted-compaction-committer.ts`
- `src/memory/memory-manager-compaction-coordinator.ts`
- `src/agent/compaction/compaction-recovery-controller.ts`
- `src/memory/working-context-snapshot-serializer.ts`
- `src/memory/restore/working-context-snapshot-bootstrapper.ts`
- `src/memory/presentation/unicode-safe-text.ts`

The server enables compaction with the policy only
(`createEnabledMemoryCompactionConfiguration(new CompactionPolicy())`); startup
conversion and its ledger remain in `src/app-data-migrations/` there, including the released native
snapshot v5 shapes and converter (`frozen/autobyteus-ts/memory/migration/`), which moved out of this library.
