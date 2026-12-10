# Tool Schema and Configuration Design and Implementation

**Date:** 2026-01-06
**Status:** Live

## 1. Overview

Tools in Autobyteus support two distinct data ingestion pathways, each requiring a well-defined schema:

1.  **Runtime Arguments**: Arguments passed by the LLM when it invokes a tool (e.g., source code content for a `write_file` tool).
2.  **Instantiation Configuration**: Configuration parameters passed when a tool instance is created (e.g., API keys, result limits).

This document details the unified design for defining, generating, and using schemas for both scenarios.

---

## 2. Goals

- **Discoverability**: Provide clear, accessible schemas so users and LLMs understand exactly what a tool accepts.
- **Consistency**: Use a unified underlying schema model (`ParameterSchema`) for both runtime args and static config.
- **Ease of Use**: Generate schemas from TypeScript `ParameterSchema` definitions (or from Zod via the converter).
- **Flexibility**: Allow tools to be simple (zero-config) or complex (rich validation) without changing the framework core.
- **Validation**: Enable data validation at both instantiation time (config) and runtime (arguments).

**Non-goals**:

- Enforcing a universal config format beyond the internal `ParameterSchema`.
- Automatically converting runtime arguments into configuration settings.

## 2.1 Generic File-Tool Path Contract

The generic local file tools (`read_file`, `write_file`, and `edit_file`) use a
trusted-local path contract.
This is intentionally distinct from the workspace-rooted file-explorer path
boundary and from terminal `cwd` resolution (see `docs/terminal_tools.md`):
terminal tools require any provided `cwd` to be absolute and accept an existing
accessible local directory, including a directory outside the agent workspace;
when `cwd` is omitted, the configured workspace root is used when available,
otherwise the system temporary directory is used. The explicit cwd applies
only to that invocation or process and does not redefine workspace identity or
persist across calls:

- an absolute `path` is used directly and may refer to any local path that the
  server process can access;
- a relative `path` requires an explicit absolute `base_dir` for that single
  invocation;
- when `path` is absolute it takes precedence if `base_dir` is also supplied;
- omitting `base_dir` for a relative path is an error; the resolver never
  falls back to the configured workspace, process `cwd`, or a prior shell
  `cd`;
- `base_dir` is invocation-scoped and does not change agent or shell working
  directory state; and
- configured AutoByteus internal deny paths remain protected after physical
  path resolution, including descendants and symlink traversal.

The path and `base_dir` descriptions are shared across the three native
schemas. Provider-specific formatters must preserve the same precedence and
fallback wording. This contract supports configured skill references and
external project worktrees without introducing a second per-path approval
workflow; tool/run approval remains the separate invocation gate.

## 2.2 `edit_file` Context-Patch Contract

`edit_file` applies context-located hunks in a simplified unified-diff-style
format rather than line-number-located unified diffs. Before constructing a
patch, read the current relevant file region unless it was just read and has
not changed. Copy unchanged and removal lines exactly from that latest content;
do not reconstruct them from memory. After an intervening edit or a
context-match failure, read the affected region again before retrying.

The model-facing canonical patch-field example is:

```diff
@@
-const mode = 'old'
+const mode = 'new'
 const keep = true
```

- Every hunk starts with a bare `@@` line. Each hunk body line starts with one
  space for unchanged context, `-` for a removal, or `+` for an addition.
- Every prefixed hunk body record is one complete logical line even when the
  outer patch string has no final line ending. The parser completes that record
  with `CRLF` when the patch contains `CRLF`, and with `LF` otherwise; already
  terminated patch documents are unchanged.
- Outer patch-string termination is transport framing, not target-file
  semantics. To make changed target content end without a line terminator,
  immediately follow that content record with the exact
  `\ No newline at end of file` marker. This marker is the sole opt-out from a
  changed record's normal line terminator.
- Unchanged and removal lines form the location anchor. Addition-only hunks are
  rejected because they do not identify a safe location.
- The target file is supplied separately through `path`; a patch contains only
  bare context hunks. Do not include Git file headers (`diff --git`, `---`, or
  `+++`), numeric hunk coordinates, or `*** Begin Patch` / `*** End Patch`
  semantic envelopes.
- Each hunk must match exactly one eligible location after the preceding hunk.
  Hunk-specific failures report the one-based hunk index and total.
