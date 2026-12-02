import type { OrgContainerPort } from "../domain/org-container-port.js";
import { createAgentOrgRootExecutionIdentity, type RootExecutionIdentity } from "../execution/domain/root-execution-identity.js";
import type { DelegationIndex } from "./delegation-index.js";

type TopTree = Pick<DelegationIndex, "topOf">;
type Containers = Pick<OrgContainerPort, "containedInOf">;

/**
 * Where a delegated run's row is listed (SR-080): in the view of its tree's top. The top of the delegation tree
 * (`DelegationIndex.topOf`, kept as it is for its other readers) is the run no delegation has a parent above. Under CM-3 a
 * unit run of an Org is that top for what its unit delegates, and its rows are listed in its Org container's view; so a
 * top that is a unit run of an Org is that Org run (autobyteus-696: a Task an Org's unit delegated opens from its card).
 * The unit's own metadata says which Org holds it, so this holds after a restart too.
 */
export const listedTopRunOf = (tree: TopTree, containers: Containers) => async (run: RootExecutionIdentity): Promise<RootExecutionIdentity> => {
  const top = tree.topOf(run);
  const containedIn = await containers.containedInOf(top);
  return containedIn ? createAgentOrgRootExecutionIdentity(containedIn.orgRunId) : top;
};
