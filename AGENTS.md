# Repository Instructions

- **Design:** respect the project-specific design principles in
  [DESIGN.md](DESIGN.md). Read it before designing a solution, architecture, or
  refactor, and revisit it during implementation and review.
- **Testing:** respect the project-specific testing principles in
  [TESTING.md](TESTING.md). Read it before planning or running validation.
- **Release:** respect the project-specific finalization, release and rollout
  rules in [RELEASE.md](RELEASE.md). Read it before merging into the target
  branch, tagging, publishing or deploying.
- **Real provider keys** for tests and investigation: set `AUTOBYTEUS_TEST_VAULT` to
  the test sharing node's HTTPS address. The access key belongs in the owner-only file
  `~/.autobyteus-test/vault-access-key` in the test caller's home. For live tests, also
  enable the suite's live gate. Never read keys from `.env` files or the environment.
  See [TESTING.md](TESTING.md#test-vault).
- Also follow the applicable package-level `AGENTS.md` instructions.