- Matching tries exact content first, then a whitespace-tolerant retry. The
  complete multi-hunk result is constructed before the file is written, so a
  failed hunk does not leave a partial edit.
- After both strategies fail, missing-context diagnostics conservatively scan
  the complete eligible region for same-length windows with exactly one
  whitespace-tolerant mismatch. A unique result reports only its target range,
  mismatch line, and the two mismatching `-`/`+` excerpts. Zero or multiple
  results expose no source content or target location. Diagnostic candidates
  are never applied or used as retry locations.
- Each completed unique evidence line is capped at 200 Unicode code points,
  including its prefix and any ellipses. Long excerpts use a code-point-aware
  window around the first normalized difference rather than truncating only
  from the end.
- Ambiguous context reports the eligible full-match count but no content or
  location. All public patch failures state that no file changes were written.
- A conventional numeric-decorated header such as
  `@@ -10,2 +10,3 @@` may be accepted as model-output noise, but its coordinates
  and counts are discarded and never affect matching. Schemas, examples, and
  generated prompts must request the bare `@@` form.
- File headers, line labels, semantic patch wrappers, and arbitrary header
  suffixes are not part of the grammar. XML sentinel tags are transport framing
  only and are stripped before the patch reaches this semantic boundary.

Canonical native/XML semantic wording and the patch-field example are owned by
`src/tools/file/edit-file-contract.ts`; XML formatting adds only its sentinel
framing. Patch grammar, matching, candidate classification, and structured
failure facts are owned by `src/tools/file/context-patch.ts`. Bounded public
failure rendering is owned by `src/tools/file/edit-file-patch-diagnostic.ts`.
Path resolution, retry sequencing, existing-file validation, and
write-after-complete-success behavior remain owned by
`src/tools/file/edit-file.ts`.

## 2.3 File-Tool Surface And Stored Tool Names

The supported file-change routes are surgical `edit_file`, deliberate
whole-file `write_file`, and explicit `run_bash`; `read_file` provides file
inspection. The default registry does not define the retired
`replace_in_file` or `insert_in_file` tools and no compatibility alias restores
them.

`read_file` also reads image, audio and video files, chosen by extension
(`src/utils/media-file-kind.ts`; the media branch is
`src/tools/file/read-file-media.ts`). Instead of text it returns a context file,
which the agent loop attaches to the next turn for the model to see. For these
files `start_line`/`end_line` are refused with a message saying the file was
not loaded, `include_line_numbers` is ignored, an
empty file is refused, and a kind the current model's capability marks
`unsupported` is refused with a message saying the file was not loaded
(`unknown` loads). The same path contract and denied paths apply. A text file
is checked by its size first (autobyteus-654): one call returns at most 2 MiB of
text (`READ_FILE_TEXT_LIMIT_BYTES`, `src/tools/file/read-file-text.ts`). A whole
read of a larger file is refused with a message that says to read it in parts
with `start_line` and `end_line`; a line range of a larger file is read as a
stream, never loaded whole, and stops at the limit with the line to continue
from (`[read_file stopped after line N at 2 MiB; continue with start_line=N+1]`),
and a single selected line longer than the limit is refused. Lines keep their
own terminator, so `\r\n` reads back as `\r\n`. A text file within the limit
is read once. A file is refused as binary (PDF, Office documents, archives,
executables) when it contains a NUL byte and is not valid UTF-8; for a file above
the limit the first 64 KiB decide (`READ_FILE_BINARY_PREFIX_BYTES`). Otherwise those
bytes are decoded as UTF-8 text exactly as before, including text with stray NUL
bytes such as build logs. A binary file with no NUL byte at all (rare; 2 of 400
sampled PDFs) is still decoded as text, and a UTF-16 file that starts with a
byte-order mark is refused.

Agent definitions persist tool names as strings. Existing configurations are
not rewritten when a registered tool is removed: the normal AutoByteus resolver
warns and skips an unknown name while continuing to instantiate the remaining
registered tools. A stale name may therefore remain visible until a user edits
the definition, but it is inactive and requires no data migration.

---

## 3. Core Architecture

### 3.1 `ParameterSchema` and `ParameterDefinition`

_File_: `src/utils/parameter-schema.ts`

These classes form the backbone of the schema system:

