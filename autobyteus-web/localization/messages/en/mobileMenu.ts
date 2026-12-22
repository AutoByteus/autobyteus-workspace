import type { TranslationCatalog } from '../../runtime/types';

// The run list's menu: the node's Applications and Accounts (autobyteus-902), then the phone's own Text size
// (autobyteus-525). Its title is the menu's accessible name only, not shown (autobyteus-534).
const messages = {
  "mobile.menu.title": "Menu",
  "mobile.menu.close": "Close menu",
  "mobile.menu.textSize": "Text size",
  "mobile.menu.textSize.standard": "Standard",
  "mobile.menu.textSize.large": "Large",
  "mobile.menu.textSize.largest": "Largest",
} satisfies TranslationCatalog;

export default messages;
