import { Message } from '../llm/utils/messages.js';
import {
  getWorkingContextMessageProvenance,
  setWorkingContextMessageProvenance,
  type MediaRange,
  type UserConstituent,
} from './working-context-provenance.js';

/**
 * The accepted inputs of a request (REQ-013): the turn input and the in-turn inputs it carries.
 * They are appended before the request's recovery snapshot, so a failed call keeps them; the
 * restore then removes their media unless it keeps it (a classified size refusal).
 */

/** Where the working context ended before a request's accepted inputs were appended. */
export type AcceptedInputsStart = Readonly<{ messageCount: number; lastMessageConstituents: number }>;

/**
 * Where an accepted input is: appending merges a user message into a user message before it, so
 * an input is located by its constituents of a message, never by a whole message.
 */
export type AcceptedInputLocation = Readonly<{ messageIndex: number; constituentIndexes: readonly number[] }>;

const userConstituents = (message: Message | undefined): UserConstituent[] => {
  const provenance = message ? getWorkingContextMessageProvenance(message) : null;
  return provenance?.kind === 'composed_user' ? provenance.constituents : [];
};

export const acceptedInputsStart = (messages: readonly Message[]): AcceptedInputsStart => ({
  messageCount: messages.length,
  lastMessageConstituents: userConstituents(messages.at(-1)).length,
});

/** The constituents added after `start`: those of the accepted inputs. */
export const locateAcceptedInputs = (
  messages: readonly Message[],
  start: AcceptedInputsStart,
): AcceptedInputLocation[] => {
  const locations: AcceptedInputLocation[] = [];
  for (let index = Math.max(0, start.messageCount - 1); index < messages.length; index += 1) {
    const count = userConstituents(messages[index]).length;
    const first = index === start.messageCount - 1 ? start.lastMessageConstituents : 0;
    if (count > first) {
      locations.push({ messageIndex: index, constituentIndexes: Array.from({ length: count - first }, (_, i) => first + i) });
    }
  }
  return locations;
};

/**
 * The media-free copy of an accepted input: the same message without the images, audio and
 * video of the given constituents. Its role, text, metadata and the other constituents (with
 * their media) stay unchanged; a message without composed provenance loses all of its media.
 */
export const withoutAcceptedInputMedia = (message: Message, constituentIndexes: readonly number[]): Message => {
  const provenance = getWorkingContextMessageProvenance(message);
  if (provenance?.kind !== 'composed_user') {
    return copyWithMedia(message, { image_urls: [], audio_urls: [], video_urls: [] });
  }
  const removed = new Set(constituentIndexes);
  const media = { image_urls: [] as string[], audio_urls: [] as string[], video_urls: [] as string[] };
  const keep = (urls: readonly string[], range: MediaRange, into: string[], drop: boolean): MediaRange => {
    const start = into.length;
    if (!drop) into.push(...urls.slice(range.start, range.end));
    return { start, end: into.length };
  };
  const constituents = provenance.constituents.map((constituent, index): UserConstituent => {
    if (constituent.kind === 'compacted_memory') return constituent;
    const drop = removed.has(index);
    return {
      ...constituent,
      imageRange: keep(message.image_urls, constituent.imageRange, media.image_urls, drop),
      audioRange: keep(message.audio_urls, constituent.audioRange, media.audio_urls, drop),
      videoRange: keep(message.video_urls, constituent.videoRange, media.video_urls, drop),
    };
  });
  return setWorkingContextMessageProvenance(copyWithMedia(message, media), { kind: 'composed_user', constituents });
};

const copyWithMedia = (
  message: Message,
  media: { image_urls: string[]; audio_urls: string[]; video_urls: string[] },
): Message => new Message(message.role, {
  content: message.content,
  reasoning_content: message.reasoning_content,
  tool_payload: message.tool_payload,
  metadata: message.metadata ? { ...message.metadata } : null,
  ...media,
});
