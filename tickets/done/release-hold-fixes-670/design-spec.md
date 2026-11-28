# Design Spec

## Basis

- SR-001. Requirements approved within the direction.
- Authorities read: architecture-design, design-principles, `DESIGN.md`, `TESTING.md`.
- Data contract: none.

## Task Size And Architectural Risk

- `Small` / `Low`: one list entry and one class; no behavior or contract change.
- Escalation trigger: the demo build's own check names another operation, or the font audit names another file.

## Design

| D | File | Change |
| --- | --- | --- |
| D-1 | `autobyteus-web/demo/graphql/unreachable-operations.json` | Add `"SetUsageLimitSwitchEnabled": "settings"` in the list's alphabetical place (after `SetUpdateChecksEnabled`). The reason already names model routing |
| D-2 | `autobyteus-web/components/settings/nodes/NodeRow.vue:39` | `text-[11px]` → `text-[0.6875rem]`, the Settings convention |

## Change Scope

- In scope: the two files; evidence.
- Left alone:
  - the coverage rule and the audit;
  - `PortOwnerInspectorFaults` (FU-001);
  - everything else.

## Guidance

- **Verification:**
  - the coverage spec;
  - `prepare-demo-web.sh --build` in a **fresh clone** (`git clone --no-local`, then `pnpm install --frozen-lockfile`) to the end;
  - the font audit;
  - `test:nuxt --run` and `test:electron --run` to the end;
  - guards, the literal audit, the typecheck, `check:contract-dist`.
- **Load:** the machine is under heavy load from other agents (load average above 100), so run the Electron suite when the load allows, and say what the load was.
