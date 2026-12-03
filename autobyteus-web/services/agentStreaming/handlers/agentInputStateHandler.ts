import type { AgentInputStateDto } from '@autobyteus/agent-presentation-contracts';
import type { AgentContext } from '~/types/agent/AgentContext';
import { AgentStatus } from '~/types/agent/AgentStatus';
import type { UserMessage } from '~/types/conversation';
import { pendingEntryMessage } from './userMessageProjection';
import { applyInputStateToTray } from '../pendingTray';

/** Same-live-run projection only. Never sends input or replays a historical queue. Its entries are the pending tray's. */
export function handleAgentInputState(payload: AgentInputStateDto, context: AgentContext): boolean {
  const previous = context.state.inputProjection;
  if (previous?.runInstanceId === payload.run_instance_id && payload.revision <= previous.revision) return false;
  context.state.inputProjection = { runInstanceId: payload.run_instance_id, revision: payload.revision };
  context.state.recoverableBlock = payload.recoverableBlock;
  if (payload.recoverableBlock) context.state.currentStatus = payload.recoverableBlock.state === 'recovering'
    ? AgentStatus.Running : AgentStatus.Error;
  applyInputStateToTray(context.state, payload.entries
    .map((entry) => pendingEntryMessage(entry, payload.run_instance_id))
    .filter((message): message is UserMessage => message !== null));
  return true;
}
