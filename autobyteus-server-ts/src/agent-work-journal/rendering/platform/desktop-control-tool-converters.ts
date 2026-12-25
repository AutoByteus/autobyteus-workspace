import { asInteger, asText } from "../command-text.js";
import { actionLine, readLine, type PlatformToolConverter } from "./platform-line-parts.js";

/**
 * The desktop tools (autobyteus-60): what an agent did on the user's screen. Typed text never enters the journal: it can
 * be private, and the journal is kept as the agent's memory.
 */

const at = (x: unknown, y: unknown): string => `${asInteger(x) ?? "?"},${asInteger(y) ?? "?"}`;

const click: PlatformToolConverter = (call, result) => {
  const button = asText(call.args.button);
  const count = asInteger(call.args.count);
  const kind = [button === "left" ? null : button, count === 2 ? "double" : count === 3 ? "triple" : null].filter(Boolean).join(", ");
  return actionLine(`Click on desktop at ${at(call.args.x, call.args.y)}${kind ? ` (${kind})` : ""}`, result);
};

const drag: PlatformToolConverter = (call, result) =>
  actionLine(`Drag on desktop from ${at(call.args.x, call.args.y)} to ${at(call.args.toX, call.args.toY)}`, result);

const scroll: PlatformToolConverter = (call, result) => {
  const steps = asInteger(call.args.steps);
  return actionLine(`Scroll desktop ${asText(call.args.direction) ?? "?"}${steps ? ` ${steps}` : ""} at ${at(call.args.x, call.args.y)}`, result);
};

const type: PlatformToolConverter = (call, result) =>
  actionLine(`Type on desktop: ${typeof call.args.text === "string" ? call.args.text.length : "?"} characters`, result);

const pressKeys: PlatformToolConverter = (call, result) => actionLine(`Press on desktop: ${asText(call.args.keys) ?? "?"}`, result);

export const desktopControlToolConverters: ReadonlyMap<string, PlatformToolConverter> = new Map([
  ["view_desktop", (_call, result) => readLine("Look at desktop", result)],
  ["click_on_desktop", click],
  ["drag_on_desktop", drag],
  ["scroll_on_desktop", scroll],
  ["type_on_desktop", type],
  ["press_keys_on_desktop", pressKeys],
]);
