import { defineStore } from 'pinia';

/**
 * Which shown agent runs' streams cannot reach their node (autobyteus-738 D-2): the stream that shows the run lost its
 * connection and its next attempt failed too. Keyed by the agent run id the stream follows (a standalone run's id, or a
 * member's agent run id). `AgentRunStreamReconnection` alone decides and writes it; the phone's run header reads it.
 * Nothing here decides anything.
 */
export const useAgentRunStreamReachabilityStore = defineStore('agentRunStreamReachability', {
  state: () => ({
    notReachable: {} as Record<string, true>,
  }),
  getters: {
    isNotReachable: (state) => (agentRunId: string): boolean => state.notReachable[agentRunId] === true,
  },
  actions: {
    markNotReachable(agentRunId: string): void {
      if (!this.notReachable[agentRunId]) this.notReachable = { ...this.notReachable, [agentRunId]: true };
    },
    clear(agentRunId: string): void {
      if (!(agentRunId in this.notReachable)) return;
      const notReachable = { ...this.notReachable };
      delete notReachable[agentRunId];
      this.notReachable = notReachable;
    },
  },
});
