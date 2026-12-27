# Data Contract: memory of the platform and of applications

Solution revision: `SR-008`. This document says what is stored, where, and in which shape. All names and IDs are made up.

**What changes is the place, not the structure.** The files inside a run folder, the knowledge documents and the catalogs keep the structure they have today. A few fields that name a file by its full path get the new folder's name (9.1). Rows marked **New** or **Changed** are the difference.

## 1. Where Everything Is Stored

`<data>` is the node's data folder. A **memory home** is a folder with the structure below. The platform has one; each application has one.

```text
<data>/
├── memory/                                        THE PLATFORM'S HOME (as today)
│   ├── agents/  agent_teams/  agent_orgs/
│   ├── semantic/  semantic-global/  episodic/
│   ├── run_history_index.json                     the node's run lists; they stay here
│   ├── team_run_history_index.json                and also name applications' runs, by run ID
│   └── agent_org_run_history_index.json
│
├── applications/
│   ├── _global/db/orchestration.sqlite            which folder belongs to which application
│   ├── lead-radar/
│   │   ├── db/  logs/  runtime/  workspace/       as today
│   │   └── memory/                                NEW: THIS APPLICATION'S HOME
│   │       ├── agents/
│   │       │   └── lead_researcher_1a2b/          one run of one agent
│   │       │       ├── run_metadata.json          2.1
│   │       │       ├── raw_traces_active.jsonl    what happened, as recorded
│   │       │       ├── raw_traces_manifest.json
│   │       │       ├── raw_traces_000001.jsonl
│   │       │       ├── working_context_snapshot.json
│   │       │       └── work_journal/              2.3: what happened, readable
│   │       │           ├── work_journal_manifest.json
│   │       │           ├── work_journal_000001.md
│   │       │           └── work_journal_active.md
│   │       ├── agent_teams/
│   │       │   └── lead_team_3c4d/                one run of one team
│   │       │       ├── team_run_execution_tree.json   2.2
│   │       │       ├── lead_finder_5e6f/          a member: same files as an agent's run,
│   │       │       └── lead_checker_7a8b/         without run_metadata.json
│   │       ├── semantic/                          3: what each agent has learned
│   │       │   ├── <definition folder name>/
│   │       │   │   └── lead-sources.md
│   │       │   └── writer/                        a platform agent this application started
│   │       │       └── tone.md
│   │       ├── semantic-global/                   4: what all agents of this application share
│   │       │   └── product.md
│   │       └── episodic/                          5: the list of what happened
│   │           ├── index.md
│   │           └── <definition folder name>/
│   │               └── catalog.md
│   └── brief-studio/memory/…                      another application: its own home, same structure
│
└── memory-search/memory-search.sqlite             6: one search index for all homes
```

- `memory/` in an application's folder appears with its first run.
- A run folder can hold more files (media, published files, notices). They move with it. The full list is in `autobyteus-server-ts/docs/modules/agent_memory.md`, "Storage Layout".
- **Definition folder name:** the agent's definition ID, URL-encoded, for example `team-local-agent%3Abundle-team__…%3Alead-researcher`. An ID too long for a file name: its first 120 bytes, `#` and 16 characters of its hash. Same rule as today.

## 2. A Run

### 2.1 `agents/<runId>/run_metadata.json`

```json
{
  "runId": "lead_researcher_1a2b",
  "agentDefinitionId": "bundle-agent__7061636b__6c6561642d7261646172__6c6561642d72657365617263686572",
  "runtimeKind": "claude_agent_sdk",
  "llmModelIdentifier": "example-model",
  "llmConfig": null,
  "autoExecuteTools": true,
  "platformAgentRunId": "session-0001",
  "workspaceRootPath": "/data/applications/lead-radar/workspace",
  "memoryDir": "/data/applications/lead-radar/memory/agents/lead_researcher_1a2b",
  "startedAt": "2026-12-27T09:00:00.000Z",
  "applicationExecutionContext": {
    "applicationId": "bundle-app__7061636b__6c6561642d7261646172",
    "bindingId": "research-0001",
    "producer": { "agentRunId": "lead_researcher_1a2b", "displayName": "Lead Researcher" }
  }
}
```

