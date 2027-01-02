# Builder pages

Agent Builder and App Builder start ordinary Agent and Team runs. The node records **which page
started a run**, independently of the definition used. The nullable GraphQL field `builderPage`
takes `AGENT_BUILDER` or `APP_BUILDER`. A regular chat, including one with a builder, has no page.

## The record

One file per page, with the same shape. The Agent Builder file stays where it was. Downgrading
does not put App Builder conversations under Agent Builder.

- `<app data>/agent-builder/agent_builder_runs.json`
- `<app data>/app-builder/app_builder_runs.json`

```json
{ "runs": [ { "kind": "agent_team", "runId": "agent_package_creator_team_5b1e" } ] }
```

| Field | Meaning |
| --- | --- |
| `runs[].kind` | `agent` or `agent_team` |
| `runs[].runId` | The top-level run that was started on the page |

- `BuilderPageRunService` is the only writer. It reads the file once, when the server is composed, before any run is
  restored or listed; both the app's server and the standalone application host compose it.
- Runs are only appended, under the file's lock, with an atomic replace. An entry whose run was deleted, or was never
  created, matches nothing.
- An invalid entry is skipped with a warning and is gone with the next write. A file that can't be read at all is moved
  aside (`agent_builder_runs.unreadable-<time>.json`) and logged at the server's start: its conversations are then
  listed as ordinary runs, and new ones are recorded normally.
- No migration. An app version that does not know the file lists these runs as ordinary runs.

## Starting a run on the page

`CreateAgentRunInput` (`createAgentRun`, `prepareAgentRun`) and `CreateAgentTeamRunInput` take an optional
`builderPage`. Run creation records the run through the port `run-history/domain/builder-page-runs.ts`
before it writes any of the run's own records; when the run can't be recorded, the start is refused. A run is never
started on the page without its mark.

A Team run takes an optional title, `initialSummary`, as an Agent run does. The page gives it when an agent or team to
improve or an app is chosen; without one the first message is the title, as for every run.

## Reading

`RunHistoryItem` and `TeamRunHistoryItem` carry `builderPage`. The web lists such runs below the page's menu
item. Two rules of [run history](./run_history.md) leave them alone: they take none of the places of the listing limit,
and "Archive all" of an agent in a folder leaves them.

The record says nothing about the builder's category. A normal chat with the builder is not recorded and is listed with
the other runs.

## Source

- `src/builder-pages/`: the store and its owner
- `src/run-history/domain/builder-page-runs.ts`: the port
- `src/compositions/builder-page-runs-composition.ts`: the only binding

## Tests

- `tests/unit/agent-builder/`: the record
- `tests/e2e/agent-builder/`: a built server, what it records and what the history does with those runs
