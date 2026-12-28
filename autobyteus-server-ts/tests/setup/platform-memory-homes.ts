import { bindMemoryHomeRule, MemoryHomeRule } from "../../src/agent-memory/services/memory-home-rule.js";
import { applicationIdOfDefinition } from "../../src/application-bundles/utils/application-of-definition.js";

/**
 * Each host gives its process the memory home rule before it serves (autobyteus-978). A test file that creates a run or
 * reads a definition's memory without a host gets one here whose applications have no folder: with the
 * `application_memory` capability off, as it is until a startup applies it, every home is the platform's.
 */
bindMemoryHomeRule(new MemoryHomeRule({
  folderOfApplication: (applicationId) => {
    throw new Error(`This test gave application '${applicationId}' no memory folder.`);
  },
  applicationOfDefinition: applicationIdOfDefinition,
}));
