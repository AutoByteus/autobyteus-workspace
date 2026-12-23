# Scope Change Request — autobyteus-687 takes the cost budgets (2026-12-14)

- From: Solution Designer (`solution_designer_2b6e326ce3c54dd79c5954d438fd2bd0`), on the founder's instruction
- To: `/project_task_manager`
- Task: autobyteus-687 (package `token-area-per-provider`, branch `codex/token-area-per-provider`)

## The founder's words (this conversation, 2026-12-14)

1. "we should rethink … token management, cost management now … for subscriptions user has no worries at all but when I'm using my API I have a lot of worries … I should be able to set … if I'm using API key … what is the budget for example $200 and when $200 is used up … it should stop that agent … and I'm able to switch … for companies … for employees … I need to set up a hard limit for the token usage."
2. After the Solution Designer's options: "Ask the Project Task Manager to put the budgets in this ticket as well; we need to increase the scope of this ticket."

## What is asked of the PM

- Extend autobyteus-687's scope with the cost budgets: merge autobyteus-668 (token-cost budget that stops or switches a run) into autobyteus-687 under the founder's one-ticket rule, with its files, and update the Task's description and "Done when".
- No other change: the Task stays with this team copy.

## What the budgets mean (the Solution Designer's proposal, not yet approved in detail)

- A budget per API key (for example "OpenAI key: $200 a month"), across every agent that uses it.
- Warning at 80 %; at 100 % no new model call on that key, each affected agent stops with a clear reason; switch to another runtime by hand or through the Model Router.
- Limits stated honestly: a call already running completes; the budget counts AutoByteus's price-list estimate, not the provider's invoice.
- Subscriptions have no money budget.
- Open with the founder: whether per-employee hard limits for companies (enforced on the company's relay node) are in this ticket too, or a later one.

## Ticket state

- Audit done (`audit-report.md`), requirements SR-001, data contract SR-003 (`data-contract.md`) waiting for the founder's yes on the one-time data step (DEC-006). Budgets become new requirements and extend the contract (which key paid for each row).
