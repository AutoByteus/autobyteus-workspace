import { describe, expect, it } from "vitest";
import { contractVersionRefusal } from "../../../src/application-bundles/utils/application-contract-refusal.js";

/** autobyteus-816, Data Contract A: the numeric compare of a declared contract version with this node's. */
describe("contractVersionRefusal", () => {
  it.each([
    ["6", "7", "MADE_FOR_OLDER_AUTOBYTEUS"],
    ["1", "7", "MADE_FOR_OLDER_AUTOBYTEUS"],
    ["8", "7", "NEEDS_NEWER_AUTOBYTEUS"],
    ["10", "7", "NEEDS_NEWER_AUTOBYTEUS"],
    ["07", "7", "INVALID"],
    ["seven", "7", "INVALID"],
    ["6.1", "7", "INVALID"],
    ["", "7", "INVALID"],
    ["-1", "7", "INVALID"],
    ["6", "x", "INVALID"],
  ])("declared '%s' on a node of '%s' is %s", (declared, host, refusal) => {
    expect(contractVersionRefusal(declared, host)).toBe(refusal);
  });
});
