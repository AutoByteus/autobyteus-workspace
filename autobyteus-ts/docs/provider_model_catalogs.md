# Provider Model Catalogs and Latest Model Support

This document records the long-lived ownership boundaries for built-in provider
model catalogs in `autobyteus-ts`. Keep it current when adding provider models
or changing provider-specific request-shaping behavior.

## Source-of-Truth Files

| Surface | Catalog / Metadata Source | Runtime / Request-Shape Owner | Notes |
| --- | --- | --- | --- |
| LLM API models | `src/llm/supported-model-definitions.ts` (sole ordered aggregate), `src/llm/anthropic-supported-model-definitions.ts` (Anthropic rows), and `src/llm/supported-model-pricing.ts` (shared pricing constructor) | Provider adapters under `src/llm/api/` | Each definition owns static numeric limits, multimodal capabilities, and provenance; `LLMFactory` explicitly maps resolved runtime fields. The Anthropic sublist is inserted once at its original aggregate position, not registered independently. |
| Prices of models that only an agent runtime offers | `src/llm/price-only-models.ts` | `src/llm/llm-model-pricing.ts` (the catalog first, then this list) | A price or `no_public_price`, with its official page and the day it was read. Nothing here can be chosen for a run. A model that joins the catalog leaves this list. |
| LLM static metadata | `staticMetadata` on each supported definition, with helpers in `src/llm/supported-model-static-metadata.ts` | `src/llm/metadata/model-metadata-resolver.ts` and `src/llm/metadata/openai-compatible-endpoint-model-metadata.ts` | Built-ins resolve live values over static definitions field-by-field. Custom endpoints resolve advertised live values, exact built-in-value inference, then unknown. `activeContextTokens` remains dynamic and is not resolved here. |
| LLM media capability/recovery | `src/llm/multimodal-capabilities.ts`, `src/llm/utils/media-input-sanitizer.ts`, `src/llm/utils/image-fit/` | `LLMRequestAssembler`, `LlmPhaseSummaryPort`, `LlmPhase`, and `MemoryManager` | Capability filtering, empty-media validation and fitting images to model-declared send limits apply only to the provider-facing copy. Image fitting adds no retry or compaction trigger. |
| Gemini LLM runtime names | `src/utils/gemini-model-mapping.ts` | `GeminiLLM` | Add API-key and Vertex mappings when Gemini LLM provider values differ or need explicit identity coverage. |
| Audio / TTS models | `src/multimedia/audio/audio-client-factory.ts` | `src/multimedia/audio/api/*` | Built-in TTS models are registered by the audio factory. |
| Gemini TTS runtime names | `src/utils/gemini-model-mapping.ts` | `GeminiAudioClient` | User-facing names can map to API-key and Vertex-specific model values. |
| Image models | `src/multimedia/image/image-client-factory.ts` | `src/multimedia/image/api/*` | Built-in image models are registered by the image factory. |
| Gemini image runtime names | `src/utils/gemini-model-mapping.ts` | `GeminiImageClient` | Official Gemini image IDs can map per API-key or Vertex runtime before request dispatch. |
| Video models | `src/multimedia/video/video-client-factory.ts` | `src/multimedia/video/api/*` | Built-in video models are registered by the video factory. |
| Gemini video runtime names | `src/utils/gemini-model-mapping.ts` | `GeminiVideoClient` | Gemini Omni video IDs map through the video modality before Interactions API request dispatch. |
| OpenAI image request shape | `src/multimedia/image/api/openai-image-client.ts` | `OpenAIImageClient` | Keep GPT Image vs. non-GPT image edit payload differences provider-owned. |

## Registry And Dynamic-Source Ownership

`LLMFactory`, `AudioClientFactory`, `ImageClientFactory`, and
`VideoClientFactory` are the authoritative in-process row registries. Their
ordinary initialization registers only static/curated definitions and performs
no provider discovery. Dynamic LLM/audio/image rows enter through an exact
source ID and are atomically replaced or removed with that source; a source may
not overwrite another source's model identifier. Video remains static.

The server's `ModelCatalogService` and `DynamicModelSourceLifecycle`, not an SDK
aggregate catalog cache, own discovery fingerprints, one in-flight operation,
generation fencing, partial/stale status, and provider-targeted ensure/reload.
The public server snapshot read is local and does not start discovery. There is
no global capability reload: static providers have no Reload action, while
Ollama, LM Studio, and each custom OpenAI-compatible provider are independent
discovered sources. Audio, image, and video models are static registrations.

Host-scoped model identifiers preserve normalized full endpoint identity,
including path and query. After restart, construction may ensure only the exact
missing source and then recheck the registry. An absent or ambiguous configured
endpoint remains unavailable; it must not fall back by authority or trigger
all-provider discovery.

## Custom OpenAI-Compatible Model Metadata

Saved custom OpenAI-compatible providers use the `/models` discovery response
as a bounded, secret-free model catalog. The discovery owner accepts the usual
`data` or `models` arrays, extracts a model ID from `id`, `name`, or `model`,
and recognizes only positive integer aliases for context, input, and output
limits. Duplicate model rows merge missing recognized fields; raw response
objects and API keys are never persisted or projected into `ModelInfo`.

Each numeric field resolves independently using this precedence:

1. endpoint-advertised metadata (`live`);
2. an exact `SupportedModelDefinition.value` match as an explicitly inferred
   fallback (`inferred_builtin`); and
3. `unknown` with a null value.

The resolver receives no endpoint URL and applies no endpoint/region/plan
profile or provider-wire alias. No suffix stripping, family/substring matching,
display-name matching, case folding, or nearest-model inference is allowed.
The server exposes only numeric limits and the coarse GraphQL provenance values
`LIVE`, `CURATED_FALLBACK`, or `CURATED_ONLY`; it does not expose raw payloads
or credentials.

## Latest Catalog Additions

