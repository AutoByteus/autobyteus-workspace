/** The desktop tools' names, descriptions, argument shapes and limits (autobyteus-60). */
import { ParameterDefinition, ParameterSchema, ParameterType } from "autobyteus-ts/utils/parameter-schema.js";
import {
  DESKTOP_BUTTONS, DESKTOP_LIMITS, DESKTOP_SCROLL_DIRECTIONS, type DesktopAction,
} from "../../desktop-control/desktop-control-contract.js";

export const VIEW_DESKTOP_TOOL_NAME = "view_desktop";
export const CLICK_ON_DESKTOP_TOOL_NAME = "click_on_desktop";
export const DRAG_ON_DESKTOP_TOOL_NAME = "drag_on_desktop";
export const SCROLL_ON_DESKTOP_TOOL_NAME = "scroll_on_desktop";
export const TYPE_ON_DESKTOP_TOOL_NAME = "type_on_desktop";
export const PRESS_KEYS_ON_DESKTOP_TOOL_NAME = "press_keys_on_desktop";

const DEFAULT_SCROLL_STEPS = 3;

export const VIEW_DESKTOP_TOOL_DESCRIPTION = [
  "Take a picture of the user's own screen: the desktop of this computer that they are looking at (not a browser tab,",
  "and not a computer from create_computer). Returns path, a PNG file on this computer, and its width and height in",
  "pixels: open it with the tool that shows you images. The other desktop tools take points in pixels of this picture,",
  "so look again after the screen changed. The desktop's top bar shows the user that it is being used, and they can stop",
  "it at any time. When a desktop tool is refused, tell the user its message.",
].join(" ");

export const CLICK_ON_DESKTOP_TOOL_DESCRIPTION = [
  "Click on the user's own screen at x, y (pixels of the picture view_desktop returned). button: left (default), right or",
  "middle. count: 1 (default), 2 for a double click, 3 for a triple click. Look again to see what changed.",
].join(" ");

export const DRAG_ON_DESKTOP_TOOL_DESCRIPTION = [
  "Drag with the left button on the user's own screen from x, y to toX, toY (pixels of the picture view_desktop",
  "returned): to move a window or an item, or to select text.",
].join(" ");

export const SCROLL_ON_DESKTOP_TOOL_DESCRIPTION = [
  "Scroll on the user's own screen with the pointer at x, y (pixels of the picture view_desktop returned). direction:",
  `up, down, left or right. steps: wheel notches, 1 to ${DESKTOP_LIMITS.maxScrollSteps} (default ${DEFAULT_SCROLL_STEPS}).`,
].join(" ");

export const TYPE_ON_DESKTOP_TOOL_DESCRIPTION = [
  "Type text on the user's own screen into whatever has the keyboard focus (click the field first). Every character",
  "arrives on every keyboard layout: the text is pasted, and the text the user had on the clipboard is put back.",
  "terminal: true when the focus is a terminal, which pastes with Ctrl+Shift+V. A newline in the text is pasted as it is.",
  `At most ${DESKTOP_LIMITS.maxTextLength} characters. Never type a password or another secret: ask the user to type it.`,
].join(" ");

export const PRESS_KEYS_ON_DESKTOP_TOOL_DESCRIPTION = [
  "Press one key or key combination on the user's own screen, names joined by \"+\", for example \"enter\", \"ctrl+l\" or",
  "\"alt+tab\". Names: ctrl, alt, shift, super, enter, tab, escape, backspace, delete, insert, space, up, down, left,",
  "right, home, end, pageup, pagedown, f1 to f12, and single characters that are on the user's keyboard. To write",
  "text, or any other character, use type_on_desktop: it types any text.",
].join(" ");

/** An argument a desktop tool refuses: a missing or wrong-typed field, or an unknown one. */
export class DesktopControlArgumentError extends Error {
  readonly code = "DESKTOP_CONTROL_ARGUMENT_INVALID";
}

const coordinate = (name: string, description: string): ParameterDefinition =>
  new ParameterDefinition({ name, type: ParameterType.INTEGER, required: true, minValue: 0, description });
const point = (): ParameterDefinition[] => [
  coordinate("x", "Pixels from the left edge of the picture."),
  coordinate("y", "Pixels from the top edge of the picture."),
];

export const buildViewDesktopSchema = (): ParameterSchema => new ParameterSchema([]);

export const buildClickOnDesktopSchema = (): ParameterSchema => new ParameterSchema([
  ...point(),
  new ParameterDefinition({ name: "button", type: ParameterType.ENUM, required: false, enumValues: [...DESKTOP_BUTTONS],
    description: "Which button (default left)." }),
  new ParameterDefinition({ name: "count", type: ParameterType.INTEGER, required: false, minValue: 1, maxValue: 3,
    description: "1 (default) a click, 2 a double click, 3 a triple click." }),
]);

export const buildDragOnDesktopSchema = (): ParameterSchema => new ParameterSchema([
  ...point(),
  coordinate("toX", "Where to release, from the left edge."),
  coordinate("toY", "Where to release, from the top edge."),
]);

