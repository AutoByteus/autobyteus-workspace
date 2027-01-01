# New chat package hint — autobyteus-1068

SR-005 approved by user, IR-001, API-REV-001, DR-001. task_size=Small; architectural_risk=Low. Direct route, independent architecture/source/test reviews not applicable.

New chat shows two links above the title only when the node's loaded list lacks the AutoByteus agent package. One opens GitHub; the other prefills Agent Packages. Nothing installs on click. The draft stays; another client's import or removal updates the page. A renamed local clone may show the hint. Agent Builder still checks for a builder. Desktop web surface, EN and zh-CN, not the phone.

Delivery audited all seven critical criteria, including actual public import, rejection, unreadable list, same-document changes, geometry and Builder. Sufficient; no user check or waiver. API/E2E confidence 97.7%. Isolated Chrome on macOS, not a packaged shell, other OS, assistive audio or long outage. Integration merge 5279bbde44 onto 74db710e78 passed. See docs-sync-report.md, api-e2e-execution-coverage-report.md and release-deployment-report.md. Target personal; user requested a new beta after merge. No data migration.

## Evidence revision key

Before first push, replaced machine-derived git identities with role identities. Every original tree matched its published counterpart, messages, dates and topology preserved. Earlier reports refer to the left-hand IDs. Paths under tickets/in-progress now resolve under tickets/done.

```text
8206b9b514 -> 82cf38737b
3193cd6bbc -> b8557a5a23
4fd09da5ba -> 389e6fca63
7d1e5dda9a -> 1dddb17e2b
eb1f0629f2 -> d82889f9e1
7f8d9bcede -> 5920669896
5bf44b522f -> 343d0304d1
8c13f209a3 -> 2c827b9339
d46ec9d307 -> df39edb275
7c14fada52 -> 38b9d87d97
d1d89fc715 -> f6b3c0bafb
64142cd642 -> 2dd58b7b01
9dd9e50018 -> e949ad38d7
318eae867a -> 119cf0f3fe
d919a78352 -> 4b9dd6b670
39680671c4 -> d6b2d49f3a
33041f2941 -> 3ae0cf7092
d414379a53 -> ed6e66078e
f20f01b5c6 -> 5dd23480a2
24bf299737 -> e7818d1c71
ae8988e227 -> 37a07c1ca5
f5e9b87a3a -> 260bdccf6f
0bb5617b44 -> 14ca87b553
67c9123755 -> 595387691e
bcbff394e4 -> b3bb4f09a1
6d4c01bad8 -> b58a81e853
2a4e310494 -> 5279bbde44
```

## Delivery result

Merged as 970ce287f9 on personal. [v1.5.24-beta.3](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.24-beta.3) at f3b0b19827 published after all pre-tag checks; four green workflows, 30 assets verified, TestFlight upload succeeded and Docker beta advanced. Stable unchanged. No pending action specific to this ticket.
