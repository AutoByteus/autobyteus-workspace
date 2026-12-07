import { toRaw } from 'vue';
import { useAgentContextsStore } from '~/stores/agentContextsStore';
import { useAgentRunStreamReachabilityStore } from '~/stores/agentRunStreamReachabilityStore';
import { LiveStreamReconnectScheduler } from '~/services/liveStreamLifecycle/liveStreamReconnectScheduler';
import { AgentStreamingService, type AgentStreamingServiceOptions } from './AgentStreamingService';
import { ConnectionState } from './transport';
import type { AgentContext } from '~/types/agent/AgentContext';

/**
 * The reconnection of one agent run's stream (autobyteus-434). Every connection starts with the run's own stream
 * snapshot (autobyteus-461 SR-087): its stored part, its unconfirmed turns' frames and its base, then the frames after
 * the base. So an attempt the scheduler drives just opens the socket; the snapshot is the catch-up, and nothing is
 * read beside it.
 *
 * Every socket open is the success point, whoever started it. `agentRunStore.connectToAgentStream` is
 * the only connect entry; its `requestConnect()` never connects a stream in a loss streak outside an attempt.
 */
/** Every open agent run stream, so a view can ask the stream that folds into it for a new snapshot (C-4). */
const openStreams = new Set<AgentRunStreamReconnection>();

export class AgentRunStreamReconnection {
  private readonly reconnect: LiveStreamReconnectScheduler;
  private readonly stopListening: () => void;
  private disposed = false;
  /** The node refused this page's credential on this stream (autobyteus-688 F-API-9): it is closed for good. */
  private credentialRefused = false;
  /** Retryable losses since the node last bound this stream (autobyteus-738 DEC-005: at the second, not reachable). */
  private lossesSinceBound = 0;

  constructor(
    private readonly runId: string,
    private readonly service: AgentStreamingService,
    /** The view the stream folds into: a standalone run's, or a member's in its Team or Org view (C-6). */
    private readonly contextOf: () => AgentContext | null = () => useAgentContextsStore().getRun(runId) ?? null,
  ) {
    this.reconnect = new LiveStreamReconnectScheduler({
      attempt: () => { this.attempt(); },
      resynchronize: () => this.resynchronize(),
    });
    openStreams.add(this);
    this.stopListening = service.onConnectionChange((event) => {
      if (event.kind === 'opened') this.reconnect.connected();
      else if (event.kind === 'bound') this.reachable();
      else if (event.kind !== 'lost') return;
      else if (event.retryable) {
        this.lostRetryably();
        this.reconnect.connectionLost();
      } else {
        // The node answered (it refused or ended the stream): it is reachable.
        this.reachable();
        // A credential the node refuses (4401) stays refused: no later connect request opens this stream again.
        if (event.credentialRefused) this.credentialRefused = true;
        this.reconnect.startOver();
      }
    });
  }

  /** The store's connect request, decided by the stream's reconnection state. A credential refusal ends it for good. */
  requestConnect(): void {
    if (this.credentialRefused) return;
    switch (this.reconnect.state) {
      case 'waiting':
        // Lost with a wait pending: open now (its snapshot catches up).
        this.reconnect.attemptNow();
        return;
      case 'held':
      case 'attempting':
      case 'connected':
        // Hidden: the page resume attempts. Attempting: that attempt connects. Connected: nothing to do.
        return;
      case 'idle': {
        // Never lost, or closed on purpose: a plain connect (its caller has just hydrated, or this is the first one).
        const context = this.contextOf();
        if (!context) return;
        this.reconnect.startOver();
        this.service.connect(this.runId, context);
      }
    }
  }

  /** The stream folds into `context`: a standalone run's view, or the shown member's. */
  foldsInto(context: AgentContext): boolean {
    // The store hands out its reactive view of a context: compare the contexts themselves.
    const own = this.contextOf();
    return !this.disposed && own !== null && toRaw(own) === toRaw(context);
  }

  /**
   * A new snapshot for the view (autobyteus-688 C-4: its earlier-history cursor expired). A connected stream drops and
   * opens again; one that is reconnecting gets its snapshot from that reconnection.
   */
  renewSnapshot(): void {
    if (this.reconnect.state === 'connected') this.resynchronize();
  }

  dispose(): void {
    openStreams.delete(this);
    this.disposed = true;
    this.stopListening();
    this.reconnect.dispose();
    // A later view of the run starts without this stream's mark (AC-009).
    this.reachable();
  }

  /**
   * A retryable loss (autobyteus-738 DEC-005). One loss that reconnects at its first attempt (a snapshot gap's reopen)
   * shows nothing; the second loss since the last bind means the attempt failed too: the run is not reachable. A
   * re-synchronisation drops on purpose and reports no loss.
   */
  private lostRetryably(): void {
    this.lossesSinceBound += 1;
    if (this.lossesSinceBound >= 2) useAgentRunStreamReachabilityStore().markNotReachable(this.runId);
  }

  /** The node bound the stream, or answered it, or the stream is gone: nothing says the run is not reachable. */
  private reachable(): void {
    this.lossesSinceBound = 0;
    useAgentRunStreamReachabilityStore().clear(this.runId);
  }

  /** The scheduler's attempt: open the socket; its snapshot catches up (SR-087). The open reports `connected()`. */
  private attempt(): void {
    const context = this.contextOf();
    if (!context || this.disposed) {
      this.reconnect.startOver();
      return;
    }
    // Defensive: no connect entry starts a socket during an attempt (Agent Connect Rule).
    if (this.service.connectionState !== ConnectionState.DISCONNECTED) return;
    this.service.connect(this.runId, context);
  }

  /** The page was hidden ≥ 30 s: drop the stream that looks open, then open again (its snapshot catches up). */
  private resynchronize(): void {
    this.service.dropConnection('Agent stream is re-synchronizing.');
    this.reconnect.attemptNow();
  }
}

/**
 * The view's stream takes a new snapshot (autobyteus-688 C-4): the run's stored history changed since the view read it
 * (a runtime switch, a compaction), so the view takes its window and a fresh cursor. Answers whether a stream folds into
 * the view.
 */
export const renewViewSnapshot = (context: AgentContext): boolean => {
  const streams = [...openStreams].filter((stream) => stream.foldsInto(context));
  for (const stream of streams) stream.renewSnapshot();
  return streams.length > 0;
};

export type AgentRunStream = Readonly<{
  service: AgentStreamingService;
  reconnection: AgentRunStreamReconnection;
}>;

/** One agent run's stream: its service and its reconnection, created (and disposed) together. */
export const createAgentRunStream = (
  runId: string,
  wsEndpoint: string,
  serviceOptions: AgentStreamingServiceOptions,
  contextOf?: () => AgentContext | null,
): AgentRunStream => {
  const service = new AgentStreamingService(wsEndpoint, serviceOptions);
  return Object.freeze({ service, reconnection: new AgentRunStreamReconnection(runId, service, contextOf) });
};
