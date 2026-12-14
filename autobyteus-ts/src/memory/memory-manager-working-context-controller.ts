import { Message, MessageRole } from '../llm/utils/messages.js';
import { WorkingContextSnapshotStore, mediaSourcesOf } from './store/working-context-snapshot-store.js';
import { WorkingContextSnapshotSerializer } from './working-context-snapshot-serializer.js';
import {
  buildSingleMessageProvenance,
  setWorkingContextMessageProvenance,
} from './working-context-provenance.js';
import {
  createNaturalUserMessageProvenance,
  WorkingContextFinalizer,
} from './working-context-finalizer.js';
import { WorkingContext } from './working-context.js';

export type WorkingContextAppendOptions = {
  turnId?: string | null;
  rawTraceIds?: string[];
  persist?: boolean;
};

export class MemoryManagerWorkingContextController {
  private context: WorkingContext;
  private readonly finalizer = new WorkingContextFinalizer();

  constructor(private readonly options: {
    workingContext?: WorkingContext;
    snapshotStore: WorkingContextSnapshotStore | null;
    fallbackAgentId: string | null;
  }) {
    this.context = options.workingContext?.copy() ?? new WorkingContext();
  }

  getMessages(): Message[] {
    return this.context.buildMessages();
  }

  getContext(): WorkingContext {
    return this.context.copy();
  }

  replace(context: WorkingContext): void {
    this.context = context.copy();
    this.persist();
  }

  install(context: WorkingContext): void {
    this.context = context.copy();
  }

  // Internal ownership transfer only: caller preallocates and relinquishes this context.
  installOwned(context: WorkingContext): void {
    this.context = context;
  }

  replaceMessage(index: number, message: Message): void {
    this.context.replaceMessage(index, message);
  }

  /**
   * The leading system message says `content`: its content is replaced (its provenance kept), or, when the context does
   * not start with one, a system message with it goes first. Not persisted: the caller persists.
   */
  replaceSystemMessage(content: string): void {
    const messages = this.context.buildMessages();
    const first = messages[0];
    if (first?.role === MessageRole.SYSTEM) {
      first.content = content;
      this.context.replaceMessage(0, first);
      return;
    }
    const system = setWorkingContextMessageProvenance(new Message(MessageRole.SYSTEM, { content }), buildSingleMessageProvenance());
    this.context = this.finalizer.finalize({ messages: [system, ...messages] });
  }

  /**
   * Appends `message` as a new history entry. Its local media is pinned first (the history keeps the bytes the message
   * carried when it entered, whatever happens to the original files), before the finalizer can merge the message into a
   * previous user message; a pinned url takes the place of its source, so every media list keeps its length and order.
   */
  append(message: Message, options: WorkingContextAppendOptions = {}): void {
    const copied = new WorkingContext([message]).buildMessages()[0]!;
    this.pinMedia(copied);
    if (copied.role === MessageRole.USER) {
      createNaturalUserMessageProvenance(copied, {
        kind: 'current_user',
        rawTraceIds: options.rawTraceIds,
        turnId: options.turnId,
      });
    } else {
      setWorkingContextMessageProvenance(
        copied,
        buildSingleMessageProvenance(options.rawTraceIds, options.turnId ?? null),
      );
    }
    this.context.appendMessage(copied);
    this.context = this.finalizer.finalize({ messages: this.context.buildMessages() });
    if (options.persist !== false) this.persist();
  }

  persist(): void {
    const storage = this.storage();
    if (!storage) return;
    storage.snapshotStore.write(storage.agentId, WorkingContextSnapshotSerializer.serialize(this.context, {
      agent_id: storage.agentId,
    }), mediaSourcesOf(this.context.buildMessages()));
  }

  /** Replaces each local media url of `message` by its pinned copy in the run's folder (none without storage). */
  private pinMedia(message: Message): void {
    const storage = this.storage();
    if (!storage) return;
    const pin = (urls: string[]): string[] => urls.map((url) => storage.snapshotStore.pinMedia(storage.agentId, url));
    message.image_urls = pin(message.image_urls);
    message.audio_urls = pin(message.audio_urls);
    message.video_urls = pin(message.video_urls);
  }

  /** The run's snapshot store and agent id; `null` for an in-memory agent (tests), which keeps no files. */
  private storage(): { snapshotStore: WorkingContextSnapshotStore; agentId: string } | null {
    const snapshotStore = this.options.snapshotStore;
    if (!snapshotStore) return null;
    const agentId = snapshotStore.agentId || this.options.fallbackAgentId;
    return agentId ? { snapshotStore, agentId } : null;
  }
}
