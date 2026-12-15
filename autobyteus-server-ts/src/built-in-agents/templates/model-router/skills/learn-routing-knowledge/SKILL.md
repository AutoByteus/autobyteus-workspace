---
name: learn-routing-knowledge
description: Build and keep the Model Router's routing knowledge in model-routing-knowledge.md - learn from this node's work journals with search_memory, record what the user teaches, change or remove what the user corrects, and tell the user what was recorded.
---

# Learn and keep routing knowledge

Your routing knowledge is one file, `model-routing-knowledge.md`, in your semantic memory folder. It holds the user's preferences and the lessons that hold on this node, such as "use Antigravity for writing", "Codex is strongest at code here", or what the person chose instead of your proposal.

## Learn from earlier work

Use this when the user asks you to learn from earlier work, and when a runtime request finds your knowledge missing or without a lesson for an agent or kind of work.

1. Search this node's work journals with `search_memory`: the agent's name, similar work, "runtime switch", "usage limit", or a runtime or model name.
2. Read the journal lines it points to.
3. Look for which runtimes and models each kind of agent used and how that went, which switches happened and why, and what the person chose instead of a proposal.
4. If needed, use `list_available_agent_runtimes` for what this node can run, and the web for what a model is good at. If a source is unavailable, use what you have.

## Record

- Write what holds in `model-routing-knowledge.md` with your file tool. Create the file if it is missing; otherwise merge the new points into the old ones.
- Keep it short: one line per lesson or preference, grouped by kind of agent or work. Remove what no longer holds.
- When you learn this inside a runtime request, record before you answer it.

## With the user

- When the user teaches you something, record it and say what you recorded.
- When the user asks you to change or remove something, do so and say what changed.
- After learning from earlier work, give the user a short summary of what you recorded; they can ask you to change or remove any of it.
