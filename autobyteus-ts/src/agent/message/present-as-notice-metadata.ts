/**
 * An input the person sees as a platform notice, not as a message from the person (autobyteus-646 R-10).
 *
 * The message stays an ordinary input: the model reads it, and a pending platform notice (a preface) can combine into
 * it as into any input. Memory records its input part as a system notice trace from `senderId`, never as a user trace,
 * so a conversation replays it as a labelled notice row. The tag is generic: it carries no knowledge of what the
 * notice is about.
 */
export const PRESENT_AS_NOTICE_METADATA_KEY = 'present_as_notice';

export type NoticeDetails = Readonly<Record<string, unknown>>;
export type PresentAsNotice = Readonly<{ senderId: string; details?: NoticeDetails }>;

export const readNoticeDetails = (value: unknown): NoticeDetails | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as NoticeDetails : null;

/** Metadata entries that tag a message to be presented as a notice from `senderId`. */
export const presentAsNoticeMetadata = (notice: PresentAsNotice): Record<string, unknown> => ({
  [PRESENT_AS_NOTICE_METADATA_KEY]: { sender_id: notice.senderId, ...(notice.details ? { details: notice.details } : {}) },
});

/** The notice presentation a message asks for, or null when it asks for none (or the tag is malformed). */
export const readPresentAsNotice = (metadata: Readonly<Record<string, unknown>> | null | undefined):
  Readonly<{ senderId: string; details: NoticeDetails | null }> | null => {
  const value = metadata?.[PRESENT_AS_NOTICE_METADATA_KEY];
  if (!value || typeof value !== 'object') return null;
  const { sender_id: senderId, details } = value as Record<string, unknown>;
  return typeof senderId === 'string' && senderId.trim() ? Object.freeze({ senderId: senderId.trim(), details: readNoticeDetails(details) }) : null;
};
