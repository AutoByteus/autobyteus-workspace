# Prerequisite Task proposals — from autobyteus-36 (Lead Radar)

Found by validation (API-REV-001) and classified by the code reviewer's failure-origin review (CRR-003, `code-review-report.md` "Round 3"). Both are AutoByteus platform defects that predate Lead Radar and affect every application. Lead Radar needs no change for either. `autobyteus-36` waits for both (requirements-doc.md Prerequisites P-1, P-2).

## P-1: Application tools are discoverable on the native AutoByteus runtime

**Problem.** An agent on the native AutoByteus runtime cannot discover its application's tools.
- `search_tools` lists the tools in its description, but searching for one answers "No searchable tool matches submit_profile".
- `call_tool` by name works, but when the guessed arguments do not match, the error returns no schema.
- So a real model never learns the tool's input and fails at its first tool call. This happens with any model on that runtime: Nebius, OpenAI-compatible or local.

**Cause.** `autobyteus-ts/src/agent/tool-search/agent-tool-search.ts`, `search()` (l.79-83), resolves each name through `defaultToolRegistry`. Application tools are per-run `BaseTool` instances built by `autobyteus-server-ts/.../application-agent-tools/application-agent-tool-composer.ts`, and they are never registered there.

**Evidence.**
- `evidence/api-e2e/API-27-live-native-real-model.log`, `API-27-model-exchange-{qwen,gemma}.log`.
- Two tool-capable local models (qwen3.6-35b-a3b, gemma-4-26b-a4b): one reported the tools missing; the other looped for 600 s.

**Blocks.** In Lead Radar: AC-008 a with a real agent, and DEC-009 (Nebius Token Factory and other API-key models). In general: every application's agent on the native runtime.

**Suggested Task.** On the native runtime, `search_tools` finds the tools the running agent actually has, including per-run application tools, and returns their schemas. A `call_tool` schema mismatch returns the expected schema.

**Done when:**
- a native-runtime agent with a real tool-capable model finds an application tool through `search_tools` and calls it successfully;
- tests cover per-run tools that are not in the default registry.

## P-2: An application whose default slot cannot run stays configurable

**Problem.** On a node without a Codex login, an application whose bundled default slot uses Codex is quarantined at import:
- the slot routes (GET and PUT), every query and every command answer 503;
- Studio shows "Unable to load application setup … Codex App Server authentication is unavailable: no logged-in account." and disables Enter.

The setup page that would let the user pick Claude or an API-key model is the thing that is blocked.

**Cause.**
- `application-definition-runtime-readiness.ts:67-72` turns a non-RUNNABLE default slot into a "setup required" diagnostic.
- `application-platform-lifecycle.ts:111-117` then quarantines the application. This dates from `6950a24e1b` (autobyteus-296).

**Evidence.** `evidence/api-e2e/API-24-no-codex-login-quarantine.log`, `screenshots/API-24-no-codex-login-{list,app}.png`.

**Blocks.**
- In Lead Radar: AC-002 / SCN-002 for every user without a Codex login, AC-010 (Claude), and DEC-009.
- In general: any application with a bundled default whose runtime is not available on that node. The framework expects a complete bundled default.

**Suggested Task.** A slot that is not runnable leaves the application's setup usable:
- the setup page and the slot routes load;
- they say what is missing;
- the user can choose another runtime and model, and save.

Only entering and launching stay blocked until the slot can run. Quarantine stays for real definition errors.

**Done when:**
- on a node without a Codex login, the user opens Lead Radar's setup, switches the slot to Claude or a native model, saves, and enters;
- tests cover a non-runnable default slot.

## After both

The Solution Designer resumes `autobyteus-36` where it stopped:
1. the next implementation round (CR-004 already fixed, plus AC-014's wording);
2. API/E2E reruns API-24 and API-27;
3. a full run with a real non-Codex model.

DEC-017 and DEC-018 are then revisited: AC-010 still needs a Claude login, and the Nebius run a key, both assigned by Ryan.