export const buildScrollOnDesktopSchema = (): ParameterSchema => new ParameterSchema([
  ...point(),
  new ParameterDefinition({ name: "direction", type: ParameterType.ENUM, required: true, enumValues: [...DESKTOP_SCROLL_DIRECTIONS],
    description: "Which way to scroll." }),
  new ParameterDefinition({ name: "steps", type: ParameterType.INTEGER, required: false, minValue: 1,
    maxValue: DESKTOP_LIMITS.maxScrollSteps, description: `Wheel notches (default ${DEFAULT_SCROLL_STEPS}).` }),
]);

export const buildTypeOnDesktopSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "text", type: ParameterType.STRING, required: true, description: "The text to type." }),
  new ParameterDefinition({ name: "terminal", type: ParameterType.BOOLEAN, required: false,
    description: "The focus is a terminal window (default false)." }),
]);

export const buildPressKeysOnDesktopSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "keys", type: ParameterType.STRING, required: true, description: "For example ctrl+l." }),
]);

const objectOf = (raw: unknown, allowed: readonly string[]): Record<string, unknown> => {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) throw new DesktopControlArgumentError("Arguments must be an object.");
  const input = raw as Record<string, unknown>;
  const unknown = Object.keys(input).find((key) => !allowed.includes(key));
  if (unknown) throw new DesktopControlArgumentError(`Unsupported argument '${unknown}'.`);
  return input;
};
const wholeNumber = (value: unknown, name: string, min: number, max: number): number => {
  if (!Number.isInteger(value) || (value as number) < min || (value as number) > max) {
    const range = max === Number.MAX_SAFE_INTEGER ? `of at least ${min}` : `from ${min} to ${max}`;
    throw new DesktopControlArgumentError(`${name} must be a whole number ${range}.`);
  }
  return value as number;
};
const coordinateOf = (value: unknown, name: string): number => wholeNumber(value, name, 0, Number.MAX_SAFE_INTEGER);
const choice = <T extends string>(value: unknown, name: string, choices: readonly T[]): T => {
  if (!choices.includes(value as T)) throw new DesktopControlArgumentError(`${name} must be one of ${choices.join(", ")}.`);
  return value as T;
};

export const parseViewDesktopInput = (raw: unknown) => {
  objectOf(raw ?? {}, []);
  return Object.freeze({});
};

export const parseClickOnDesktopInput = (raw: unknown): DesktopAction => {
  const input = objectOf(raw, ["x", "y", "button", "count"]);
  return Object.freeze({
    type: "click",
    x: coordinateOf(input.x, "x"),
    y: coordinateOf(input.y, "y"),
    button: choice(input.button ?? "left", "button", DESKTOP_BUTTONS),
    count: wholeNumber(input.count ?? 1, "count", 1, 3) as 1 | 2 | 3,
  });
};

export const parseDragOnDesktopInput = (raw: unknown): DesktopAction => {
  const input = objectOf(raw, ["x", "y", "toX", "toY"]);
  return Object.freeze({
    type: "drag",
    x: coordinateOf(input.x, "x"),
    y: coordinateOf(input.y, "y"),
    toX: coordinateOf(input.toX, "toX"),
    toY: coordinateOf(input.toY, "toY"),
  });
};

export const parseScrollOnDesktopInput = (raw: unknown): DesktopAction => {
  const input = objectOf(raw, ["x", "y", "direction", "steps"]);
  return Object.freeze({
    type: "scroll",
    x: coordinateOf(input.x, "x"),
    y: coordinateOf(input.y, "y"),
    direction: choice(input.direction, "direction", DESKTOP_SCROLL_DIRECTIONS),
    steps: wholeNumber(input.steps ?? DEFAULT_SCROLL_STEPS, "steps", 1, DESKTOP_LIMITS.maxScrollSteps),
  });
};

export const parseTypeOnDesktopInput = (raw: unknown): DesktopAction => {
  const input = objectOf(raw, ["text", "terminal"]);
  if (typeof input.text !== "string" || !input.text || input.text.length > DESKTOP_LIMITS.maxTextLength) {
    throw new DesktopControlArgumentError(`text must be 1 to ${DESKTOP_LIMITS.maxTextLength} characters.`);
  }
  if (input.terminal !== undefined && typeof input.terminal !== "boolean") {
    throw new DesktopControlArgumentError("terminal must be true or false.");
  }
  return Object.freeze({ type: "type", text: input.text, terminal: input.terminal === true });
};

export const parsePressKeysOnDesktopInput = (raw: unknown): DesktopAction => {
  const input = objectOf(raw, ["keys"]);
  if (typeof input.keys !== "string" || !input.keys.trim()) {
    throw new DesktopControlArgumentError("keys must be key names joined by \"+\", for example ctrl+l.");
  }
  return Object.freeze({ type: "keys", keys: input.keys.trim() });
};
