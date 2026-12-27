# Design Notes

This directory contains focused architecture/design decisions for `autobyteus-server-ts`.

## Documents

- `collaboration_model.md` — canonical model for runs, membership vs delegation, messaging, Task ownership and run storage
- `runtime_switch.md` — canonical behavior of an agent runtime switch: stop, update, hand over; what the platform does not do
- `node_access_model.md` — canonical model for who may reach a node: network admission, credentials of every client kind, route permissions, refusals, and the scenario contract tests check
- `data_migration_guideline.md` — canonical policy for persisted app-data migrations
- `startup_initialization_and_lazy_services.md`
- `agent_websocket_streaming_protocol.md`
- `mandatory-processor-defaults.md`
- `streaming_parsing_architecture.md`
- `terminal_service_unification.md`
- `codex_raw_event_mapping.md`
