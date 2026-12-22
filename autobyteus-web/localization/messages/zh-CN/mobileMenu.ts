import type { TranslationCatalog } from '../../runtime/types';

// The run list's menu: the node's Applications and Accounts (autobyteus-902), then the phone's own Text size
// (autobyteus-525). Its title is the menu's accessible name only, not shown (autobyteus-534).
const messages = {
  "mobile.menu.title": "菜单",
  "mobile.menu.close": "关闭菜单",
  "mobile.menu.textSize": "文字大小",
  "mobile.menu.textSize.standard": "标准",
  "mobile.menu.textSize.large": "大",
  "mobile.menu.textSize.largest": "特大",
} satisfies TranslationCatalog;

export default messages;
