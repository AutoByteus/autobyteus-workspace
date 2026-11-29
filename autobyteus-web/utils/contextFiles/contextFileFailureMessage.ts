import type { TranslationKey, TranslationParams } from '~/localization/runtime/types';
import type { ContextFileFailureGroup } from './contextFileUploadFailure';

const KEYS = 'agentInput.components.agentInput.ContextFilePathInputArea';

/** The localized line of one failure group: the file names and the reason. Never any server text. */
export const contextFileFailureMessage = (
  group: ContextFileFailureGroup,
  translate: (key: TranslationKey, params?: TranslationParams) => string,
): string => {
  const name = group.fileNames.join(', ');
  switch (group.failure.reason) {
    case 'unsupported_type':
      return translate(`${KEYS}.upload_unsupported_type`, { name });
    case 'disk_full':
      return translate(`${KEYS}.upload_disk_full`, { name });
    case 'interrupted':
      return translate(`${KEYS}.upload_interrupted`, { name });
    default:
      return translate(`${KEYS}.upload_failed`, { name });
  }
};
