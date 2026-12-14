import type { Message } from '../llm/utils/messages.js';
import { messageWithoutPrefixBoundReasoning } from '../llm/provider-native/provider-native-history.js';
import { WorkingContext } from './working-context.js';

/**
 * Keeps retained provider reasoning valid for the request prefix it is replayed under.
 *
 * Some providers bind the reasoning in their native assistant turns to the request prefix
 * (leading system run + tools) it was produced under and reject a request that replays it
 * under a changed prefix. Normal requests therefore leave history untouched (append-only,
 * cacheable). All prefix-bound reasoning is removed once, and the stripped context persisted, in two cases:
 * - the prefix digest differs from the previous request of this in-memory agent (`bind`; the digest is not persisted,
 *   so the first request after creation or restore re-binds);
 * - the provider refused a request because the reasoning no longer matches the history before it, which is a change
 *   the digest cannot see, such as a media file read again after it was overwritten (`discard`).
 */
export class RetainedReasoningPrefixBinding {
  private boundDigest: string | null = null;

  constructor(private readonly workingContext: {
    getMessages: () => Message[];
    replace: (workingContext: WorkingContext) => void;
  }) {}

  /** Returns whether reasoning was removed. */
  bind(digest: string): boolean {
    if (digest === this.boundDigest) return false;
    const removed = this.stripAll();
    this.boundDigest = digest;
    return removed;
  }

  /** Removes all prefix-bound reasoning now. Returns whether any was removed: when none was, a retry would send the same request. */
  discard(): boolean {
    return this.stripAll();
  }

  private stripAll(): boolean {
    const current = this.workingContext.getMessages();
    const stripped = current.map(messageWithoutPrefixBoundReasoning);
    const removed = stripped.some(
      (message, index) => JSON.stringify(message.metadata) !== JSON.stringify(current[index]!.metadata),
    );
    if (removed) this.workingContext.replace(new WorkingContext(stripped));
    return removed;
  }
}
