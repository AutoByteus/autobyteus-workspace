/** A message waits this long before the running shell commands are moved to the background. */
const MOVE_AFTER_MS = 3_000;
/** A message still unread after a try is tried again this long after that try ended. */
const RETRY_AFTER_MS = 1_000;

/**
 * The messages sent into a running turn that the agent has not read yet. Once one has waited three seconds, the running
 * shell commands are moved to the background, and again every second until all are read: a command that started after
 * the last try, or one the runtime could not move yet, would otherwise keep the message waiting. A runtime reports each
 * message when it starts to wait and when it is read (or will never be: refused, cancelled), under its own id.
 */
export class UnreadMessageWatch {
  /** Unread message id to its arrival, oldest first. */
  private readonly arrivals = new Map<string, number>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private trying = false;
  private earliestNextTry = 0;

  constructor(private readonly moveRunningCommands: () => Promise<void>) {}

  get hasUnread(): boolean {
    return this.arrivals.size > 0;
  }

  messageWaiting(id: string): void {
    if (this.arrivals.has(id)) return;
    this.arrivals.set(id, Date.now());
    this.schedule();
  }

  messageRead(id: string): void {
    if (this.arrivals.delete(id)) this.schedule();
  }

  /** Stop: nothing more is moved for the messages so far. */
  clear(): void {
    this.arrivals.clear();
    this.schedule();
  }

  /** One timer, for the next try; a running try schedules the one after it. */
  private schedule(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    const [oldest] = this.arrivals.values();
    if (this.trying || oldest === undefined) return;
    const due = Math.max(oldest + MOVE_AFTER_MS, this.earliestNextTry);
    this.timer = setTimeout(() => void this.tryToMove(), Math.max(0, due - Date.now()));
    this.timer.unref?.();
  }

  private async tryToMove(): Promise<void> {
    this.timer = null;
    this.trying = true;
    try {
      await this.moveRunningCommands();
    } catch (error) {
      console.warn(`Running commands could not be moved to the background: ${String(error)}`);
    } finally {
      this.trying = false;
      this.earliestNextTry = Date.now() + RETRY_AFTER_MS;
      this.schedule();
    }
  }
}
