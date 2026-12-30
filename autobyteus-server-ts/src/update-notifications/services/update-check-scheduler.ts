import type { UpdatePass } from "./update-pass.js";

/** The first tick comes this long after start, plus a random part of the same length (REQ-003). */
export const FIRST_TICK_DELAY_MS = 60_000;
export const TICK_INTERVAL_MS = 60_000;

/**
 * When the node's update pass runs (DS-007): a first tick a minute (plus up to a minute) after
 * start, then a tick every minute after the previous pass finished, so passes never overlap. It
 * never decides what a pass does; the cheap ticks let a switch turned on act within about a minute.
 */
export class UpdateCheckScheduler {
  private timer: NodeJS.Timeout | null = null;
  private closed = false;

  constructor(private readonly deps: { pass: Pick<UpdatePass, "run"> }) {}

  start(): void {
    this.schedule(FIRST_TICK_DELAY_MS + Math.random() * FIRST_TICK_DELAY_MS);
  }

  /** Stops future ticks; a pass in flight finishes on its own. */
  close(): void {
    this.closed = true;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private schedule(delayMs: number): void {
    if (this.closed) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.deps.pass.run()
        .catch((error) => console.warn("UPDATE_PASS_FAILED", error))
        .finally(() => this.schedule(TICK_INTERVAL_MS));
    }, delayMs);
    this.timer.unref();
  }
}
