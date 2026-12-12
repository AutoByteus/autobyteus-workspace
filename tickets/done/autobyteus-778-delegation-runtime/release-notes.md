## Choose a model when delegating work

Agents can now use `runtime_model` in `delegate_task` to choose a runtime, model and optional settings for a new local agent or team. A choice for a named member takes priority over the team choice. For example, a planner can ask one reviewer to use higher reasoning effort without changing the team's saved defaults.

An explicit choice skips Model Routing for that delegation. If a choice is invalid or blocked, nothing starts and the agent gets a reason and a way to correct it. Leave the choice out for the usual routing behavior, for work on another node or when assigning work to an existing run.

On desktop and phone, the launch list under the tool call shows which runtime and model each agent started with and who chose it. Reopen the conversation to see the same list, or check the source in the delegated run's Settings.
