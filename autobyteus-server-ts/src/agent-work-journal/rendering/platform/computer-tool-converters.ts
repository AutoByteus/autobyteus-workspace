import { asText } from "../command-text.js";
import { actionLine, readLine, textItems, type PlatformToolConverter } from "./platform-line-parts.js";

/** The computer tools (autobyteus-739): create, run a command in, and remove a computer. */

const createComputer: PlatformToolConverter = (call, result) => {
  const autobyteus = call.args.autobyteus && typeof call.args.autobyteus === "object"
    ? (call.args.autobyteus as Record<string, unknown>)
    : null;
  if (!autobyteus) return actionLine("Create computer", result);
  const packages = Array.isArray(autobyteus.agentPackages) ? textItems(autobyteus.agentPackages) : [];
  return actionLine(`Create computer with AutoByteus: ${packages.length ? packages.join(", ") : "(packages not recorded)"}`, result);
};

const runInComputer: PlatformToolConverter = (call, result) => {
  const argv = Array.isArray(call.args.argv) ? textItems(call.args.argv) : [];
  return readLine(`Run in computer ${asText(call.args.computerId) ?? "?"}: ${argv.length ? argv.join(" ") : "(command not recorded)"}`, result);
};

const destroyComputer: PlatformToolConverter = (call, result) =>
  actionLine(`Destroy computer ${asText(call.args.computerId) ?? "?"}`, result);

export const computerToolConverters: ReadonlyMap<string, PlatformToolConverter> = new Map([
  ["create_computer", createComputer],
  ["run_in_computer", runInComputer],
  ["destroy_computer", destroyComputer],
]);
