# Documentation review · autobyteus-146

Small / Low direct plus mandatory reviews. Reviewed 8a64eddb1e on origin/personal 02ef7b30b0.

The suite header, measurement comment and test name now distinguish desktop and container first loads. The rule compares medians with an allowance, not literal speed parity. Refresh and state checks remain mandatory. No change to production behavior, test catalog membership, gate flag, build or rollout. DESIGN.md, TEST-CATALOG.md and RELEASE.md need no edit. The proposal in q2-gated-suite-check.md awaits exact wording approval (FU-002); TESTING.md and gate scripts unchanged.

AC-005 and the Scope Guardrail allow only the suite outside this ticket. The brief testing note in autobyteus-server-ts/docs/modules/embeddings.md:206–207 gives only the 1 s figure. FU-004 records this limitation for the owner, with FU-003. Suggested wording for later sync:

> At 20 Projects × 1,000 Tasks, the first status poll must take under 1 s outside containers. In a container, compare three restarted polls with three Projects list reads: the median poll may take up to the greater of 1.25 times the median list read and that median plus 50 ms. Every refresh must take under 300 ms.
