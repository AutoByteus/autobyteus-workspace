import { asText } from "../command-text.js";
import { actionLine, readLine, textItems, type PlatformToolConverter } from "./platform-line-parts.js";

/**
 * The computer tools (autobyteus-739, 808, 910): create, run a command in, stop, remove and list computers. The Computer
 * Engine extension declares them (autobyteus-961); their names are its role's contract, so their lines are written here.
 */

const createComputer: PlatformToolConverter = (call, result) => {
  const autobyteus = call.args.autobyteus && typeof call.args.autobyteus === "object"
    ? (call.args.autobyteus as Record<string, unknown>)
    : null;
  const name = asText(call.args.name);
  if (!autobyteus) return actionLine(name ? `Create computer "${name}"` : "Create computer", result);
  const packages = Array.isArray(autobyteus.agentPackages) ? textItems(autobyteus.agentPackages) : [];
  return actionLine(`Create computer with AutoByteus: ${packages.length ? packages.join(", ") : "(packages not recorded)"}`, result);
};

const runInComputer: PlatformToolConverter = (call, result) => {
  const argv = Array.isArray(call.args.argv) ? textItems(call.args.argv) : [];
  return readLine(`Run in computer ${asText(call.args.computerId) ?? asText(call.args.computerName) ?? "?"}: ${argv.length ? argv.join(" ") : "(command not recorded)"}`, result);
};

const stopComputer: PlatformToolConverter = (call, result) =>
  actionLine(`Stop computer ${asText(call.args.computerId) ?? asText(call.args.computerName) ?? "?"}`, result);

const destroyComputer: PlatformToolConverter = (call, result) =>
  actionLine(`Destroy computer ${asText(call.args.computerId) ?? "?"}`, result);

export const computerToolConverters: ReadonlyMap<string, PlatformToolConverter> = new Map([
  ["create_computer", createComputer],
  ["run_in_computer", runInComputer],
  ["stop_computer", stopComputer],
  ["destroy_computer", destroyComputer],
  ["list_computers", (_call, result) => readLine("List computers", result)],
]);
