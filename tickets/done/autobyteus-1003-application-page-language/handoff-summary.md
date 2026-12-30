# autobyteus-1003 — application page language

**Delivered to origin/personal.** DR-002 · Medium / High · reviewed route.
Branch codex/autobyteus-1003-application-page-language. Reviewed e9379f2419 plus origin/personal 1afe212b18
merged at d0560253c7 without conflicts. Integrated checks passed with the web typecheck in a clean clone.
ARCH-REV-001, CRR-001, API-REV-001 (97.3%) and CRR-002 passed. AC-001–008 verified locally; no risk accepted.

An application chooses its own texts, fallback and override. Rebuild with a frontend SDK that exposes
`language` in `onBootstrapped`. Read `language.current()` before drawing, optionally listen with
`language.onChange(show)` and update in place. Tags today: en and zh-CN. Standalone or without
a host signal, the browser supplies the initial tag. Older pages keep working; no backend locale is implied.
See docs/custom-application-development.md, “Your page in the user's language”.
FU-001 (English SDK controls) and FU-002 (nested-worktree heap evidence for autobyteus-1018)
were sent to the Project Task Manager. SR-006 confirmed direct Git and GitHub CLI access.
Ticket archived under tickets/done/autobyteus-1003-application-page-language. See the
[delivery report](release-deployment-report.md) for the DEC-006 check and repository state. No release authorized.

Final branch 17ee28f62f passed [SDK verify](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52580947700).
Merge 9911672d62 passed [the same job on personal](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52582000551).
No publication or deployment. Ticket branches and worktree removed. The user's checkout was left at
6377e29e6d because it has a local-only commit. The archived records on origin/personal are authoritative.
