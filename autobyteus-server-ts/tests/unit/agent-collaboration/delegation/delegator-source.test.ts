import { it, expect } from "vitest";
import { collaborationLaunchConfigurationSourceDtoSchema } from "@autobyteus/collaboration-stream-contracts";
import { launchSourceDtoOf } from "../../../../src/agent-collaboration/delegation/run-tree-records.js";
import { parseLaunchConfigurationSource } from "../../../../src/run-history/store/launch-configuration-source-schema.js";

it("round-trips the delegator name and preserves older origins", () => {
  for (const record of [{ origin: "delegator", chooser: "manager", fallbacks: [] }, { origin: "configured", fallbacks: [] }]) {
    const source = parseLaunchConfigurationSource(record, "launch");
    expect(collaborationLaunchConfigurationSourceDtoSchema.parse(launchSourceDtoOf(source))).toEqual(record);
  }
  expect(() => parseLaunchConfigurationSource({ origin: "delegator", fallbacks: [] }, "launch")).toThrow(/chooser/);
});