- **`ParameterDefinition`**: Defines a single field (name, type, description, default, constraints).
- **`ParameterSchema`**: A collection of definitions with logic for validation and serialization (to JSON/XML).

It supports primitive types (`STRING`, `INTEGER`, `FLOAT`, `BOOLEAN`), `ENUM`s, and nested `OBJECT`s/`ARRAY`s.

### 3.2 `ToolDefinition` and Discovery

_File_: `src/tools/registry/tool-definition.ts`

The `ToolRegistry` stores `ToolDefinition` objects which hold providers for both schemas:

- `argumentSchema`: Runtime LLM arguments.
- `configSchema`: Instantiation-time configuration.

These properties are **lazily generated and cached** to minimize overhead at startup.

---

## 4. Part I: Runtime Argument Schema

Argument schemas tell the LLM how to call a tool. They are defined explicitly via `ParameterSchema`.

### 4.1 The `tool(...)` Helper

_File_: `src/tools/functional-tool.ts`

The primary way to define a tool is via the `tool(...)` helper, which wraps a function and uses the provided `ParameterSchema`.

### 4.2 Type Mapping

TypeScript types are mapped to internal `ParameterType`s:

| TypeScript Type              | ParameterType | JSON Schema |
| ---------------------------- | ------------- | ----------- |
| `string`                     | STRING        | string      |
| `number` (integer)           | INTEGER       | integer     |
| `number` (float)             | FLOAT         | number      |
| `boolean`                    | BOOLEAN       | boolean     |
| `Record<string, unknown>`    | OBJECT        | object      |
| `Array<T>`                   | ARRAY         | array       |
| `enum` / string union        | ENUM          | string      |

### 4.3 Parameter Metadata (TypeScript)

To provide rich metadata without boilerplate, tools define a `ParameterSchema`
with `ParameterDefinition` entries.

**Mechanism**:
The schema captures description, default values, and requiredness.

**Example**:

```ts
import { tool } from 'src/tools/functional-tool';
import { ParameterSchema, ParameterDefinition, ParameterType } from 'src/utils/parameter-schema';

const argumentSchema = new ParameterSchema();
argumentSchema.addParameter(new ParameterDefinition({
  name: 'username',
  type: ParameterType.STRING,
  description: 'Unique identifier for the user',
  required: true
}));
argumentSchema.addParameter(new ParameterDefinition({
  name: 'is_admin',
  type: ParameterType.BOOLEAN,
  description: 'Grant admin privileges',
  required: false,
  defaultValue: false
}));

const createUser = tool({
  name: 'create_user',
  description: 'Create a user',
  argumentSchema
})(async (_context, username: string, isAdmin: boolean) => {
  // ...
});
```

### 4.4 Flow: From TypeScript to LLM

1.  **Developer**: Writes a `tool(...)` function with a `ParameterSchema`.
2.  **Decorator**: Registers the schema as a `ToolDefinition`.
3.  **Registry**: Stores it in `ToolRegistry`.
4.  **Provider schema path**:
    - `LlmPhase` asks the agent's tool search (`AgentToolSearch`, section 4.8)
      for the request's tool definitions only when the agent has tools, and
      passes the same condition to `LlmStreamingResponseHandler` as its explicit
      tool-call gate.
    - `ToolSchemaProvider` resolves the provider-aware native schema formatter:
      Anthropic, Gemini, or the OpenAI-compatible function-tool envelope used by
      the remaining supported provider paths. `formatDefinitions` formats given
      definitions (the agent's tools' own, and its `search_tools` and `call_tool`);
      `buildSchema` formats registered tools by name, for library users who ask
      for a registered tool's schema directly. Both use the same formatter choice.
    - `LlmPhase` supplies the resulting array through the provider request's
      native `tools` field. With zero tools it sends no schema field.
5.  **LLM**: Receives provider-native tool metadata. Tool definitions are not
    rendered into system-prompt instructions, examples, XML, sentinel blocks,
    or another model-authored text protocol.

Structured provider-native calls are the only supported model-to-tool
invocation channel. Assistant text is not parsed into invocations.

### 4.5 OpenAI-Compatible Function Tool Schemas

_Files_: `src/tools/usage/formatters/openai-json-schema-formatter.ts`,
`src/tools/usage/formatters/openai-tool-schema-normalizer.ts`

