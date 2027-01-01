/** Notices combined with one input for the model. The input itself may be presented as a notice. */
export const PLATFORM_INPUT_PREFACE_METADATA_KEY = 'platform_input_preface';

export type PlatformNotice = Readonly<{
  content: string;
  senderId: string;
  /** Same id on the message, its stored trace and its published notice. */
  noticeId: string;
  /** False when another row (the runtime hand-over marker) already represents this notice. */
  recordAsNotice?: boolean;
}>;

export type PlatformInputPreface = Readonly<{
  notices: readonly PlatformNotice[];
  originalContent: string;
}>;

const nonEmpty = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;

export const platformInputPrefaceMetadata = (preface: PlatformInputPreface): Record<string, unknown> => ({
  [PLATFORM_INPUT_PREFACE_METADATA_KEY]: {
    notices: preface.notices.map((notice) => ({
      content: notice.content,
      sender_id: notice.senderId,
      notice_id: notice.noticeId,
      ...(notice.recordAsNotice === false ? { record_as_notice: false } : {}),
    })),
    original_content: preface.originalContent,
  },
});

/** A malformed entry invalidates the whole tag: a partial list cannot identify the prefix to strip. */
export const readPlatformInputPreface = (
  metadata: Readonly<Record<string, unknown>> | null | undefined,
): PlatformInputPreface | null => {
  const value = metadata?.[PLATFORM_INPUT_PREFACE_METADATA_KEY];
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  if (typeof record.original_content !== 'string' || !Array.isArray(record.notices) || !record.notices.length) return null;
  const notices: PlatformNotice[] = [];
  for (const entry of record.notices) {
    if (!entry || typeof entry !== 'object') return null;
    const { content, sender_id, notice_id, record_as_notice } = entry;
    if (!nonEmpty(content) || !nonEmpty(sender_id) || !nonEmpty(notice_id)) return null;
    if (record_as_notice !== undefined && record_as_notice !== false) return null;
    notices.push(Object.freeze({ content, senderId: sender_id, noticeId: notice_id, recordAsNotice: record_as_notice !== false }));
  }
  return Object.freeze({ notices: Object.freeze(notices), originalContent: record.original_content });
};

export const combineNoticesWithInput = (notices: readonly PlatformNotice[], input: string): string =>
  [...notices.map((notice) => notice.content), input].join('\n\n');

/** Keep edits by content processors unless they rewrote the prefix itself. */
export const stripPlatformInputPreface = (content: string, preface: PlatformInputPreface): string => {
  const prefix = combineNoticesWithInput(preface.notices, '');
  return content.startsWith(prefix) ? content.slice(prefix.length) : preface.originalContent;
};

/** "Show the full message" includes the hand-over text, not its shorter marker or separately recorded notices. */
export const noticeTextShownWithInput = (notices: readonly Pick<PlatformNotice, 'content' | 'recordAsNotice'>[]): string | undefined =>
  notices.find((notice) => notice.recordAsNotice === false)?.content;
