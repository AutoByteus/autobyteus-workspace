# Documentation sync — autobyteus-771

DR-001 · Large / High · independent review. Bootstrap a3492e07f0; validated on 9498dbb4fc; integrated 7fa69d388f in 7d092ca6bc. See [rerun evidence](evidence/delivery/integrated.log).

The records in 89cc044395 include the approved contract and reviewers' material. Several module descriptions still reflected earlier decisions. Checked against the actual settings reader, request text, agent template, queue, proposal store, deadlines, peer client and both pickers. **Updated**:

- [Model Routing contract](../../../docs/model-routing-contract.md): clarify the app picker exception to shared selection (DEC-031), knowledge misses and externally timed calls. No change to intended behaviour. [Glossary](../../../GLOSSARY.md): what a request includes, where runtime facts come from and when a card stops asking.
- Server modules under `autobyteus-server-ts/docs/modules/`: `model_routing.md` covers the new minutes setting/mutation, request and queue budgets, the two skills, autonomous learning, proposal write and restart repair, app read cap and tests. No fixed 40-second routing rule, no injected history, no user-only learning step. `remote_collaboration.md` covers the start budget and missing launch; `agent_runtimes.md` separates provider blocks from remembered exhaustion; `run_events.md` identifies the gate reader. `agent_tools_mcp_server.md` names the single proposal tool; old submit names remain for journal rendering only.
- Web docs: `settings.md` covers the time selector and approval scope. `agent_execution_architecture.md` corrects the picker window. Implementation's agent tools, run events, peer transport and UI docs otherwise stand.

Reviewed DESIGN.md (ownership, clean cuts and persisted data), TESTING.md (impact, catalog, clean environment, release runner limits) and RELEASE.md (target, pre-tag checks and publication). This change needs no new global rule. Feature details stay in the contract, module guides and test headers. No documentation blocker.
