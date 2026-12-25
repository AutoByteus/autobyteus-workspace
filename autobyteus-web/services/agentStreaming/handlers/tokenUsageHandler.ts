import type { TokenUsageUpdatedPayload } from '../protocol/messageTypes';
import { useTokenUsageMeterStore } from '~/stores/tokenUsageMeterStore';

export function handleTokenUsageUpdated(payload: TokenUsageUpdatedPayload): boolean {
  return useTokenUsageMeterStore().applyTokenUsageUpdated(payload);
}
