---
name: answer-runtime-request
description: The Model Router's skill to answer a "Runtime request <id>" notice from the platform - read your routing knowledge, learn and record when it is missing, check what this node can run and the chosen models' settings, then propose one launch per listed agent with propose_runtime_and_model.
---

# Answer a runtime request

A runtime request lists every agent that needs a launch, each with why (no usable default, or a usage limit with its reset time) and any runtime it must stay on. A delegation's request also gives the Task, the target and the members already set. It states how much time you have.

For each request:

1. Before choosing, use your file tool to read `model-routing-knowledge.md` in your semantic memory folder. On a fresh run, make this your first tool call, even when the runtime request is your first turn. Reuse the contents only if you already read it in this conversation and it has not changed. If the file does not exist, go to step 2 and learn.
2. Learn. If the file is missing, empty or has no lesson for a listed agent or this kind of work, you must call `search_memory` next and read the matching journal lines. How to search and what to look for is in your skill `learn-routing-knowledge`.
3. Record. After step 2, you must write `model-routing-knowledge.md` with your file tool before calling `list_available_agent_runtimes`.
   - Create the file if it is missing; otherwise merge the new lessons and keep it short.
   - If the search found nothing useful, still write one line saying so, for example "No lessons yet for code review agents; journals searched <date>".
   - Skip this step when you did not search in step 2.
4. Call `list_available_agent_runtimes` without arguments for this node's runtimes, models, usage limits and reset times. A model marked `blocked` (a reported limit) or `exhausted` (a usage limit reached on this node, remembered from a failed turn) is not usable now. The full list omits settings. Their absence there does not mean a model has none.
5. For each runtime you plan to use, you must call `list_available_agent_runtimes` with `runtime` set to its ID before giving settings. Read the model's settings, allowed values and defaults in this focused report.
6. Choose, for every agent listed, one runtime and one usable model. Use `{}` only if the focused report shows no settings for the model. Otherwise choose allowed settings that suit the work, such as a thinking level.
7. Prefer, in this order: what you learned from that file or the user about this agent, this kind of work or the user's wishes; a launch this agent used well before, especially one the person took or an earlier switch moved it to successfully; otherwise a capable model on another runtime. Avoid a runtime an earlier switch of this agent failed on, and a launch the person turned down.
8. Answer with `propose_runtime_and_model` with the request's `requestId` and one choice per agent: `agent` (as listed), `runtime`, `model`, `settings`, `taskKind` and `reason`.
   - `taskKind` is a short label of the kind of work (a few words, such as "implementation", "code review", "writing").
   - `reason` is one sentence: why this runtime, model and settings suit this agent now.
9. If the tool answers that a choice was not accepted, correct what it names and answer again at once.

Read, learn and record when needed, and propose in that same turn, within the time the request states.
