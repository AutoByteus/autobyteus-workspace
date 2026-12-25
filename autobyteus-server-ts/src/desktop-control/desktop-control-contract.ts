/**
 * The node role `desktop-control` (autobyteus-60; docs/modules/extensions.md, "The role `desktop-control`"): what core
 * sends the extension that provides it, and the strict reading of what it answers.
 */
import path from "node:path";

export const DESKTOP_LIMITS = Object.freeze({ maxTextLength: 10_000, maxScrollSteps: 20 });
export const DESKTOP_BUTTONS = ["left", "right", "middle"] as const;
export const DESKTOP_SCROLL_DIRECTIONS = ["up", "down", "left", "right"] as const;

/** One thing done on the desktop. `x`, `y`, `toX` and `toY` are pixels of the picture `view` returned. */
export type DesktopAction =
  | Readonly<{ type: "click"; x: number; y: number; button: (typeof DESKTOP_BUTTONS)[number]; count: 1 | 2 | 3 }>
  | Readonly<{ type: "drag"; x: number; y: number; toX: number; toY: number }>
  | Readonly<{ type: "scroll"; x: number; y: number; direction: (typeof DESKTOP_SCROLL_DIRECTIONS)[number]; steps: number }>
  /** `terminal`: the text goes into a terminal, which pastes with Ctrl+Shift+V. */
  | Readonly<{ type: "type"; text: string; terminal: boolean }>
  /** Key names joined by "+", as `ctrl+l`; the extension knows the names. */
  | Readonly<{ type: "keys"; keys: string }>;

/** What one look showed: a PNG file on this node and its size in pixels. */
export type DesktopPicture = Readonly<{ path: string; width: number; height: number }>;

export type DesktopControlErrorCode =
  | "DESKTOP_CONTROL_REFUSED" | "DESKTOP_CONTROL_UNAVAILABLE"
  | "DESKTOP_CONTROL_NOT_FOR_APPLICATIONS" | "DESKTOP_CONTROL_FAILED";

/** A desktop request that was not carried out. `reason` is the extension's own word, only when the extension refused. */
export class DesktopControlError extends Error {
  constructor(readonly code: DesktopControlErrorCode, message: string, readonly reason: string | null = null) {
    super(message);
    this.name = "DesktopControlError";
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === "string" && value.length > 0;
const size = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0;

const unreadable = () => new DesktopControlError("DESKTOP_CONTROL_FAILED", "Desktop Control answered in a form this node does not read.");

/** A `done` answer; a `refused` one is thrown with the extension's reason and message, which core never interprets. */
const doneAnswer = (answer: unknown): Record<string, unknown> => {
  if (isRecord(answer) && answer.outcome === "done") return answer;
  if (isRecord(answer) && answer.outcome === "refused" && text(answer.reason) && text(answer.message)) {
    throw new DesktopControlError("DESKTOP_CONTROL_REFUSED", answer.message, answer.reason);
  }
  throw unreadable();
};

export const readViewAnswer = (answer: unknown): DesktopPicture => {
  const picture = doneAnswer(answer).picture;
  if (!isRecord(picture) || !text(picture.path) || !path.isAbsolute(picture.path) || !size(picture.width) || !size(picture.height)) {
    throw unreadable();
  }
  return Object.freeze({ path: picture.path, width: picture.width, height: picture.height });
};

export const readActAnswer = (answer: unknown): void => {
  doneAnswer(answer);
};
