import type { AgentContext } from '~/types/agent/AgentContext';
import { markStreamSegmentPresentationComplete } from './segmentIdentity';

export function markConversationComplete(context: AgentContext): boolean {
  const lastMessage = context.conversation.messages[context.conversation.messages.length - 1];
  if (lastMessage?.type === 'ai') {
    let changed = false;
    for (const segment of lastMessage.segments ?? []) {
      changed = markStreamSegmentPresentationComplete(segment) || changed;
    }
    if (!lastMessage.isComplete) {
      lastMessage.isComplete = true;
      changed = true;
    }
    return changed;
  }
  return false;
}
