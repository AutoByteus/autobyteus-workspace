# Documentation review · autobyteus-132 · Task 98 Round 26

Small / Low direct with standing reviews. Checked the five-file product diff at 729e175f17 against refreshed origin/personal d82f742a4e.

Updated the Application Run Ownership Lease section in autobyteus-server-ts/docs/modules/application_orchestration.md (E17). A Studio edit lock can outlive an attached binding. The tool gateway instead checks that the route's producer belongs to an ATTACHED binding. The new text locates ApplicationAgentToolProducerReader beside the route identity and distinguishes this check from hasLiveRunOwnership. Verified against the service implementation and gateway invocation, not just the type declaration.

No public API, stored data, SDK, commands or project rules changed. The private availability input needs no new external documentation. DESIGN.md, TESTING.md, RELEASE.md and TEST-CATALOG.md remain accurate for this change.
