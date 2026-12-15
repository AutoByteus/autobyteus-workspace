import { GraphQLError } from "graphql";
import { GraphQLJSON } from "graphql-scalars";
import { Arg, Field, InputType, ObjectType, Query, Resolver, registerEnumType } from "type-graphql";
import { requireSwitchProposals } from "../../../model-routing/services/switch-proposals-binding.js";
import type { RunRootRef, SwitchProposalView } from "../../../model-routing/services/switch-proposals.js";

export enum SwitchProposalStatus { ASKING = "ASKING", READY = "READY" }
registerEnumType(SwitchProposalStatus, { name: "SwitchProposalStatus" });

/** A conversation's root, as the failed turn's card holds it (an application's run: `{kind: "agent", runId: agentRunId}`). */
@InputType()
export class RunRootInput {
  @Field(() => String) kind!: string;
  @Field(() => String) runId!: string;
}

/** A launch the card preselects: runtime, model and settings (`{}`: the model's defaults). */
@ObjectType()
export class ProposedLaunch {
  @Field(() => String) runtimeKind!: string;
  @Field(() => String) llmModelIdentifier!: string;
  @Field(() => GraphQLJSON) llmConfig!: Record<string, unknown>;
}

/**
 * What a failed turn's card preselects (autobyteus-771, contract § 5): `ASKING` while the Model Router is being asked (at
 * most 40 s after the failure) with the history pick meanwhile, else `READY`; `proposal: null` means nothing is usable now.
 */
@ObjectType()
export class SwitchProposal {
  @Field(() => SwitchProposalStatus) status!: SwitchProposalStatus;
  @Field(() => ProposedLaunch, { nullable: true }) proposal!: ProposedLaunch | null;
  /** `model_router`, `agent_history` or `node_fallback`. */
  @Field(() => String, { nullable: true }) proposedBy!: string | null;
  @Field(() => String, { nullable: true }) reason!: string | null;
  @Field(() => String, { nullable: true }) routerFailure!: string | null;
}

const ROOT_KINDS: ReadonlySet<string> = new Set(["agent", "agent_team", "agent_org"]);

const toGraphql = (view: SwitchProposalView): SwitchProposal => ({
  status: view.status === "asking" ? SwitchProposalStatus.ASKING : SwitchProposalStatus.READY,
  proposal: view.proposal ? { runtimeKind: view.proposal.runtimeKind, llmModelIdentifier: view.proposal.llmModelIdentifier,
    llmConfig: { ...view.proposal.llmConfig } } : null,
  proposedBy: view.proposedBy, reason: view.reason, routerFailure: view.routerFailure,
});

/** The failed turn's card (product and application panels) reads its preselection here (`SwitchProposals.proposalFor`). */
@Resolver()
export class SwitchProposalResolver {
  @Query(() => SwitchProposal)
  async switchProposal(
    @Arg("root", () => RunRootInput) root: RunRootInput,
    @Arg("agentRunId", () => String) agentRunId: string,
    @Arg("turnId", () => String) turnId: string,
  ): Promise<SwitchProposal> {
    if (!ROOT_KINDS.has(root.kind) || !root.runId.trim()) {
      throw new GraphQLError("root must name an agent, agent_team or agent_org run.", { extensions: { code: "BAD_USER_INPUT" } });
    }
    // Throws when Model Routing is not composed on this server: never answered silently (AR-007 residual).
    const proposals = requireSwitchProposals();
    return toGraphql(await proposals.proposalFor({ kind: root.kind as RunRootRef["kind"], runId: root.runId.trim() }, agentRunId.trim(), turnId.trim()));
  }
}
