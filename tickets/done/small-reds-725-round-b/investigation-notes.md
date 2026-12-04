# Investigation Notes — small-reds-725 Round B

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/small-reds-725-round-b`, branch `codex/small-reds-725-round-b`, base `origin/personal` @ `bade199959`; target `origin/personal`.
- Sources copied to `evidence/source/`: `695-follow-ups.md` (FU-001, FU-002), `695-FU-001-lifecycle-base.txt`, `721-follow-ups.md` (FU-721-01..03), `706-follow-ups.md` (FU-001, FU-003, FU-010).
- B2b first look (Read, 2026-12-03): RELEASE.md's Workflow Reference names `scripts/tests/test_desktop_release_clean_image_step.py` as a test of the workflow's clean-image steps (`RELEASE.md:707`); the beta.8 record (`release-v1.5.15-beta.8-autobyteus-719-20261203/release-deployment-report.md`) mentions neither `desktop-trust-provision.test.mjs` nor the Python test nor a `TMPDIR` setting; to be confirmed by the implementer from the release helper and the workflows.
- The test vault: OpenAI key and GitHub token expired (founder-only); Anthropic and Gemini/Vertex usable read-only.