| Field | Meaning | Written By | Read By | Change |
| --- | --- | --- | --- | --- |
| `runId` | The run; equal to its folder name | Run creation | All run readers | - |
| `agentDefinitionId` | The agent; its text says whether an application owns it | Run creation | History, catalogs; the migration | - |
| `applicationExecutionContext.applicationId` | The application that started the run. The whole object is `null` when none did | Run creation | Application runs; the migration | - |
| `memoryDir` | The run's folder at the last write | Run creation, later writes | Older data migrations only | **Changed:** current code no longer reads it; the folder the file is in counts. A moved run may still show its old path here, which has no effect |
| Other fields | Runtime, model, session, times | As today | As today | - |

### 2.2 `agent_teams/<teamRunId>/team_run_execution_tree.json`

```json
{
  "createdAt": "2026-12-27T09:00:00.000Z",
  "archivedAt": null,
  "applicationBinding": {
    "applicationId": "bundle-app__7061636b__6c6561642d7261646172",
    "bindingId": "research-0002"
  },
  "handoffs": [{ "from": "/lead_finder", "to": "/lead_checker", "rules": ["When a lead is found."] }],
  "rootTeam": {
    "address": "/",
    "teamDefinitionId": "bundle-team__7061636b__6c6561642d7261646172__6c6561642d7465616d",
    "teamDefinitionName": "Lead Team",
    "teamRunId": "lead_team_3c4d",
    "coordinatorAddress": "/lead_finder",
    "defaultLaunchConfiguration": { "…": "as today" },
    "members": [
      { "address": "/lead_finder", "agentRunId": "lead_finder_5e6f", "…": "as today" },
      { "address": "/lead_checker", "agentRunId": "lead_checker_7a8b", "…": "as today" }
    ]
  }
}
```

No field changes. `applicationBinding` is `null` when no application started the team. Members have no home of their own: they are in the team's folder, so they share its home.

### 2.3 `work_journal/`

The readable record of the run: Markdown files, and a manifest that lists them. No change; it moves with the run.

```json
{
  "run_id": "lead_researcher_1a2b",
  "renderer_revision": 7,
  "files": [
    { "journal_file": "work_journal_000001.md", "source_file": "raw_traces_000001.jsonl", "source_record_count": 412,
      "state": "closed", "content_sha256": "…64 characters…", "runtime_kind": "claude_agent_sdk" }
  ]
}
```

## 3. Semantic Memory: `semantic/<definition folder name>/`

Markdown documents the agent writes and organizes itself. The system sets no file names and no fields; it creates the folder at a run's start and never deletes from it.

```markdown
# Lead sources

## Trade registers
Check the date of the entry first: old entries stay listed for years.
```

An agent has one such folder **per home it works in**. The platform's agent `writer` has `memory/semantic/writer/` and, once Lead Radar starts it, also `applications/lead-radar/memory/semantic/writer/`. They are separate.

## 4. Global Semantic Memory: `semantic-global/`

Markdown documents as in 3, shared by every agent **of this home**. **New** for applications, and empty at first. Nothing is copied from the platform's.

## 5. Episodic Memory: `episodic/`

Written by the system from the run folders, and written again at each start. **Changed:** one set per home, which lists only the runs in that home.

`index.md`:

```markdown
# Episodic catalogs of this application

One folder per agent; each holds catalog.md.

- Lead Researcher · `<definition folder name>/catalog.md` · 1 run · last activity 2026-12-27 09:20 UTC
```

`<definition folder name>/catalog.md`:

```markdown
# Episodic catalog: Lead Researcher

1 run, oldest first.
Maintained by the system: do not edit. …

## 2026-12-27 09:00 → 2026-12-27 09:20 UTC · lead_researcher_1a2b
- Workspace: `/data/applications/lead-radar/workspace`
- Journal: `/data/applications/lead-radar/memory/agents/lead_researcher_1a2b/work_journal`
  - work_journal_active.md · 2026-12-27 09:00 – 2026-12-27 09:20 · 14 KB
```

The platform's `index.md` keeps its title, "Episodic catalogs on this node".

## 6. Search Index: `memory-search/memory-search.sqlite`

One index for all homes, rebuilt from the journals when needed. No table changes.

| Table | Columns | Change |
| --- | --- | --- |
| `runs` | `run_key` (key), `record`, `raw_fingerprint` | **Changed value** of `run_key` for application runs, and of the two copies in `record` |
| `files` | `file_id`, `run_key`, `journal_file`, `content_sha256`, `card_text`, `card_parts` | Same |
| `chunks`, `chunk_text` | Line ranges and the text index | - |

