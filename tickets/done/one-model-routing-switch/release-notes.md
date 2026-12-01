## Model Routing: one switch

### What's changed

- **One switch for automatic runtime choices.** Settings → Model Routing now has a single switch. When it is on, the Model Router chooses the runtime and model in two situations: for delegated agents that have no usable default, and for a run whose runtime reaches its usage limit, which then continues on the runtime the router picks. The page explains in plain words what on and off mean.
- **The separate "Switch runtime when a usage limit is reached" switch is gone.** Switching at a usage limit now follows the Model Routing switch.
- **When Model Routing is off, nothing is chosen automatically.** A run that reaches its usage limit stops with the runtime's own message, and you change its model in the run's Settings. A delegated agent whose default model ran out recently starts on that default, as before.
- **The Model Router now answers switch requests.** It picks from the runtimes and models usable at that moment, prefers what you taught it and what the agent used before, and gives a reason. If it does not answer in time, the agent continues on the runtime it used most.

### What you need to do

- Nothing, unless you turned off "Switch runtime when a usage limit is reached" while Model Routing was on. That setting is no longer read: with Model Routing on, a run that reaches its usage limit now switches runtime. To stop that, turn Model Routing off. The old setting stays listed under Settings → Server Settings as a custom setting, and you can delete it.
