import { ensureEvaluationInstanceToolsRegistered } from "./evaluation-instance-tools.js";

/**
 * The opt-in evaluation instance tools (autobyteus-927) in the tool registry, so they appear in the tool picker; an
 * agent gets one only when its definition lists it.
 */
export function registerEvaluationInstanceTools(): void {
  ensureEvaluationInstanceToolsRegistered();
}
