# autobyteus-874 round 2 · one Model Router conversation, switch first

Small / Low, direct route. Independent design, source and test reviews not applicable. CRR-001 was a failure-origin review, not a pass gate. SR-013 and IR-003 repaired both findings; API-REV-002 supersedes API-REV-001. The original stable round remains separate.

Both parts ship together. The main switch stays, comes first and does not lose the saved launch or approval. A switch on without a model asks for configuration without routing. Re-editing a pending router launch retains the run and its history; a recoverable refusal retries rather than creating a duplicate. Missing, archived, never-started or unrestorable runs may be replaced with a logged reason. Old duplicates remain available.

Integrated candidate 758ecd1675 on cb2d159339. Fetch confirmed zero missing base commits; no refresh merge or repeat of isolated tests. API-REV-002 97%, verified from evidence in release-deployment-report.md. AC-8 belongs to the single post-merge beta, not to the app tests. No stable release or deployment. FU-002 (startup settings timing) remains for Solution Designer; FU-001 and FU-003 were folded in.

**AC-8 verified:** [v1.5.20-beta.2](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.20-beta.2) at 84956db129 includes merge 524c837c4e. Four successful workflows, including TestFlight after one failed-job retry. All 30 GitHub files accounted for; Docker beta verified; stable unchanged. See [delivery proof](release-deployment-report.md#ac-8--publication-verified).
