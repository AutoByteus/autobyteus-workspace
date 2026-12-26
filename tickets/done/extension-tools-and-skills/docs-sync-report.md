# Docs Sync Report: extension-tools-and-skills

## Scope

- Trigger: `/code_reviewer`, ready for delivery again (CRR-005), delivery round `DR-002`
- Bootstrap base: `origin/personal` `5e77d09f71`
- Integrated state used: core `86e6955ef8`, containing `origin/personal` `6a9444ac13` (beta.12); extensions `899aae1`;
  agents `d9fab51`
- Post-integration verification reference: `implementation-handoff.md` Checks Run (IMP-01 to IMP-24), API/E2E round 2

## Long-Lived Docs Reviewed

The ticket already updated `GLOSSARY.md`, `TEST-CATALOG.md`, `docs/design-cases.md`, the server module docs
(`extensions.md`, `agent_definition.md`, `agent_packages.md`, `agent_tools.md`, `personal_settings.md`,
`skill_update_notices.md`, `skills.md`, `tool_list_updates.md`, the index; `desktop-control.md` removed), the contract 8
fixture notes, the web docs (`agent_management.md`, `chat.md`, `settings.md`, `skills.md`, `tools_and_mcp.md`) and, in
the extensions repository, `README.md`, `DESIGN.md` and the Desktop Control skill.

Checked on the merged state: no link to the removed module doc; the remaining mentions of contract version 7 and the
role `desktop-control` are history and say so. `DESIGN.md`, `TESTING.md`, `RELEASE.md`: no change needed.

## Docs Updated By Delivery

| Doc Path | Type | What Changed | Why |
| --- | --- | --- | --- |
| extensions `README.md`, "Desktop Control's order" | Correction | Contract version 8 for 2.0.0, a version-neutral tag name, `agentTools` in the entry | It still described the 1.0.0 release and its `provides` field |

## Removed / Replaced Components Recorded

The role `desktop-control` and the six tools built into AutoByteus: replaced by the extension's own tools and skill
(`extensions.md`, extensions `README.md`).

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalization and release (DEC-007)
