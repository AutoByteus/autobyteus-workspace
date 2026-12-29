import type { TranslationCatalog } from '../../runtime/types';

// The phone's desktop viewer: the node desktop (titled as the Computers tab, autobyteus-407, 739) or a computer of an
// open application (titled with its name). Its stream states share the desktop tile's keys.
const messages = {
  "mobile.desktopViewer.title": "电脑",
  "mobile.desktopViewer.view_only": "仅查看",
  "mobile.desktopViewer.control": "控制",
  "mobile.desktopViewer.keyboard": "键盘",
  "mobile.desktopViewer.fit": "适应屏幕",
  "mobile.desktopViewer.full_screen": "全屏",
  "mobile.desktopViewer.show_controls": "显示控件",
  "mobile.desktopViewer.keyboard_input": "在节点桌面上输入",
  "mobile.desktopViewer.clipboard": "剪贴板",
  "mobile.desktopViewer.clipboard_paste_heading": "粘贴到桌面",
  "mobile.desktopViewer.clipboard_paste_label": "在此粘贴文本",
  "mobile.desktopViewer.clipboard_send": "发送到桌面",
  "mobile.desktopViewer.clipboard_copy_heading": "从桌面复制",
  "mobile.desktopViewer.clipboard_copy": "复制",
  "mobile.desktopViewer.clipboard_copied": "已复制",
  "mobile.desktopViewer.clipboard_copy_empty": "请先在桌面上复制内容。",
  "mobile.desktopViewer.clipboard_copy_fallback": "长按文本即可复制。",
} satisfies TranslationCatalog;

export default messages;
