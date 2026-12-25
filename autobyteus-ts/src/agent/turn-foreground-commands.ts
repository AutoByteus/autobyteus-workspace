import type { ForegroundCommandControl } from '../tools/foreground-command-control.js';

/** The foreground commands of one turn: its running command (tool calls run one at a time) and the held-back rule. */
export class TurnForegroundCommands implements ForegroundCommandControl {
  private move: (() => void) | null = null;
  private moved = false;

  get holdsNextCommand(): boolean {
    return this.moved;
  }

  running(moveToBackground: () => void): () => void {
    this.move = moveToBackground;
    return () => { if (this.move === moveToBackground) this.move = null; };
  }

  /** Moves the running command, when there is one that can be moved; each one is moved at most once. */
  moveToBackground(): void {
    const move = this.move;
    if (!move) return;
    this.move = null;
    this.moved = true;
    move();
  }

  /** The agent has the waiting messages: its next command starts as usual. */
  messagesTaken(): void {
    this.moved = false;
  }
}