| Surface | User-Facing Model ID | Provider API Value | Provider | Verified On | Implementation Notes |
| --- | --- | --- | --- | --- | --- |
| LLM | `gpt-6.1-terra` | `gpt-6.1-terra` | OpenAI | 2026-10-30 | Exact Responses ID; 1.05M context / 922k input / 128k output, none..max reasoning schema (default medium), images only. Standard $1 input / $0.05 cache read / $1.25 cache write / $5 output per MTok, with the full-request tier above 272k input tokens (cache read is 5% of input, passed to `createOpenAILongContextPricing` explicitly; the helper's default stays 10%). The model live Codex tests use (TESTING.md). |
| LLM | `gpt-6-astra` | `gpt-6-astra` | OpenAI | 2026-09-22 | Exact ID; uses the Responses path, a direct-API low/medium/high/xhigh/max reasoning schema (default medium), 1.05M context / 128k output metadata, and Standard cache-aware pricing with a full-request tier above 272k input tokens. Codex runtime capabilities remain dynamically owned. |
| LLM | `gpt-6-sol` | `gpt-6-sol` | OpenAI | 2026-09-23 | Exact Responses ID; 1.05M context / 128k output, direct-API reasoning schema, Standard $2 input / $10 output per MTok before the existing full-request long-context tier. Codex discovery and entitlement remain separate. |
| LLM | `gpt-6-luna` | `gpt-6-luna` | OpenAI | 2026-09-23 | Exact Responses ID; 1.05M context / 128k output, direct-API reasoning schema, Standard $0.10 input / $0.50 output per MTok before the existing full-request long-context tier. Codex discovery and entitlement remain separate. |
| LLM | `gpt-5.6-sol` | `gpt-5.6-sol` | OpenAI | 2026-07-30 | Exact limited-preview ID; uses the Responses path, GPT-5.6 reasoning schema, 1.05M-token metadata, and current tiered cache-read/cache-write-aware pricing effective 2026-07-30. |
| LLM | `gpt-5.6-terra` | `gpt-5.6-terra` | OpenAI | 2026-07-30 | Exact limited-preview ID; uses the Responses path, GPT-5.6 reasoning schema, 1.05M-token metadata, and current tiered cache-read/cache-write-aware pricing effective 2026-07-30. |
| LLM | `gpt-5.6-luna` | `gpt-5.6-luna` | OpenAI | 2026-07-30 | Exact limited-preview ID; uses the Responses path, GPT-5.6 reasoning schema, 1.05M-token metadata, and current tiered cache-read/cache-write-aware pricing effective 2026-07-30. |
| LLM | `gpt-5.5` | `gpt-5.5` | OpenAI | 2026-04-25 | Uses the official OpenAI Responses path and the shared OpenAI reasoning schema. |
| LLM | `grok-4.7` | `grok-4.7` | xAI / Grok | 2026-09-26 | Sole built-in Grok row; uses xAI Chat Completions, always-on low/medium/high/xhigh reasoning (default high), 500k-token curated context metadata, and cache-aware pricing with a long-context tier above 200k input tokens. |
| LLM | `claude-fable-5-1` | `claude-fable-5-1` | Anthropic | 2026-09-22 | Exact ID; uses 1M context/input / 128k output metadata and Standard cache-aware pricing effective 2026-09-01. Adaptive thinking is always on, so the catalog exposes no thinking switch; its only setting is effort (default `high`). |
| LLM | `claude-fable-5` | `claude-fable-5` | Anthropic | 2026-07-07 | High-cost catalog-available model; adaptive thinking is always on, so the catalog exposes no thinking switch and its only setting is effort (default `high`); standard cache-aware pricing and Fable data-retention/cost caveats below. |
| LLM | `claude-opus-5` | `claude-opus-5` | Anthropic | 2026-07-31 | Exact API ID; standard pricing is effective 2026-07-24, with 1M context / 128k output metadata and the adaptive-thinking/no-sampling request policy. Thinking defaults to on; off sends `{ type: "disabled" }` and no effort, and thinking really stops (with Anthropic's note that Opus 5 can write tool calls into text while it is off). |
| LLM | `claude-opus-5-5` | `claude-opus-5-5` | Anthropic | 2026-09-23 | Exact Messages API ID; 1M context/input / 128k output, adaptive-only thinking request policy, effort default `medium`, and Standard $4 input / $20 output / $0.20 cache read / $5 five-minute write / $8 one-hour write per MTok. Signed native thinking remains private working-context material during tool continuation. |
| LLM | `claude-sonnet-5-5` | `claude-sonnet-5-5` | Anthropic | 2026-10-09 | Exact API ID; 1M context/input / 128k output. Adaptive thinking, on by default; thinking off sends `{ type: "between_tools" }` (never `disabled`). Forced `tool_choice` fails locally. Standard pricing effective 2026-09-28. |
| LLM | `claude-sonnet-5` | `claude-sonnet-5` | Anthropic | 2026-07-07 | Exact provider ID only, with no `claude-sonnet-4.8` alias. |
| LLM | `claude-haiku-5-5` | `claude-haiku-5-5` | Anthropic | 2026-10-09 | Exact API ID; 1M context/input / 128k output. Adaptive thinking, on by default; thinking off sends `{ type: "disabled" }`. Standard pricing effective 2026-10-07, tiered at 100k prompt tokens (cache tokens included). |
| LLM | `deepseek-v4-flash` | `deepseek-v4-flash` | DeepSeek | 2026-04-25 | Uses the existing OpenAI-compatible DeepSeek adapter with a flat V4 thinking schema and adapter-owned provider request mapping. |
| LLM | `deepseek-v4-pro` | `deepseek-v4-pro` | DeepSeek | 2026-04-25 | Uses the existing OpenAI-compatible DeepSeek adapter with a flat V4 thinking schema and adapter-owned provider request mapping. |
| LLM | `qwen3.8-max` | `qwen3.8-max` | Qwen / Alibaba | 2026-08-06 | Native Qwen offering with source-dated 1M context metadata; input/output limits remain unknown. |
| LLM | `DeepSeek V4 Pro (Qwen)` | `deepseek-v4-pro` | Qwen / Alibaba | 2026-08-06 | Friendly static-catalog label with collision-safe identifier `qwen:deepseek-v4-pro`, exact unprefixed provider value, and 1M context metadata; no alias or producer field. |
| LLM | `DeepSeek V4 Flash 0731 (Qwen)` | `deepseek-v4-flash-0731` | Qwen / Alibaba | 2026-08-06 | Friendly static-catalog label with collision-safe identifier `qwen:deepseek-v4-flash-0731`, exact unprefixed provider value, and 1M context metadata; no alias or producer field. |
| LLM | `GLM-5.2 (Qwen)` | `glm-5.2` | Qwen / Alibaba | 2026-08-06 | Friendly static-catalog label with collision-safe identifier `qwen:glm-5.2`, exact unprefixed provider value, and conservative 198k context metadata; it is distinct from the current built-in GLM row. |
| LLM | `gemini-3.8-flash` | `gemini-3.8-flash` | Gemini | 2026-09-02 | Current Gemini Flash row. Uses exact API-key/Vertex identity mapping, a 3.8-specific string thinking-level request policy, curated 1,048,576-token context/input plus 65,536-token output limits, and observation-time introductory/standard pricing schedules. |
| LLM | `kimi-k3` | `kimi-k3` | Moonshot / Kimi | 2026-08-22 | Current Kimi row; thinking is always enabled, reasoning effort accepts low/high/max (default max), and curated context is 1M tokens. |
| LLM | `glm-5.3` | `glm-5.3` | Zhipu GLM | 2026-08-22 | Current built-in GLM row; uses the GLM thinking schema, 1M-token context/input metadata, and adapter-owned request mapping. Pricing remains untrusted rather than guessed. |
| LLM | `minimax-m3` | `MiniMax-M3` | MiniMax | 2026-08-22 | Current MiniMax row; uses 1M-token context/input metadata, tiered pricing, and the MiniMax OpenAI-compatible adapter. |
| Image | `gpt-image-2` | `gpt-image-2` | OpenAI | 2026-04-25 | Supports generation and editing through `OpenAIImageClient`. |
| Image | `gemini-3.1-flash-lite-image` | `gemini-3.1-flash-lite-image` | Gemini | 2026-07-03 | Fast Gemini image generation model; registered in the image catalog and mapped identically for API-key and Vertex Gemini runtimes. |
| Image | `gemini-3.1-flash-image` | `gemini-3.1-flash-image` | Gemini | 2026-07-03 | Current Gemini 3.1 Flash Image / Nano Banana 2 model ID; replaces the shut-down preview catalog ID without an alias. |
| Image | `gemini-3-pro-image` | `gemini-3-pro-image` | Gemini | 2026-07-03 | Current Gemini 3 Pro Image model ID; replaces the shut-down preview catalog ID without an alias. |
| Video | `gemini-omni-flash-preview` | `gemini-omni-flash-preview` | Gemini | 2026-07-03 | Docs-backed registration for creation-only `text_to_video`, `image_to_video`, and `reference_to_video` through `GeminiVideoClient` and the Gemini Interactions API; live provider generation was not validated in the delivery environment. |
| Audio / TTS | `gemini-3.8-flash-tts` | `gemini-3.8-flash-tts` | Gemini | 2026-10-02 | Blank/default speech choice; exact ID for API-key and Vertex modes. Extra-ID and styled-dialogue live evidence is scoped to Vertex Express. |
| Audio / TTS | `gemini-3.8-flash-lite-tts` | `gemini-3.8-flash-lite-tts` | Gemini | 2026-10-02 | Separate selectable model with the same local voice/style schema; no Flash-Lite live or audible-quality claim. |

## xAI Grok 4.7

`grok-4.7` is the only built-in Grok model. It keeps the existing xAI
OpenAI-compatible Chat Completions endpoint at `https://api.x.ai/v1`, including
streaming and function-tool calls. The model always reasons and accepts only
`reasoning_effort: low | medium | high | xhigh`, defaulting to `high`; `none` is not a
supported value.

The Grok adapter strips xAI-invalid `presence_penalty`, `frequency_penalty`,
and `stop` request fields, including their snake_case and camelCase/raw stop
spellings, before the shared compatible request builder runs. Provider-safe
extra parameters, tools, `tool_choice`, and stream controls remain supported.

The catalog records `$2.00` input, `$6.00` output, and `$0.50`
cached-input-read pricing per million tokens through 200k input tokens. Above
200k the full request uses `$4.00` input, `$12.00` output, and `$1.00` cached
input. Curated metadata records a 500,000-token context limit verified
2026-09-26; no maximum output limit is asserted without official evidence.

Earlier Grok rows, including `grok-4.6` and `grok-4.5`, are not aliases or
fallbacks for `grok-4.7`; persisted selections of a retired row require
explicit reselection.

## Frontend Schema-Default Display And Disclosure Contract

Runtime/model configuration UI is schema-driven. The frontend uses explicit
`llmConfig` first, then a valid schema default, to decide displayed control
values and the top-level **Thinking** state. Displaying a schema default does not
materialize it into `llmConfig`; only an explicit user action or an existing
apply-defaults flow may write a config value.

Editable primary/global agent and team launch configuration initializes
**Advanced** from effective **Thinking** state:

- effective **Thinking** ON -> **Advanced** opens by default;
- effective **Thinking** OFF or unavailable -> **Advanced** starts collapsed but
  remains openable; and
- toggling a supported **Thinking** control ON opens **Advanced** automatically.

Compact member override rows may remain collapsed for density. They should sync
inherited effective values/state with the global config, but not blindly inherit
the global expanded/collapsed disclosure state. Explicit member-local runtime or
model selections that resolve to an effective-ON model may open that member's
**Advanced** controls; displaying inherited/default values must not create member
`llmConfig` or `memberOverrides` entries.

Read-only historical runs are different: if backend metadata does not include a
recorded `llmConfig`, the frontend may show an explicit not-recorded state and
must not infer current catalog defaults as historical truth.

The **Thinking** row must reflect schema-backed provider semantics rather than
model/display names. Supported ON/OFF gates include `thinking_enabled`,
`thinking_type`, `include_thoughts`, `thinking_level`, `reasoning_summary`, and
`reasoning_effort` according to the provider schema shape. If a schema advertises
reasoning enabled by default but no supported off value, the UI may show an ON
read-only/non-disable-capable state, but it must not invent values such as
`reasoning_effort: "none"`. Catalog rows whose names contain `thinking` or
`reasoning` but expose no schema/default metadata must not get a guessed
**Thinking** state; provider or catalog owners should add machine-readable
metadata if that state should be visible.

## Runtime Config Composition Contract

Factory-created LLMs compose runtime configuration in one path:

```text
base `LLMConfig` defaults
-> `LLMModel.defaultConfig`
-> explicit user/run raw `llmConfig` overrides
-> provider/model invariant enforcement
-> request builder/provider SDK
```

`LLMFactory.createLLM(modelId, configInput?)` clones the selected model's
`defaultConfig` when one exists, otherwise it starts from a normal `LLMConfig`.
If `configInput` is already an `LLMConfig`, it is treated as an effective config
and merged over those defaults. If `configInput` is a plain run/default-launch
record, it is interpreted as a sparse override that is first cut to what the
model declares: missing standard fields do not override model defaults, standard
keys such as `temperature`, `top_p`, `max_tokens`, penalties, and stop sequences
become first-class `LLMConfig` fields, and a settings key reaches `extraParams`
only when the model's `configSchema` declares it (see "Declared settings").
Standard/reserved keys are filtered out of nested `extra_params`/`extraParams`
so they cannot accidentally override the first-class values later in request
construction.

**Declared settings.** `projectRawLlmConfig(raw, declaredSettingKeys)`
(`src/llm/utils/llm-config-overrides.ts`) keeps standard and reserved keys as
given and keeps a settings key only when the selected model's schema declares it,
whether it was stored at the top level or inside an `extra_params`/`extraParams`
container; a declared key is written as a top-level key and a top-level value wins
over the same key in a container. Every other key is dropped, so a key a model no
longer declares in a saved run never reaches a provider, and a model with no
schema sends no stored settings (the model's own catalog defaults are still sent).
`LLMFactory.createLLM` applies it at run activation, and
`LLMFactory.canonicalRunLlmConfig(modelIdentifier, raw)` gives the same canonical
form to a new run's stored config.

Server/runtime boundaries should therefore pass persisted raw `llmConfig`
records directly to `LLMFactory`; they should not wrap those records as
`new LLMConfig({ extraParams: llmConfig })`. Provider adapters still own hard
invariants after composition. Catalog defaults are normal defaults unless the
provider adapter also enforces them as fixed constraints.

## Provider Request Kwarg Boundary

Agent/runtime invocation kwargs can contain AutoByteus-internal coordination
fields. External provider SDK payloads must filter those fields at the provider
request boundary rather than asking upstream callers to know each provider's
wire contract.

`src/llm/api/provider-request-kwargs.ts` owns the shared internal kwarg deny-list
for external provider requests: `conversationId`, `agentId`, `turnId`,
`requestId` and the retry settings. It drops null/undefined values and lets each adapter name
its own controlled request fields such as `stream`, `tools`, or `tool_choice`.

The filtering rule applies when requests leave AutoByteus for
external providers such as Anthropic, Mistral, or OpenAI-compatible endpoints.

## Provider-Specific Runtime Notes

### Current Anthropic Claude models

The built-in Anthropic catalog is static. The server exposes no Reload action
for it; new Anthropic API model IDs appear only after
`src/llm/anthropic-supported-model-definitions.ts` is updated and included by
the sole ordered aggregate in `src/llm/supported-model-definitions.ts`.

The active current-model rows are `claude-opus-5-5`, `claude-opus-5`, `claude-fable-5-1`,
`claude-fable-5`, `claude-sonnet-5-5`, `claude-sonnet-5`, and `claude-haiku-5-5`. Claude rows
below generation 5 (Opus 4.8, Opus 4.7, Sonnet 4.6) were removed without aliases; a saved
config naming one shows the unavailable-model state until another model is chosen. Opus 5 uses the exact provider API value
`claude-opus-5`, with standard pricing effective 2026-07-24 and model limits
verified 2026-07-31 against the [Claude models overview](https://platform.claude.com/docs/en/about-claude/models/overview).
Do not add `claude-sonnet-4.8` unless Anthropic publishes that exact API ID.

Every catalog Claude model uses adaptive thinking; none uses the older
fixed-budget extended-thinking request shape. Anthropic's thinking behavior
differs by model, and the built-in schemas offer only what has a real effect:

- **Rows with a thinking switch** (Opus 5, Sonnet 5, Sonnet 5.5, Haiku 5.5)
  expose `thinking_enabled`, defaulting to **On** as Anthropic does when nothing
  is sent. On maps to `thinking: { type: "adaptive" }`; Off sends the model's own
  off shape (table below), and Off really turns thinking off (verified against the
  API 2026-11-10: `disabled` on Opus 5, Sonnet 5 and Haiku 5.5 returns no thinking
  tokens). No catalog model exposes a display setting and the adapter never sends
  `display`, so Anthropic's default `omitted` applies: thinking blocks come back
  with empty text and the full signature, which tool continuation keeps and passes
  back.
- **Always-on rows** (Opus 5.5, Fable 5, Fable 5.1) cannot turn thinking off
  (`disabled` is rejected), so their schema has no `thinking_enabled`; effort is
  their only setting and the adapter always sends `thinking: { type: "adaptive" }`.
- The adapter never sends fixed budgets and strips provider-invalid manual
  `thinking: { type: "enabled", budget_tokens: ... }` on rows with a switch.
- The adapter removes `temperature`, `top_p`, and `top_k` request fields on rows
  with a switch; on always-on rows an explicit sampling parameter, a non-adaptive
  `thinking` value or a forced `tool_choice` (Opus 5.5 only) fails locally, as the
  API rejects them for these models.

Per-model request rules live in one exact-value table,
`src/llm/api/anthropic-model-request-policy.ts`. Every Anthropic catalog row
has an explicit entry; a unit test pins each row's policy, and a model value
without an entry fails locally. Each row records
the thinking mode, the shape sent when the thinking switch is off, and whether
a forced `tool_choice` (`any`/`tool`) fails locally:

| Model value | Thinking mode | Switch off sends | Forced `tool_choice` |
| --- | --- | --- | --- |
| `claude-opus-5-5` | adaptive required (always on) | — (no switch) | fails locally |
| `claude-fable-5`, `claude-fable-5-1` | adaptive required (always on) | — (no switch) | allowed |
| `claude-sonnet-5-5` | adaptive | `{ type: "between_tools" }` | fails locally |
| `claude-haiku-5-5` | adaptive | `{ type: "disabled" }` | allowed |
| `claude-sonnet-5` | adaptive | `{ type: "disabled" }` | allowed |
| `claude-opus-5` | adaptive | `{ type: "disabled" }` | allowed |

Opus 5 with thinking off can write tool calls into its text on tool-heavy work
(Anthropic's note), which its switch description states.

An explicit caller `thinking` value (a per-call kwarg) reaches an adaptive model
only when its type is `adaptive` or that model's own off shape (`between_tools`
is reduced to `{ type: "between_tools" }`); anything else is dropped.

**Run config keys.** `LLMFactory` cuts a run's stored `llmConfig` to the settings
the selected model declares before any adapter sees it (see "Declared settings"
below), so a stored `thinking_enabled` on a row that no longer declares it
(Fable 5, Fable 5.1, Opus 5.5) or a display setting kept in a saved run is dropped
and saved runs keep resuming without a data migration. `AnthropicLLM` then reads
only the keys it owns, `thinking_enabled` and `reasoning_effort`, from
`LLMConfig.extraParams`. Per-call kwargs are applied as before.

**Effort.** Every catalog Claude model exposes `reasoning_effort` with Anthropic's
levels `low`, `medium`, `high`, `xhigh`, `max` (verified 2026-10-29 against the
[effort docs](https://platform.claude.com/docs/en/build-with-claude/effort) and a
live request per model). Each schema default equals the model's API default:
`medium` for Opus 5.5 and Haiku 5.5, `high` for the others. The adapter sends a
configured level as `output_config: { effort }` (merged into a per-call
`output_config`) and never as a top-level field; with no level configured it
sends no effort, so the model default applies. With `thinking_enabled: false`
the request carries the model's off shape and no effort, whatever level the
config still holds: off means thinking off at the model's default effort (this
also avoids Anthropic's rejection of `xhigh`/`max` with thinking off on Opus 5). An
unknown level fails locally. The level vocabulary is `ANTHROPIC_EFFORT_LEVELS` in
`anthropic-model-request-policy.ts`. Changing effort mid-run restarts Anthropic's
prompt cache for that run (provider behavior).

Claude Sonnet 5.5 and Haiku 5.5 (verified 2026-10-09 against the
[Sonnet 5.5](https://platform.claude.com/docs/en/models/sonnet-5-5/overview) and
[Haiku 5.5](https://platform.claude.com/docs/en/models/haiku-5-5/overview)
overviews) default the thinking switch to on, as every switch row does. Sonnet 5.5
rejects `disabled`, so off sends `between_tools`, and Claude still writes short
progress notes between tool calls (they are not shown, because display is always
Anthropic's `omitted` default). Haiku 5.5 off sends `disabled`. The beta
`display: "updates"` is not exposed.

Fable 5, Fable 5.1 and Opus 5.5 are different at the catalog boundary: adaptive
thinking is always on, so their schemas have no `thinking_enabled`; effort is the
only setting. The per-message effort beta is not represented in the catalog.

The **Claude Agent SDK runtime** (server) offers effort only, at the levels the
SDK reports for each model and with no default: an unchosen effort sends nothing
and the model's own default applies. It offers no thinking switch because the
Claude CLI keeps thinking with `thinking: disabled` on every current model.

Claude Opus 5 standard pricing is input `$5`, output `$25`, cache read `$0.50`,
5-minute cache write `$6.25`, and 1-hour cache write `$10` per million tokens.
Anthropic Fast mode is a separate processing price (input `$10`, output `$50`)
and remains explicitly outside this standard catalog row; the catalog does not
infer Fast mode without a processing-mode identity.

Claude Opus 5.5 uses adaptive thinking only: the request preflight rejects
caller-supplied non-adaptive thinking and unsupported sampling controls before
the SDK call; effort (default `medium`) is its depth control. Its Standard rates are `$4` input, `$20` output, `$0.20` cache
read, `$5` five-minute cache write, and `$8` one-hour cache write per million
tokens. No Fast, Batch, regional, or subscription price is inferred.

Claude Fable 5 and Fable 5.1 are catalog-available only; neither is a default
or fallback. Fable 5 carries standard pricing of `$10` input / `$50` output per
MTok plus Anthropic prompt-cache dimensions, is materially more expensive than
Opus 5, and has Fable-specific caveats such as 30-day data-retention
requirements and refusal behavior. Add fallback/UX handling only through a
separate product decision.

Fable 5.1 records a `1,000,000`-token context/input limit and `128,000` maximum
output, verified 2026-09-22 against the
[Fable 5.1 overview](https://platform.claude.com/docs/en/models/fable-5-1/overview).
Its Standard pricing is `$10` input, `$50` output, `$0.25` cache read, `$12.50`
5-minute cache write, and `$20` 1-hour cache write per million tokens, effective
2026-09-01. Batch, inference-geography/data-residency, partner, subscription,
credit, and negotiated prices are not inferred.

### OpenAI Responses Models

Official OpenAI text models such as `gpt-6.1-terra`, `gpt-6-astra`, `gpt-6-sol`, `gpt-6-luna`, `gpt-5.5`, `gpt-5.6-sol`,
`gpt-5.6-terra`, and `gpt-5.6-luna` use the `OpenAIResponsesLLM` path and the
Responses API input-item history format. The three GPT-5.6 rows preserve their
exact provider IDs; do not add the unsuffixed `gpt-5.6` alias as a fourth
selectable row. Their family-specific schema exposes reasoning efforts `none`,
`low`, `medium`, `high`, `xhigh`, and `max`, with `medium` as the default,
without advertising `max` on older OpenAI rows. Curated metadata records a
`1,050,000`-token context window and `128,000`-token maximum output for each of
the three exact IDs.

`gpt-6-astra` is also an exact Responses row. Its direct-API schema exposes
`low`, `medium`, `high`, `xhigh`, and `max` reasoning efforts with `medium` as
the default; it does not expose `none` or the Codex-only runtime-advertised
`ultra` effort. Codex App Server remains authoritative for its own dynamic
capabilities and availability. Static metadata records a `1,050,000`-token
context window and `128,000` maximum output, verified 2026-09-22 against the
[GPT-6 Astra model page](https://developers.openai.com/api/docs/models/gpt-6-astra).

For native tool continuation, the adapter requests `reasoning.encrypted_content`
when tools or prior Responses tool/reasoning items are present, merges that
request with any caller-supplied `include` entries, and replays captured
`response.output` items exactly once when available. This preserves
provider-required reasoning items before their matching `function_call` items
while still using the normalized final `ToolCallSpec` for call id, name, and
arguments.

OpenAI usage normalization keeps gross input semantics and maps a non-negative
`cache_write_tokens` value from `input_tokens_details` or
`prompt_tokens_details` into the generic `cache_creation_input_tokens`
component. A top-level value is only a shared external-shape fallback. The
server remains the pricing owner, and the frontend consumes the resulting
generic cache-write token, unit-price, and cost fields without an OpenAI-specific
branch.

Built-in catalog visibility is entitlement-neutral. Verification on 2026-07-10
confirmed that the available OpenAI credential was valid but not entitled to
any of the three exact GPT-5.6 IDs: each minimal Responses request returned the
limited-preview `model_not_found` result. Catalog support therefore does not
claim a successful live invocation or an observed provider payload containing
real `cache_write_tokens`; repeat that smoke with an entitled account when one
is available.

#### Direct OpenAI API vs. Codex app-server usage

The direct OpenAI API and Codex app-server are separate token-usage source
contracts. The direct Responses/compatible path above can normalize a reported
`cache_write_tokens` quantity. By contrast, the Codex app-server protocol
verified on 2026-07-10 exposes total, input, cached-input, output, and reasoning
token counts, but no cache-write count. Codex `cachedInputTokens` is a cache-read
quantity only; the uncached remainder must not be relabeled as cache creation.

For current Codex events, `cache_creation_input_tokens` therefore stays
unknown/null. A trusted GPT-5.6 cache-write unit price alone must not create a
write token count, cost, or frontend row. Source-field conclusions must use the
upstream `tokenUsage` object and retained `raw_usage_json`; enriched
`raw_event_json` may contain AutoByteus-added canonical reconciliation metadata
with a null write value and is not proof that Codex emitted such a field.

Re-generate the supported Codex protocol before adding a future write mapping.
If an official field appears, review its `total`/`last` cumulative semantics at
the Codex runtime adapter boundary instead of adding speculative aliases or
reusing the direct OpenAI normalizer.

### DeepSeek V4

DeepSeek V4 models keep using the DeepSeek OpenAI-compatible Chat Completions
endpoint. The registered user-facing V4 schema exposes only flat, renderable
configuration keys:

- `reasoning_effort: "high" | "max"`.
- `thinking_type: "enabled" | "disabled"` with default `enabled`.

The schema must not expose the provider-native top-level `thinking` object to
UI/catalog consumers. In the frontend, the basic `Thinking` toggle owns visible
DeepSeek enable/disable state and reads the schema default, so default
`thinking_type: "enabled"` displays as **Thinking** on and opens **Advanced**.
Advanced renders `reasoning_effort` with its effective schema default (normally
`high`), not a second `Thinking Type` control. `DeepSeekLLM` owns the
request-shape conversion: it removes the flat `thinking_type` key, drops any
stale raw top-level or `extra_body.thinking` value supplied by callers, and
sends the provider switch as top-level `thinking.type`. When `thinking_type` is
`disabled`, the adapter omits `reasoning_effort` instead of sending an
OpenAI-style `reasoning_effort: "none"`.

No new DeepSeek transport path is required for these models.

Forced native tool choice remains provider/model dependent. The retained
DeepSeek V4 registrations should be validated against the provider's current
capability matrix before forcing `tool_choice: "required"`; if the provider
rejects forced tool choice, treat it as a model capability constraint rather
than a shared request-builder contract.

### Zhipu GLM 5.3

`glm-5.3` is the active built-in GLM model. Its catalog schema exposes flat,
renderable keys while `GlmLLM` owns provider-native conversion:

- `thinking_type: "enabled" | "disabled"` maps to top-level
  `thinking.type`;
- `reasoning_effort: "high" | "max"` defaults to `max` and is sent only
  while thinking is enabled; and
- `GlmLLM` removes the flat `thinking_type` key before calling the shared
  OpenAI-compatible request builder.

Its curated context/input limit is 1,000,000 tokens and output limit is 128,000
tokens. Deployment pricing is deliberately untrusted and therefore remains
missing in cost projections rather than being guessed.

`glm-5.2` is no longer the built-in GLM row and must not be retained as an alias
or fallback for `glm-5.3`. Qwen's distinct static `qwen:glm-5.2` identifier is
still supported and sends the exact `glm-5.2` value only through the Qwen
provider.

### Kimi K3

`kimi-k3` is the active built-in Kimi model. Thinking is always enabled. Its
schema accepts `reasoning_effort: low | high | max` (default `max`) and only
`thinking_type: enabled`. The catalog carries a 1,000,000-token context limit
and standard input/output/cache-read pricing effective 2026-08-22.

Earlier Kimi K2.6/K2.7 rows are removed from current definitions, not aliases
or fallbacks for K3.

### MiniMax M3

`minimax-m3` is the active built-in MiniMax LLM entry. MiniMax M2.7 was removed
from supported model definitions and curated metadata without an alias or
compatibility fallback, so model-list/API surfaces should no longer expose
`minimax-m2.7` / `MiniMax-M2.7`.

MiniMax M3 keeps provider value `MiniMax-M3`, uses the MiniMax
OpenAI-compatible adapter, and carries docs-backed tiered pricing metadata. The
catalog expresses the standard tier up to 512k input tokens and the higher tier
above that threshold so server-side accounting can choose the trusted tier
instead of flattening provider-specific pricing.

### Gemini LLM Models

Gemini LLM catalog entries are registered in
`src/llm/supported-model-definitions.ts`, with docs-backed limits and
capabilities in each definition's `staticMetadata` (helpers live in
`src/llm/supported-model-static-metadata.ts`). Add an explicit LLM runtime
mapping in `src/utils/gemini-model-mapping.ts` so both API-key and Vertex modes
are covered by tests even when the provider value is currently identical.

`gemini-3.8-flash` is the current Gemini Flash LLM ID verified on 2026-09-02.
It uses the exact same user-facing ID and provider API value for API-key and
Vertex runtimes and reports curated limits of 1,048,576 input/context tokens
and 65,536 output tokens. The catalog exposes `low`, `medium`, and `high`
thinking levels with `medium` as the default and retains the optional thought
summary control.

`GeminiLLM` owns the 3.8 request policy. It sends a lower-case string
`thinkingLevel` rather than an integer thinking budget and prevents caller
extras from reintroducing 3.8-unsupported temperature, top-P, top-K, candidate
count, frequency penalty, or presence penalty fields. The separately current
Gemini 3.1 Pro path retains its existing budget and sampling behavior.

Pricing is selected from fixed schedules by token-usage observation time. The
introductory schedule uses `0.75` input, `3.75` output, and `0.075` cached-input
read per 1M tokens through 2026-12-31. The standard schedule effective
2027-01-01 uses `1.50`, `7.50`, and `0.15`, respectively. Historical
`gemini-3.7-flash` usage keeps its stored model identity and cost evidence, but
3.7 is not a current catalog alias and stale selections require explicit
reselection.

`gemini-3.1-pro-preview` uses Google's official Global prices (Vertex Express
bills at Global prices), checked on 2026-10-09, per 1M tokens. The tier is
selected by prompt size:

| Tier | Prompt size | Input | Cached-input read | Output (incl. reasoning) |
| --- | --- | --- | --- | --- |
| `prompt_le_200k` | ≤ 200,000 | 2.00 | 0.20 | 12.00 |
| `prompt_gt_200k` | > 200,000 | 4.00 | 0.40 | 18.00 |

These prices replaced the over-stated 2.25 / 0.225 / 18 and 4.50 / 0.45 / 27.
Costs already captured at the old prices are not repriced.

The server's catalog snapshot projects this curated row without a Gemini
metadata credential lookup or HTTP request. Live AI Studio metadata enrichment
is a separate explicit metadata capability and must not block static catalog
availability; Vertex modes remain curated-only.

Do not add aliases or compatibility wrappers for older preview IDs when adding
Gemini LLM models. Use the official model ID unless Google documents a distinct
Vertex-specific value.

### OpenAI GPT Image 2

`gpt-image-2` is registered separately from `gpt-image-1.5` because its option
surface differs. `OpenAIImageClient` owns the request-shape split:

- GPT Image edit requests use the current SDK file-array payload shape.
- GPT Image edit requests can forward supported `quality`,
  `output_format`, and `output_compression` options.
- Non-GPT / DALL-E edit requests retain the single-file payload shape and do
  not receive GPT-only fields.

### Gemini TTS

Gemini TTS model registration and runtime mapping are separate. Add the model
to `AudioClientFactory` first, then add any API-key or Vertex-specific mapping
to `resolveGeminiRuntimeModelName` through `src/utils/gemini-model-mapping.ts`.

The current built-in Gemini speech rows are `gemini-3.8-flash-tts` and
`gemini-3.8-flash-lite-tts`. Server and web use Flash when the speech default
setting is blank. The retired `gemini-3.1-flash-tts-preview`,
`gemini-2.5-flash-tts` and `gemini-2.5-pro-tts` are not runtime aliases or
fallbacks; OpenAI speech choices remain separate. The shared installed/locked
Google GenAI SDK is 2.24.0 for this cutover, with non-TTS adapter regressions
checked rather than changing LLM/image/video catalogs implicitly.

`voice_name` is a single-speaker **string**, not a 30-entry allowlist. Omission
uses `Kore`; a supplied ID must be nonempty without surrounding whitespace and
is forwarded unchanged to the configured provider. The 30 existing voices are
advertised as **featured prebuilt voices**, not the complete Google catalog.
The tested additional ID `ar-001-advisor-1` is labelled `Authoritative Advisor 1`
with catalog language `ar-001`: generation succeeded on Vertex Express using
an English transcript; Arabic pronunciation/quality was not tested. Other
caller-supplied prebuilt/Extended IDs are not pre-verified and may be rejected
by the provider. This does not add custom-voice lifecycle support or discovery.

Multi-speaker dialogue retains one or two unique speakers mapped to featured
prebuilt voices. Each `Speaker: utterance` line is a turn; repeated speakers
are allowed, and colons after the first separator remain in the utterance.
Optional `turn_styles` must have exactly one string-or-null entry per line.
A trimmed nonempty string overrides `style_instructions` for that turn;
null or empty/whitespace inherits the trimmed global style. Omitting the array
preserves the global-only behavior. Supplying it for single-speaker mode,
wrong counts/types, or invalid dialogue mappings fails before SDK initialization
and paid generation. Transcript, speaker and effective style are normalized
once and emitted as text plus `speechMetadata`, never as prepended spoken
style directions. See the server's [speech tool contract](../../autobyteus-server-ts/docs/modules/multimedia_management.md#gemini-speech-tool-contract)
for the public argument shape.

The adapter validates a nonempty playable PCM WAV container or wraps supported
PCM with explicit rate/channels as WAV. Malformed, empty, unsupported and
header-only responses fail instead of publishing success. External failures
expose only fixed categories and valid HTTP status, not raw SDK/provider bodies,
messages or causes; no route, key, model or voice substitution follows a failure.
One authorized styled-dialogue clip received qualitative user listening
confirmation; that is not an engineer audition, automated transcription,
objective acoustic evaluation or broad voice/language/model quality guarantee.
Catalog presence and past success do not guarantee future provider availability.

### Gemini Image Models

Gemini image model registration and runtime mapping are separate in the same
way as Gemini TTS. Add the model to `ImageClientFactory` first, then add the
image modality mapping in `src/utils/gemini-model-mapping.ts` so
`GeminiImageClient` resolves the correct provider value for both API-key and
Vertex runtime modes.

As of the 2026-07-03 verification, the active built-in Gemini image IDs are
`gemini-3.1-flash-lite-image`, `gemini-3.1-flash-image`,
`gemini-3-pro-image`, and the retained legacy `gemini-2.5-flash-image`.
`gemini-3.1-flash-image-preview` and `gemini-3-pro-image-preview` were removed
from the built-in catalog without aliases after Google shut down those preview
IDs. The active IDs use the same provider API value for API-key and Vertex
runtimes and reuse the existing `GeminiImageClient` generation/editing request
path.

#### Native Gemini image output controls

The image catalog is also the durable owner of the model-specific image output
schema. `ImageClientFactory` defines each native Gemini model's
`parameterSchema`; `media-tool-parameter-schemas.ts` projects that metadata as
the optional `generation_config` object on both `generate_image` and
`edit_image`. `GeminiImageClient` owns the provider request-shape conversion.
The supported catalog matrix verified on 2026-07-29 is:

| Model | `generation_config.aspect_ratio` | `generation_config.image_size` |
| --- | --- | --- |
| `gemini-3.1-flash-image` | `1:1`, `1:4`, `1:8`, `2:3`, `3:2`, `3:4`, `4:1`, `4:3`, `4:5`, `5:4`, `8:1`, `9:16`, `16:9`, `21:9` | `512`, `1K`, `2K`, `4K` |
| `gemini-3.1-flash-lite-image` | The same 14-value allowlist, including `1:4`, `1:8`, `4:1`, and `8:1` | `1K` only |
| `gemini-3-pro-image` | Standard 10-value allowlist: `1:1`, `2:3`, `3:2`, `3:4`, `4:3`, `4:5`, `5:4`, `9:16`, `16:9`, `21:9` | `1K`, `2K`, `4K` |
| `gemini-2.5-flash-image` | Standard 10-value allowlist | No configurable size |

The tool uses repository snake_case names. With the installed
`@google/genai` Generate Content SDK, `GeminiImageClient` removes those tool
keys from the direct config and sends them as
`config.imageConfig.aspectRatio` and `config.imageConfig.imageSize`. This is
the current SDK serialization boundary; do not document or reintroduce the
older `responseFormat.image` spelling. When neither value is provided, the
existing provider-default behavior is preserved. Generation and editing share
this normalization, while reference-image assembly and response extraction
remain in the existing client path.

The 2026-07-29 provider-doc review retains a known documentation discrepancy:
Google's Gemini 3.1 Flash Lite model page claims a discrete set of 14 aspect
ratios but its visible bullet list contains ten standard values. The catalog
keeps the full 14-value allowlist based on the provider capability statement,
the Generate Content guide, and live 1:4/4:1 validation; it remains
conservative at 1K because the same model page and guide prose state that 2K
and 4K are unsupported. Refresh this section and the schema matrix if Google
resolves or changes that discrepancy.

Provider references (rechecked 2026-07-29): [Gemini image generation guide](https://ai.google.dev/gemini-api/docs/image-generation),
[Gemini 3.1 Flash Image model](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-image),
and [Gemini 3.1 Flash Lite Image model](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite-image).

### Gemini Video Models

Gemini video model registration lives in `VideoClientFactory`, with runtime
mapping in `src/utils/gemini-model-mapping.ts`. `GeminiVideoClient` owns the
Gemini Omni Interactions API request shape, Files API polling/download, inline
base64 handling, and temporary download cleanup. Server media tools call the
video client boundary and must not call `@google/genai` directly.

`gemini-omni-flash-preview` is the docs-backed Gemini Omni Flash video model ID
checked on 2026-07-03. The current AutoByteus surface is creation-only:
`generation_config.task` accepts `text_to_video`, `image_to_video`, or
`reference_to_video`, with image/reference creation driven by `input_images`.
There is no current `edit_video`, uploaded/source-video editing,
`previous_interaction_id` continuation, audio-reference upload, or voice-editing
contract. Add those through a future explicit tool/schema expansion rather than
as permissive hidden fields on `generate_video`.

The exposed generation configuration is intentionally narrow: `task`,
`aspect_ratio`, `delivery`, `poll_interval_ms`, and `max_poll_ms`. Unsupported
provider controls such as temperature, top-p, negative prompts, audio
references, and voice editing must not be exposed unless Gemini documents
support for them. Do not treat the catalog row as proof of live Gemini
generation: the 2026-07-03 delivery probe could not validate live Interactions
generation with the available Vertex API-key-only credential mode.

## Defaults, Deprecations, and Removals

- Adding a newly supported provider model should not silently change default
  models unless a separate product decision explicitly calls for that.
- Deprecated provider identifiers should be removed by a dedicated
  deprecation/removal task rather than kept as hidden aliases.
- MiniMax M2.7 is intentionally removed; do not reintroduce it as a hidden alias,
  compatibility shim, or selectable fallback for MiniMax M3.
- Do not add fuzzy aliases for unverified model names. Prefer exact provider
  API values plus a single intentional user-facing ID when the project already
  uses a compact display convention.

## Pricing Metadata Contract

Built-in LLM price metadata lives on `LLMConfig.pricingConfig` and is consumed by
server-side token usage accounting. Pricing metadata can include:

- currency, including non-USD provider billing such as CNY-denominated GLM
  prices;
- trusted input/output prices per million tokens;
- optional trusted cache-read and cache-write prices, including provider
  subtypes such as Anthropic 5-minute and 1-hour cache creation prices;
- provider source/effective-date identifiers; and
- input-token tier rows with tier-specific input/output/cache prices.

Missing price dimensions must remain untrusted rather than being represented as
free. When provider pricing is regional, ambiguous, quota-specific, or otherwise
not safely represented by a single catalog value, leave the pricing dimension
missing and let server summaries surface `price_missing` or
`partial_price_missing`.

Pricing metadata is a policy input, not a frontend display shortcut. The server
selects a pricing policy by provider/model/runtime and applies it to normalized
component tokens (`standard_input`, `cache_read_input`, cache write subtypes,
output, and reasoning/billable output). Custom OpenAI-compatible endpoints must
not inherit trusted zero pricing by default; they need explicit trusted pricing
or they surface `price_missing`. Local runtimes such as Ollama and LM Studio
should use `local_no_api_bill` status when there is no provider API bill rather
than pretending a remote paid model cost is `$0`.

Anthropic Claude rows use standard first-party Claude API pricing in the static
catalog, not Batch API, Opus Fast Mode, data-residency premiums, or temporary
launch discounts. Claude Sonnet 5 uses `$2` input / `$10` output per MTok:
Anthropic made its launch price the standard price and cancelled the scheduled
2026-09-01 increase to `$3` / `$15` (pricing page verified 2026-10-09). Cache
dimensions must remain explicit:

- Fable 5: input `10`, output `50`, cache read `1`, 5-minute cache write
  `12.5`, 1-hour cache write `20`.
- Fable 5.1 (effective 2026-09-01; verified 2026-09-22): input `10`, output
  `50`, cache read `0.25`, 5-minute cache write `12.5`, 1-hour cache write `20`.
- Opus 5 (effective 2026-07-24; verified 2026-07-31): input `5`, output `25`,
  cache read `0.5`, 5-minute cache write `6.25`, 1-hour cache write `10`.
- Sonnet 5 (verified 2026-10-09): input `2`, output `10`, cache read `0.2`,
  5-minute cache write `2.5`, 1-hour cache write `4`. Only new usage is priced
  with this row; stored records keep their captured price.
- Sonnet 5.5 (effective 2026-09-28; verified 2026-10-09): input `2`, output
  `10`, cache read `0.1`, 5-minute cache write `2.5`, 1-hour cache write `4`.
- Haiku 5.5 (effective 2026-10-07; verified 2026-10-09) is tiered by prompt
  size. Prompts up to `100,000` tokens (`prompt_le_100k`): input `0.1`, output
  `0.5`, cache read `0.01`, 5-minute cache write `0.125`, 1-hour cache write
  `0.2`. Larger prompts (`prompt_gt_100k`): input `0.5`, output `2.5`, cache
  read `0.05`, 5-minute cache write `0.625`, 1-hour cache write `1`. The prompt
  size counts all input tokens including cache reads and writes, which is the
  gross input the server already uses to select a tier.

OpenAI GPT-5.6 prices are first-party standard API prices per million tokens
effective 2026-07-30 and verified against the [GPT-5.6 Sol](https://developers.openai.com/api/docs/models/gpt-5.6-sol),
[GPT-5.6 Terra](https://developers.openai.com/api/docs/models/gpt-5.6-terra), and
[GPT-5.6 Luna](https://developers.openai.com/api/docs/models/gpt-5.6-luna) model
pages. Astra pricing was verified 2026-09-22 against the
[GPT-6 Astra model page](https://developers.openai.com/api/docs/models/gpt-6-astra).
The standard tier applies through `272,000` input tokens;
above that threshold the full request uses `2x` input/cache-read/cache-write and
`1.5x` output prices:

| Model | Standard Input | Standard Output | Cache Read | Cache Write | >272K Input | >272K Output | >272K Cache Read | >272K Cache Write |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `gpt-6-astra` | `10` | `50` | `1` | `12.5` | `20` | `75` | `2` | `25` |
| `gpt-5.6-sol` | `5` | `30` | `0.5` | `6.25` | `10` | `45` | `1` | `12.5` |
| `gpt-5.6-terra` | `2` | `12` | `0.2` | `2.5` | `4` | `18` | `0.4` | `5` |
| `gpt-5.6-luna` | `0.2` | `1.2` | `0.02` | `0.25` | `0.4` | `1.8` | `0.04` | `0.5` |

These OpenAI entries represent Standard API pricing only. Fast, Batch, and
Flex prices are excluded because current usage identity does not prove the
billable processing mode.

## Validation and Secret Hygiene

- Unit tests should cover catalog membership, metadata resolution, provider
  request payloads, and runtime mappings for newly added models.
- Credential-gated integration tests use `liveProviderTest` from
  `test-support/test-vault`: keys come from the test vault
  (`AUTOBYTEUS_TEST_VAULT` with `RUN_LIVE_PROVIDER_TESTS=1`, see
  [TESTING.md](../../TESTING.md#test-vault)), never from `.env` files or the
  environment. Missing, invalid, quota-blocked, or model-access-blocked
  credentials are reported as skips with their reason rather than catalog
  failures, never as passes.
- GPT-6 Astra and Claude Fable 5.1 support was validated with deterministic
  catalog, synthetic pricing, and mocked request coverage. No paid inference
  request to either target was run or is required for this catalog change.

## Maintenance Checklist for Future Model Additions

1. Re-check current official provider documentation before coding because
   model availability changes quickly.
2. Add the model to the owned catalog file for its surface.
3. Add curated metadata and pricing when the LLM path uses metadata-based
   context/cost reporting.
4. Keep provider-specific request-shape rules inside the provider adapter.
5. Add deterministic unit coverage and minimal credential-gated integration
   coverage when credentials are available.
6. Update this document and any affected module-design docs before delivery.
