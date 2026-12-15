import { SwitchProposalQuery } from '~/graphql/queries/switchProposalQueries';
import { getApolloClient } from '~/utils/apolloClient';

/** A conversation's root, as the server's switch proposal reads it (an application's run: `{kind: 'agent', runId}`). */
export type RunRoot = Readonly<{ kind: 'agent' | 'agent_team' | 'agent_org'; runId: string }>;

export type SwitchProposalReading = Readonly<{
  /** `asking`: the Model Router is being asked; read again shortly. */
  status: 'asking' | 'ready';
  /** The launch to preselect; null when nothing is usable now. */
  proposal: Readonly<{ runtimeKind: string; llmModelIdentifier: string; llmConfig: Record<string, unknown> | null }> | null;
  /** `model_router`, `agent_history` or `node_fallback`. */
  proposedBy: string | null;
  reason: string | null;
  routerFailure: string | null;
}>;

/** How often the picker reads again while the Model Router is being asked (design: every 3 s). */
export const SWITCH_PROPOSAL_POLL_MS = 3000;

/**
 * The failed turn's preselection (autobyteus-771 DS-B): read when the picker opens, again every 3 s while `asking`.
 * Null when the node could not answer; never rejects, so the picker keeps its list without a preselection.
 */
export const readSwitchProposal = async (root: RunRoot, agentRunId: string, turnId: string): Promise<SwitchProposalReading | null> => {
  try {
    const { data, errors } = await getApolloClient().query({
      query: SwitchProposalQuery,
      variables: { root, agentRunId, turnId },
      fetchPolicy: 'network-only',
    });
    if (errors?.length || !data?.switchProposal) return null;
    const answer = data.switchProposal;
    const config = answer.proposal?.llmConfig as Record<string, unknown> | null | undefined;
    return {
      status: answer.status === 'ASKING' ? 'asking' : 'ready',
      proposal: answer.proposal ? {
        runtimeKind: answer.proposal.runtimeKind,
        llmModelIdentifier: answer.proposal.llmModelIdentifier,
        llmConfig: config && Object.keys(config).length ? config : null,
      } : null,
      proposedBy: answer.proposedBy ?? null,
      reason: answer.reason ?? null,
      routerFailure: answer.routerFailure ?? null,
    };
  } catch (error) {
    console.warn(`The switch proposal could not be read: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
};
