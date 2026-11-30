import type { ContextAttachmentType } from '~/types/conversation';

/** The Iconify icon of a context attachment's type (from the local icon bundle, as every icon in the web). */
export const getContextAttachmentIcon = (type: ContextAttachmentType): string => {
  switch (type) {
    case 'Image':
      return 'heroicons:photo';
    case 'Audio':
      return 'heroicons:musical-note';
    case 'Video':
      return 'heroicons:film';
    case 'Pdf':
      return 'mdi:file-pdf-box';
    case 'Markdown':
    case 'Text':
      return 'heroicons:document-text';
    case 'Csv':
    case 'Xlsx':
      return 'mdi:file-excel-box';
    case 'Docx':
      return 'mdi:file-word-box';
    case 'Pptx':
      return 'mdi:file-powerpoint-box';
    case 'Json':
    case 'Javascript':
    case 'Python':
    case 'Xml':
    case 'Html':
      return 'heroicons:code-bracket';
    default:
      return 'heroicons:document';
  }
};
