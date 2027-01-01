# autobyteus-379: get_agent_status says where a delegated agent's memory is

**State: delivered.** Merged into `personal` (`e2b11d6e4c`) and released as the beta `v1.5.24-beta.2` (release commit `f9fd7c431a`). No stable release. `release-deployment-report.md` has the details.

## What changes

An agent that checks on an agent or team it delegated now also gets `episodic_catalog`, `semantic_memory_folder` and `work_journal_folder`, per agent and per Team member, as absolute paths in the run's own memory home. A path is left out when nothing is there. No stored data, access rule or start behavior changes.

## Classification and route

`task_size=Small`, `architectural_risk=Low`, direct route. Architecture, source and test-code reviews: `N/A — not applicable`.

## Integrated state

Base `origin/personal` `ab1bd81e79`, unmoved since bootstrap, so no merge and no rerun.

## Commit IDs changed before the first push

Three commits carried this computer's name in the author address and the repository is public. Their identity was set to a role address; trees and messages are unchanged, so recorded results hold. The ticket's earlier reports cite the old IDs:

| Old | New |
| --- | --- |
| `4a3ed352ca` | `96fd480350` |
| `395c29c781` | `11adf20b88` |
| `0a303a1e14` | `dd8bb7b903` |
| `84d676230a` | `34795e4ba0` |
| `8a1c74a92a` | `5dbb10d000` |
| `bcf7c20f50` | `dab95b57e1` |
| `aedbd7df02` | `ea8c7d4726` |
| `f0cb191bd4` | `48a8143383` |
| `6f5109938d` | `fb12e57194` |

## Verification

AC-001 to AC-008 proven (`release-deployment-report.md`, Verification).

## Not tested

Real models and real runtime CLIs, Windows and Linux. An application-owned delegated run on a built server (AC-004 is unit proof, as approved; API/E2E found no ordinary way in the product to create one).

## Follow-up

`FU-001`: the Work Journal is not updated after a failed turn on external runtimes, so a run whose only turn failed has no `work_journal_folder`. Older than this ticket, not urgent.
