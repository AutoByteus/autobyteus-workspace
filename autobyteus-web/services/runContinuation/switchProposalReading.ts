import type { SwitchProposalReading } from '~/types/modelRouting';
import { SwitchProposalQuery } from '~/graphql/queries/switchProposalQueries';
import { getApolloClient } from '~/utils/apolloClient';

/** A conversation's root, as the server's switch proposal reads it (an application's run: `{kind: 'agent', runId}`). */
export type RunRoot = Readonly<{ kind: 'agent' | 'agent_team' | 'agent_org'; runId: string }>;

/** Initial snapshot and one settling read if no final stream update reached an asking card. */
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
      revision: answer.revision,
      askMsLeft: answer.askMsLeft ?? null,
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