OpenAI-compatible providers such as LM Studio and custom OpenAI-style endpoints
use the function-tool envelope:

```ts
{
  type: 'function',
  function: {
    name: tool.name,
    description: tool.description,
    parameters
  }
}
```

Before the schema is returned, `normalizeOpenAiToolParameters(...)` recursively
closes JSON object schemas that declare their `properties` by setting
`additionalProperties: false`. This applies to the top-level `parameters` object
and nested object schemas produced from `ParameterSchema`. An object that
declares no properties (an `OBJECT` parameter without an `objectSchema`, such as
`call_tool`'s `arguments`) is free-form and stays open: closing it would allow
only `{}`.

Strict function tools remain intentionally gated off by default. Current
`ParameterSchema` optional fields remain optional by being omitted from
`required`; enabling `function.strict: true` safely would require a future
nullable-required optional-field conversion. The normalizer therefore rejects
attempts to enable strict mode until that transform exists.

The OpenAI Responses API treats an omitted `strict` as `true`, unlike Chat
Completions, where it defaults to `false`. With strict mode on, GPT-5 models fill
every optional argument of every tool (for example `start_line`/`end_line` on an
image read). `OpenAIResponsesLLM.normalizeTools` (`src/llm/api/openai-responses-llm.ts`)
therefore sends every function tool with `strict: false`; only a tool passed in
already in Responses shape with its own `strict` keeps that value.

### 4.6 MCP-Origin JSON Schema Mapping

_File_: `src/tools/mcp/schema-mapper.ts`

Configured external MCP tools are imported into the AutoByteus tool registry by
mapping their MCP JSON Schema input schemas into `ParameterSchema`. The mapper
preserves direct JSON Schema primitive/object/array types and also unwraps
nullable single-type forms before choosing the AutoByteus `ParameterType`.

Supported nullable forms include:

- `anyOf` / `oneOf` with exactly one non-null branch, such as
  `{ anyOf: [{ type: "array", items: { type: "string" } }, { type: "null" }] }`.
- JSON Schema type-array shorthand with exactly one non-null type, such as
  `{ type: ["array", "null"], items: { type: "string" } }`.

The mapper keeps outer property metadata such as `description`, `default`, and
basic constraints while using the non-null branch for type-specific mapping.
This matters for configured MCP media tools such as `generate_video`, where
`input_images`, `input_audios`, and `input_videos` are optional nullable arrays
of strings and must be exposed as arrays, not strings.

True multi-type unions with more than one non-null branch are not guessed into
one arbitrary `ParameterType`; until `ParameterSchema` has first-class union
support, those schemas follow the mapper's conservative unsupported-schema
fallback behavior.

### 4.7 Provider Schema Extensions

Provider-specific schema changes belong in the retained native formatters or in
the provider adapter that owns request legality. Do not add prompt examples,
text-call syntax formatters, per-tool manifest overrides, or a parallel schema
registry. `write_file` and `edit_file` live streaming is a response-display
projection and does not change their authoritative provider-native schemas.

### 4.8 Tool Search: Listed And Searchable Tools

_Files_: `src/agent/tool-search/agent-tool-search.ts`, `search-tools-tool.ts`,
`call-tool.ts`

An agent's requests do not have to carry every tool it has. `AgentConfig.listedToolNames`
names its **listed** tools; every other tool is **searchable** (see `GLOSSARY.md`).
The server sets it for native runs to the base tools (`run_bash`, `read_file`,
`edit_file`, `write_file`). `null` (the library default) lists every tool, as before.

- **A tool's definition.** `AgentToolSearch` takes the definition of a tool the agent
  has from the agent's own tool instance (`BaseTool.definition`: tools created from
  the registry carry the registry's definition, and a per-run tool such as an
  application tool sets its own); only an instance that carries none is described by
  the registry's definition of the same name, and a tool with neither is left out
  with a warning. So per-run tools that no registry holds are searched and listed
  like any other tool, and a per-run tool shadows a registered one of the same name.