| Run | `run_key` |
| --- | --- |
| Platform agent's | `agents/writer_9c0d` |
| Application agent's | `applications/lead-radar/agents/lead_researcher_1a2b` |
| Application team's member | `applications/lead-radar/agent_teams/lead_team_3c4d/lead_finder_5e6f` |

`record` is JSON, one description of the run for the result list:

```json
{
  "runKey": "applications/lead-radar/agents/lead_researcher_1a2b",
  "runId": "lead_researcher_1a2b",
  "memoryDir": "/data/applications/lead-radar/memory/agents/lead_researcher_1a2b",
  "agentName": "Lead Researcher",
  "teamName": null, "memberName": null, "orgName": null,
  "workspace": "/data/applications/lead-radar/workspace",
  "runtimeKind": "claude_agent_sdk",
  "subject": { "…": "as today: which run of which agent" }
}
```

`runKey` and `memoryDir` are copies made when the run is indexed. The index is derived: after a move the next index pass finds the run under its new key, writes a new row, and removes the old one, whose folder is gone.

The start of the key is the scope of an agent's search: an agent of Lead Radar searches only keys that begin with `applications/lead-radar/`; a platform agent only keys that do not begin with `applications/`. The Memory page searches all.

Semantic documents are not in this file. They are read at each search from the asking run's home. Their meaning vectors are kept per home in the existing embeddings store, in the collection `semantic-memory` for the platform (as today) and `semantic-memory/<folder>` for an application.

## 7. Which Folder Is An Application's: `applications/_global/db/orchestration.sqlite`

Table `__autobyteus_application_folders`, unchanged:

| `application_id` | `folder_name` |
| --- | --- |
| `bundle-app__7061636b__6c6561642d7261646172` | `lead-radar` |

A name never changes, and removing an application keeps the row, so its memory is found when it is added again. The migration adds a row for a removed application that has none.

## 8. Rules

| Rule | How It Is Kept |
| --- | --- |
| A run is in exactly one home, for life | Decided once at its creation; only the migration moves a run |
| The folder says which home. No stored record is asked: `memoryDir` in `run_metadata.json` is not read, and the search index's copies are derived | `MemoryHomes` reads the folders |
| A new run's home: the application that started it, else the application that owns the agent or team, else the platform | `MemoryHomeRule` |
| An application's agent is told its home's folders, a platform agent the platform's | From the run's folder |
| No home and no memory document is ever deleted by the system | Remove keeps the application's folder |
| Before the migration has succeeded, everything is stored as today | Capability `application_memory` |

## 9. Before And After The Move

| Before | After |
| --- | --- |
| `memory/agents/lead_researcher_1a2b/` | `applications/lead-radar/memory/agents/lead_researcher_1a2b/` |
| `memory/agent_teams/lead_team_3c4d/` | `applications/lead-radar/memory/agent_teams/lead_team_3c4d/` |
| `memory/semantic/<definition folder name>/` | `applications/lead-radar/memory/semantic/<definition folder name>/` |
| `memory/episodic/<definition folder name>/` | `applications/lead-radar/memory/episodic/<definition folder name>/` |

Each is one rename. What belongs to the platform is not touched, and nothing is deleted.

### 9.1 Paths That Are Corrected

Some fields of a run name a file in the run's own folder by its full path. After the move they name it in the new folder. Everything else in the files stays the same, the words of every conversation included.

| File | Fields | Names |
| --- | --- | --- |
| `working_context_snapshot.json` | `messages[].image_urls`, `audio_urls`, `video_urls` | Pictures, audio and video in the conversation |
| `raw_traces_*.jsonl` | `media.images`, `media.audio`, `media.video`, `file_attachments[].uri` | Attached files |
| `communication_messages_*.jsonl`, `team_communication_messages_*.jsonl` | `referenceFiles` | Files sent with a message |
| `file_changes.json` | `entries[].path` | Files the agent changed, its knowledge documents included |

One message of a conversation, before and after:

```json
{ "role": "user", "content": "What is in this picture?",
  "image_urls": ["/data/memory/agents/lead_researcher_1a2b/working_context_media/9f2c….png"] }
```

```json
{ "role": "user", "content": "What is in this picture?",
  "image_urls": ["/data/applications/lead-radar/memory/agents/lead_researcher_1a2b/working_context_media/9f2c….png"] }
```

Not corrected: `run_metadata.json.memoryDir` (not read, 2.1), the source path in `published_artifacts.json` (the file itself is opened by its relative path), and a path that is part of a conversation's text.
