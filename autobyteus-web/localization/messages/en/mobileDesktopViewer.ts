import type { TranslationCatalog } from '../../runtime/types';

// The phone's desktop viewer: the node desktop (titled as the Computers tab, autobyteus-407, 739) or a computer of an
// open application (titled with its name). Its stream states share the desktop tile's keys.
const messages = {
  "mobile.desktopViewer.title": "Computers",
  "mobile.desktopViewer.view_only": "View only",
  "mobile.desktopViewer.control": "Control",
  "mobile.desktopViewer.keyboard": "Keyboard",
  "mobile.desktopViewer.fit": "Fit",
  "mobile.desktopViewer.full_screen": "Full screen",
  "mobile.desktopViewer.show_controls": "Show controls",
  "mobile.desktopViewer.keyboard_input": "Type on the node desktop",
  "mobile.desktopViewer.clipboard": "Clipboard",
  "mobile.desktopViewer.clipboard_paste_heading": "Paste to the desktop",
  "mobile.desktopViewer.clipboard_paste_label": "Paste text here",
  "mobile.desktopViewer.clipboard_send": "Send to desktop",
  "mobile.desktopViewer.clipboard_copy_heading": "Copy from the desktop",
  "mobile.desktopViewer.clipboard_copy": "Copy",
  "mobile.desktopViewer.clipboard_copied": "Copied",
  "mobile.desktopViewer.clipboard_copy_empty": "Copy something on the desktop first.",
  "mobile.desktopViewer.clipboard_copy_fallback": "Long-press the text to copy it.",
} satisfies TranslationCatalog;

export default messages;
