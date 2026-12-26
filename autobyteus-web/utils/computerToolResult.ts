import { toolResultRecord } from './toolResultRecord';

/**
 * What Studio reads from the computer tools' calls (autobyteus-739). The tools are the Computer Engine extension's;
 * their names belong to its role, `computer-engine`. They reach Studio by their bare names on every runtime (Agent
 * Tools MCP names carry no server prefix in run events). A native result is the object's JSON text; an Agent Tools
 * MCP result is the object as `structuredContent`, with its JSON text in `content`; a result restored from history
 * may be its JSON text.
 */
export const CREATE_COMPUTER_TOOL = 'create_computer';
export const STOP_COMPUTER_TOOL = 'stop_computer';
export const DESTROY_COMPUTER_TOOL = 'destroy_computer';

/** A call that adds, stops or removes a computer: the node's list may have changed when it settles. */
export const changesRunComputers = (toolName: string): boolean =>
  toolName === CREATE_COMPUTER_TOOL || toolName === STOP_COMPUTER_TOOL || toolName === DESTROY_COMPUTER_TOOL;

/** The ID of the computer a successful `create_computer` call made; null for any other result (a refusal has none). */
export const computerIdOfCreateResult = (result: unknown): string | null => {
  const record = toolResultRecord(result);
  const computerId = record?.computerId;
  return typeof computerId === 'string' && computerId.length > 0 ? computerId : null;
};
