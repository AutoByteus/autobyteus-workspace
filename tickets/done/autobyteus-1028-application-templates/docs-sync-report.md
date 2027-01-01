# Docs sync — autobyteus-1028

Large / High, reviewed; after CRR-003 and delivery's clean merge of `origin/personal`
`3892730627` (bootstrap `e2b11d6e4c`) into the ticket at `92a7b14c40`.
See `release-deployment-report.md` for the rerun plan. **Pass.**

| Project document | Result and reason |
|---|---|
| `DESIGN.md` rule 9, `GLOSSARY.md` | Updated during design/implementation: the separately shipped local request can grow only by optional fields; templates are complete projects. |
| `TESTING.md`, `TEST-CATALOG.md` | Updated by the engineering team: five manifests, all templates, real npm dry run, creator in app-sdks. No delivery rule change. |
| `RELEASE.md`, `LICENSING.md` | Five packages together, template ranges, conditional tag publication and minimum based on SDK sources; creator licensed Apache-2.0. Delivery aligned the breaking-change wording with rule 9. |
| Root README, `docs/custom-application-development.md` | Updated. Delivery clarified when the commands become available, engine versus running node, and removal of `--studio-url`. No new compatibility row before an actual release. |
| Creator, devkit, backend SDK, template and Computer Desk READMEs | Setup, simple writing project, project-owned Vite, Vue type checks, watch, install, fallback and sharing instructions updated in the ticket. Existing projects can keep esbuild. |
| SDK contracts README | Added the local request to the inventory. Separate pre-existing version inconsistency: FU-007. |
| Server `docs/design/node_access_model.md` and `docs/modules/applications.md`, web `docs/applications.md` | Updated. Same-account folder request instead of the HTTP Studio client, no added credential, readiness and blocked reload recovery, installed-only focus read retaining existing cards. |

SR-008, IR-002 and API-01/05–08 establish these behaviors. The selectable `basic`
starter is gone; the plain fixture is for tests only. React and Vue share the same
sample behavior without requiring a template merge step. The workflow test's
docstring now says five manifests; no change to assertions. Cross-references to
ticket commits in reports and selected evidence have been translated to the
public role-address history. No test result or implementation was changed.

SR-009 added the releases. The SDK version commit `aefba15a04` updated
the README and developer guide to name SDK 0.12.0 and AutoByteus 1.5.24-beta.4,
including the compatibility row and upgrade instructions. Both branch checks
passed before the target merge. Release evidence is in the delivery report.
