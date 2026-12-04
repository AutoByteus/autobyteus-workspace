# Proposed framework Task: application configuration and secrets through the platform vault

- From: Solution Designer, Task autobyteus-36 (Lead Radar application, framework evaluation finding FW-001)
- Date: 2026-11-30
- The user's decision (Ryan, 2026-11-30, in the Solution Designer's conversation): "Yes … since we have the vault service … why don't we let this vault functionality also be used by the application as well, because this can be considered as a core functionality from the platform itself." Earlier, the same conversation: without custom configuration on the pre-entry setup page, applications "will be kind of quite limited".

## Problem (evidence)

- The host-managed setup page before entering an application configures execution resources only: agent or team, runtime, model, model config, workspace, member overrides (`autobyteus-application-sdk-contracts/src/execution-resources.ts`). An application cannot declare its own settings.
- The server secret vault has no application consumer. Its consumers are `llm`, `llmMetadata`, `search`, `media`, `agentRuntime`, `providerRelay`, `mcpServer` and `integration` (`autobyteus-server-ts/src/secret-management/domain/secret-id.ts`). So an application that needs its own key (a search API, a CRM, payments) has no safe place for it. It would have to collect and store the key itself, which is the unsafe pattern the platform should prevent.
- Lead Radar avoids the problem only because ChatGPT and Claude subscriptions bring their own web search. Most customer applications will need configuration.

## Intended outcome

1. **Declaration.** An application declares configuration fields in `application.json`: a key, label, help text, kind (text, number, boolean, choice, multi-choice, secret), required or optional, a default, and simple validation (pattern, range, options).
2. **Setup page.** The setup page renders these fields next to the existing runtime and model choice. Missing or invalid required fields block entry with the reason, as an invalid launch setup does today. The form stays reachable later from the in-app side panel.
3. **Storage.** Non-secret values are stored as the application's host-managed settings. Secret values are stored in the platform secret vault under a new application consumer (application ID plus field key). The UI shows only "set" or "not set", with Replace and Remove, and never shows a value back.
4. **Access.**
   - The application's backend reads settings, and resolves a secret only at the moment it uses it.
   - The application's frontend can read non-secret settings, but never secrets.
   - Secrets never appear in logs, notifications, artifacts or exported packages.
   - Removing the application removes its stored values and secrets.
5. **Agents never see secrets.** When an agent needs an external service, the application exposes an app-owned tool whose backend handler calls the service with the secret and returns only the result. Document this pattern.
6. **Docs and sample.** Update `docs/custom-application-development.md`. Lead Radar becomes the first user, with optional settings such as the disclosure name and role, draft tone, platforms, maximum leads, and an optional Tavily key.

## Possible later scope (not required in the first version)

- A "test this key" validation hook from the application backend.
- Declared required runtime capabilities, for example web search, with a warning when the chosen runtime lacks one.
- OAuth-style "Connect" for services, building on the existing integration credential proxy (GitHub).

## Notes for the worker

- It changes the application manifest contract, the setup page, the secret vault's consumers and the backend SDK context, so it needs its own requirements and design with review.
- The application manifest is not one of the frozen cross-version contracts in DESIGN.md rule 9, so a clean cut applies.
- It does not block autobyteus-36: Lead Radar's build continues as designed, and adopts the feature when it lands.