- **The request's tools.** The agent factory creates one `AgentToolSearch` per agent,
  from the listed names and the agent's tools at creation. When the agent starts with
  at least one searchable tool, every request carries the listed tools it has (in
  `listedToolNames` order), then `search_tools` and `call_tool`, and nothing else. The
  set is the same for the whole run: a search, a found tool's call, and tools added to
  or removed from the agent (`Agent.replaceTools`) change only what search finds, so
  the provider's cached prefix and prefix-bound reasoning stay valid. `search_tools`'
  description names the searchable tools as they were when the agent was created; a
  tool added later is announced by the tools-updated notice and is searchable too.
- **Search.** `search_tools({query})` runs in process over the agent's current
  searchable tools: exact names in the query return those tools; otherwise words are
  matched against names, argument names and descriptions. At most 5 results, each
  with its full definition in the OpenAI function form (`{name, description,
  parameters}`), appended to the conversation as the tool result. It takes the agent's
  tool instances as they are when it runs (`search(query, tools)`).
- **Call.** The model calls a found tool with `call_tool({name, arguments})`. When the
  stream ends, `LlmStreamingResponseHandler` turns a `call_tool` call whose arguments
  are exactly `{name, arguments}` into that tool's invocation, with the same id and
  `calledThrough: 'call_tool'`. From then on it is that tool: argument validation,
  approval, external results, lifecycle events, the segment's END metadata and the
  result name the real tool. Any other `call_tool` call stays a `call_tool` invocation,
  and the `call_tool` tool answers with how to call it.
