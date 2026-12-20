type PendingRead = Readonly<{ promise: Promise<void>; resolve: () => void }>;

/** One pending read per session. A read before anyone asks for it never counts. */
export class AgentToolsMcpToolListReads {
  private readonly pending = new Map<string, PendingRead>();

  next(sessionId: string): Promise<void> {
    const current = this.pending.get(sessionId);
    if (current) return current.promise;
    let resolve!: () => void;
    const promise = new Promise<void>((done) => { resolve = done; });
    this.pending.set(sessionId, { promise, resolve });
    return promise;
  }

  recordRead(sessionId: string): void {
    const read = this.pending.get(sessionId);
    if (!read) return;
    this.pending.delete(sessionId);
    read.resolve();
  }

  closeSession(sessionId: string): void {
    this.pending.delete(sessionId);
  }
}
