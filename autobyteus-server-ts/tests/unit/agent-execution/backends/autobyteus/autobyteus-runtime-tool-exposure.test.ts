import { describe, expect, it } from "vitest";
import {
  AUTOBYTEUS_DEFAULT_TOOL_NAMES,
  resolveAutoByteusRuntimeAgentToolExposure,
} from "../../../../../src/agent-execution/backends/autobyteus/autobyteus-runtime-tool-exposure.js";
import { TeamBackendKind } from "../../../../../src/agent-team-execution/domain/team-backend-kind.js";

describe("autobyteus runtime tool exposure", () => {
  it("adds the exact foundation baseline when no tools are configured", async () => {
    expect(AUTOBYTEUS_DEFAULT_TOOL_NAMES).toEqual([
      "run_bash",
      "read_file",
      "edit_file",
      "write_file",
    ]);
    expect((await resolveAutoByteusRuntimeAgentToolExposure(null)).requestedToolNames).toEqual([
      "run_bash",
      "read_file",
      "edit_file",
      "write_file",
      "search_memory",
    ]);
  });

  it("deduplicates configured names without mutating persisted configuration", async () => {
    const configuredToolNames = [" read_file ", "run_bash", "custom", "edit_file", "write_file"];

    const exposure = await resolveAutoByteusRuntimeAgentToolExposure({
      toolNames: configuredToolNames,
      extensionIds: [],
    });

    expect(exposure.requestedToolNames).toEqual([
      "run_bash",
      "read_file",
      "edit_file",
      "write_file",
      "custom",
      "search_memory",
    ]);
    expect(configuredToolNames).toEqual([
      " read_file ",
      "run_bash",
      "custom",
      "edit_file",
      "write_file",
    ]);
  });

  // autobyteus-965: the Team's tools go to a native member too, after the baseline and its own.
  it("adds a member's Team tools to the native baseline and its own tools, each once", async () => {
    const exposure = await resolveAutoByteusRuntimeAgentToolExposure(
      { toolNames: ["custom"], extensionIds: [] },
      { memberExecutionContext: { teamScoped: true, teamToolNames: async () => ["cmr_echo", "read_file", "custom"] } as any, applicationExecutionContext: null },
    );

    expect(exposure.requestedToolNames).toEqual([
      "run_bash", "read_file", "edit_file", "write_file", "custom", "cmr_echo",
      "get_handoff_rules", "send_message_to", "delegate_task", "request_user_action", "search_memory",
    ]);
  });

  it("keeps the automatic team collaboration tools additive to the native baseline", async () => {
    const exposure = await resolveAutoByteusRuntimeAgentToolExposure(
      { toolNames: [], extensionIds: [] },
      { memberExecutionContext: { teamBackendKind: TeamBackendKind.MIXED, teamScoped: true } as any, applicationExecutionContext: null },
    );

    expect(exposure.requestedToolNames).toEqual([
      "run_bash",
      "read_file",
      "edit_file",
      "write_file",
      "get_handoff_rules",
      "send_message_to",
      "delegate_task",
      "request_user_action",
      "search_memory",
    ]);
  });

  it("gives a standalone Agent-root host the collaboration tools but no task tools and no handoff rules", async () => {
    const exposure = await resolveAutoByteusRuntimeAgentToolExposure({ toolNames: [], extensionIds: [] }, { memberExecutionContext: { teamScoped: false } as any, applicationExecutionContext: null });
    expect(exposure.requestedToolNames).toEqual([
      "run_bash",
      "read_file",
      "edit_file",
      "write_file",
      "send_message_to",
      "delegate_task",
      "request_user_action",
      "search_memory",
    ]);
  });
});
