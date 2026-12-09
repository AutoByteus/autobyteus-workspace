import { randomUUID } from "node:crypto";
import type { RunOwnerApplication } from "../../runtime-management/domain/application-owned-run.js";
import { RUN_OWNED_BY_APPLICATION } from "../../runtime-management/domain/application-owned-run.js";
import type { ApplicationRunVisibility } from "../../run-history/services/application-run-visibility.js";
import { followApplicationRun } from "./agent-run-follower.js";
import { connectToActiveRun, sendStoredSnapshot } from "./agent-stream-connection.js";
import type { AgentStreamSequence, AgentStreamSequences } from "./agent-stream-sequence.js";
import type { ReadHistoryWindow } from "./agent-stream-snapshot.js";
import { createConnectedMessage, createErrorMessage, ServerMessage, ServerMessageType } from "./models.js";
import type { AgentStreamWebSocketEgress } from "./websocket-egress/agent-stream-websocket-egress.js";
import { createAgentRunStreamEgress } from "./websocket-egress/agent-run-stream-egress.js";

type Connection = Readonly<{ send(data: string): void; close(code?: number): void }>;

type Session = {
  readonly runId: string;
  readonly owner: RunOwnerApplication;
  readonly egress: AgentStreamWebSocketEgress;
  readonly connection: Connection;
  /** The close of the connection to the run's current sequence; null while the run is stopped. */
  bound: (() => void) | null;
  unfollow: () => void;
};

/**
 * The studio's read-only sessions of installed applications' runs (autobyteus-80 UC-004, DS-001): the run's real status
 * and its frames, live, from the run's own stream sequence, followed across the restores the app makes. A session never
 * commands the run (the app owns it, autobyteus-732): every command frame is answered with `RUN_OWNED_BY_APPLICATION`
 * and nothing else happens. It shows no queued input of the run.
 */
export class ApplicationRunStreamSessions {
  private readonly sessions = new Map<string, Session>();

  constructor(private readonly dependencies: Readonly<{
    /** Which installed application owns a run, whatever its binding's state (record G). */
    owners: Pick<ApplicationRunVisibility, "ownerOfRun">;
    sequences: Pick<AgentStreamSequences, "follow">;
    readWindow: ReadHistoryWindow;
    /** The run's status now: its live run's, else its stored one. */
    statusOf(runId: string): Promise<Record<string, unknown>>;
  }>) {}

  ownerOf(runId: string): Promise<RunOwnerApplication | null> {
    return this.dependencies.owners.ownerOfRun(runId);
  }

  /** Opens the session: its status, then the run's live snapshot and frames, or its stored conversation while stopped. */
  async connect(connection: Connection, runId: string, owner: RunOwnerApplication): Promise<string> {
    const sessionId = randomUUID();
    const egress = createAgentRunStreamEgress(connection, (error) =>
      console.error(`Application run WebSocket egress failed: session=${sessionId}, run=${runId}: ${String(error)}`));
    const session: Session = { runId, owner, egress, connection, bound: null, unfollow: () => undefined };
    this.sessions.set(sessionId, session);
    egress.send(createConnectedMessage(runId, sessionId));
    egress.send(new ServerMessage(ServerMessageType.AGENT_STATUS, await this.dependencies.statusOf(runId)));
    if (!this.isOpen(sessionId, session)) return sessionId;
    session.unfollow = followApplicationRun(this.dependencies.sequences, runId, {
      ready: (sequence) => this.bind(sessionId, session, sequence),
      ended: () => { void this.unbind(sessionId, session); },
    });
    if (!session.bound) {
      void sendStoredSnapshot({ runId, sink: egress, readWindow: this.dependencies.readWindow,
        isCurrent: () => this.isOpen(sessionId, session) && !session.bound })
        .catch((error: unknown) => this.fail(sessionId, error));
    }
    return sessionId;
  }

  /** A command on an application's run: refused. Answers whether the session is one of these. */
  handleMessage(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) return false;
    session.egress.send(createErrorMessage(RUN_OWNED_BY_APPLICATION, `This run belongs to ${session.owner.name}; it is read-only here.`));
    return true;
  }

  /** Closes the session. Answers whether it was one of these. */
  disconnect(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) return false;
    this.sessions.delete(sessionId);
    session.unfollow();
    session.bound?.();
    session.bound = null;
    session.egress.dispose();
    return true;
  }

  /** The run activated (a new sequence): the session takes its snapshot, sent in-band, then its frames. */
  private bind(sessionId: string, session: Session, sequence: AgentStreamSequence): void {
    if (!this.isOpen(sessionId, session)) return;
    if (session.bound) session.egress.flush();
    session.bound?.();
    session.bound = connectToActiveRun({ sequence, sink: session.egress, readWindow: this.dependencies.readWindow,
      readInputState: null, onFailure: (error) => this.fail(sessionId, error) });
  }

  /** The run stopped, after its last frame: the session stays open, unbound, with the run's status now. */
  private async unbind(sessionId: string, session: Session): Promise<void> {
    session.bound?.();
    session.bound = null;
    const status = await this.dependencies.statusOf(session.runId);
    if (this.isOpen(sessionId, session) && !session.bound) session.egress.send(new ServerMessage(ServerMessageType.AGENT_STATUS, status));
  }

  /** A snapshot that could not be read: the session ends with an error, and the client opens it again. */
  private fail(sessionId: string, error: unknown): void {
    const session = this.sessions.get(sessionId);
    if (!session) return;
    console.error(`Application run stream snapshot for run '${session.runId}' failed: ${String(error)}`);
    session.egress.send(createErrorMessage("AGENT_STREAM_SNAPSHOT_UNAVAILABLE", `Agent run '${session.runId}' stream snapshot is unavailable.`));
    session.egress.flush();
    this.disconnect(sessionId);
    session.connection.close(1011);
  }

  private isOpen(sessionId: string, session: Session): boolean {
    return this.sessions.get(sessionId) === session;
  }
}