- **A call whose arguments do not fit.** A tool that finds a call's arguments do not
  fit its argument schema throws `ToolArgumentsError` (`BaseTool`'s argument check does;
  so does the server's application tool for the shared gateway's refusal); its message
  names the problems (for `BaseTool`, the plain message of
  [section 4.9](#49-argument-coercion-and-the-refusal-the-model-reads)). The tool
  result the model reads is that message alone, without the `Error preparing tool …`
  prefix that the log and the diagnostic event keep. When the call was made through
  `call_tool`, the model mostly has
  not seen the tool's schema (a searchable tool's is only in a search result), so the
  tool phase appends one line to the error result:
  `The argument schema of '<tool>': <the definition, as search_tools returns it>. Call it
  again through call_tool with arguments that match it.` (`AgentToolSearch.argumentsMismatchHelp`).
  The rule is the route, not the tool's kind: any tool the agent has, listed or
  searchable, gets the line when it is called through `call_tool` (a tool the agent does
  not have gets none). A direct call, including a listed tool called under its own name
  (its schema is in every request), gets no such line, and any other preparation failure
  keeps its `Error preparing tool …` text.
- **Memory.** Raw traces (run history, Work Journal, memory search) record the real
  tool, with `called_through` on the `tool_call` trace. The working context sent back to
  the model keeps the call as the model made it: a `call_tool` call and a result named
  `call_tool`, on every provider. The model's form is derived only by the call-tool
  contract (`toModelToolCall`).

### 4.9 Argument Coercion And The Refusal The Model Reads

_Files_: `src/tools/base-tool.ts`, `src/tools/tool-argument-json-text.ts`,
`src/tools/tool-argument-feedback.ts`, `src/agent/loop/tool-phase.ts`

`BaseTool.prepareExecution` coerces each argument by its declared parameter, then
validates it; every native tool, and `GenericMcpTool` for a configured MCP server's
tool, goes through it. Coercion turns text into the value the parameter declares:

- A string for an `INTEGER`, `FLOAT` or `BOOLEAN` parameter becomes that number or
  boolean when it spells one.
- **A list or object written as JSON text** (`"[\"/a.md\"]"` for an `ARRAY`,
  `"{\"a\": 1}"` for an `OBJECT`): a string whose trimmed text parses as JSON of the
  declared type is replaced by the parsed value, which is then coerced like one that
  arrived parsed (an object's properties, an array's object items). Text that does not
  parse, or parses to another type (`"{}"` for a list, `"[1]"` for an object), is left
  as it is and refused; nothing is split or guessed (`"a.md, b.md"` is refused). An empty
  string for an `ARRAY` stays `[]`, as before. A `STRING` parameter keeps JSON-looking
  text (`"[1,2]"`) untouched: the rule reads the declared type only.
- `jsonTextOfType(text, 'array' | 'object')` in `tool-argument-json-text.ts` is the one
  owner of "text that spells a list or an object": it returns the array or plain object
  the text spells, else `undefined`. `valueOrJsonText(value, type)` applies it to a value.
  A tool whose own parser runs before `BaseTool` on a parser shared with its MCP adapter
  calls it for its list and object fields (the server's project-task, computer and
  `send_message_to` parsers; see the server's `agent_tools.md`, *Tool Arguments Written
  As JSON Text*), so every surface accepts the same text.

When validation refuses the arguments, `BaseTool` collects the problems (`missing`,
`type`, `enum`, `pattern`; the accept/refuse rules did not change with the wording) and
throws `ToolArgumentsError` whose message `toolArgumentsRefusal(toolName, problems)`
(`tool-argument-feedback.ts`, the one owner of the wording) writes for every native
tool:

```text
send_message_to was not run: its arguments do not fit.
- reference_files must be a list of strings, for example ["text"]; you sent a string "notes.md". Send the list itself, not text.
Call send_message_to again with corrected arguments.
```

One line per problem: what the parameter must be in plain words (`a whole number`,
`a number`, `true or false`, `one of: a, b`, `a string matching <pattern>`, `a list of
strings`, `an object with <first three properties>`), a correct JSON example for a list
or object, what was sent (`a string "<first 60 characters>…"`, `a number`, `a list`,
`an object`, `null`), and for a list or object sent as text, `Send the list itself, not
text.`; a missing required parameter reads `- <name> is required: <expected>.`
`ToolPhase.prepareToolExecution` answers a `ToolArgumentsError` with this message
alone (`call_tool` calls still get the schema line of section 4.8); the tool log and the
diagnostic event keep the prefixed text and the stack. The model's prompt renderer still
labels every failed tool result with `Error: `.

---

## 5. Part II: Instantiation Configuration Schema

Configuration schemas tell the developer (or application builder) how to configure a tool instance.

### 5.1 `ToolConfig`

_File_: `src/tools/tool-config.ts`

A simple wrapper `ToolConfig(params: Record<string, unknown>)` used to pass raw configuration data into tool constructors.

### 5.2 Defining Configuration

Tools implement the `getConfigSchema()` class method to declare their options.

**Example**:

```ts
class SearchTool extends BaseTool {
  static getConfigSchema(): ParameterSchema | null {
    const schema = new ParameterSchema();
    schema.addParameter(new ParameterDefinition({
      name: 'max_results',
      type: ParameterType.INTEGER,
      description: 'Maximum number of search results',
      required: false,
      defaultValue: 5,
      minValue: 1,
      maxValue: 50,
    }));
    return schema;
  }
}
```

### 5.3 Passing Configuration

Configuration is passed during instantiation:

**1. Direct Instantiation**:

```ts
const searchTool = new SearchTool(new ToolConfig({ max_results: 5 }));
```

**2. Via Registry**:

```ts
const tool = registry.createTool('SearchTool', new ToolConfig({ max_results: 5 }));
```

### 5.4 Validation Strategy

Validation is optional but supported via `ParameterSchema.validate_config`.

**Recommended Pattern**:

```ts
constructor(config?: ToolConfig) {
  super(config);
  const schema = (this.constructor as typeof SearchTool).getConfigSchema();
  if (schema && config) {
    const [isValid, errors] = schema.validateConfig(config.params);
    if (!isValid) {
      throw new Error(`Invalid config: ${errors.join(', ')}`);
    }
  }
}
```

---

## 6. Best Practices for Tool Authors

1.  **Separation of Concerns**: Use `getConfigSchema()` for _static_ setup (keys, limits) and `tool(...)` arguments for _dynamic_ LLM inputs.
2.  **Sensible Defaults**: Always provide defaults where possible to allow zero-config usage.
3.  **Rich Descriptions**: Use `ParameterDefinition.description` for arguments and detailed descriptions for config params. This is the primary UI for the LLM and the developer.
4.  **Use Enums**: For discrete choices, use TypeScript `enum`s or string unions in arguments or `ParameterType.ENUM` in config to enforce correctness.

---

## 7. Future Extensions

- **Developer Tooling Integration**: A programmatic or server/web-owned surface
  to list available tools and their required config options.
- **Declarative Specs**: A top-level YAML/JSON spec to wire up tools and config without writing TypeScript instantiation code.
- **Auto-Validation**: Adding a flag to `ToolRegistry.create_tool` to enforce config validation automatically.
