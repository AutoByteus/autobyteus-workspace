import { asText } from "../command-text.js";
import { actionLine, textItems, type PlatformToolConverter } from "./platform-line-parts.js";

/** The evaluation instance tools (autobyteus-927): start and stop a temporary second server for testing agents. */

const startEvaluationInstance: PlatformToolConverter = (call, result) => {
  const packages = textItems(call.args.agentPackages);
  return actionLine(`Start evaluation instance with AutoByteus: ${packages.length ? packages.join(", ") : "(packages not recorded)"}`, result);
};

const stopEvaluationInstance: PlatformToolConverter = (call, result) =>
  actionLine(`Stop evaluation instance ${asText(call.args.instanceId) ?? "?"}`, result);

export const evaluationInstanceToolConverters: ReadonlyMap<string, PlatformToolConverter> = new Map([
  ["start_evaluation_instance", startEvaluationInstance],
  ["stop_evaluation_instance", stopEvaluationInstance],
]);
