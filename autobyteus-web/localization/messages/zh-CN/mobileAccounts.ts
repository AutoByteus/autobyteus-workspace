import type { TranslationCatalog } from '../../runtime/types';

// autobyteus-902: the phone's Accounts screen. Its other texts are the desktop page's (settings.agentRuntimes.*).
const messages = {
  "mobile.accounts.title": "账号",
  "mobile.accounts.switchQuestion": "将 {{name}} 切换到 {{who}}？",
  "mobile.accounts.effect": "它在 {{node}} 上的智能体都将使用此账号。",
  "mobile.accounts.running.one": "1 个运行中的智能体会停止。如果它正在工作或已达到用量上限，会自动继续。",
  "mobile.accounts.running.other": "{{count}} 个运行中的智能体会停止。其中正在工作或已达到用量上限的会自动继续。",
  "mobile.accounts.switching": "切换中…",
  "mobile.accounts.note.checking": "连接已中断。正在检查当前使用的账号…",
  "mobile.accounts.note.answerLost": "连接曾中断。智能体现在使用 {{active}}。",
  "mobile.accounts.note.ended": "{{who}} 已退出登录。请在电脑上登录后再使用。",
  "mobile.accounts.note.busy": "{{name}} 正在进行另一项账号更改。请稍后重试。",
  "mobile.accounts.onComputer": "请在电脑上的 AutoByteus 中登录和添加账号。",
  "mobile.accounts.cantReach": "无法连接到 {{node}}。",
  "mobile.accounts.accessOff": "{{node}} 可以连接，但手机访问已关闭。",
  "mobile.accounts.notKnown": "尚不清楚 {{name}} 是否已切换到 {{who}}。{{node}} 有响应后，结果会显示在这里。",
  "mobile.accounts.retry": "重试",
  "mobile.accounts.loading": "正在加载账号",
  "mobile.accounts.back": "返回",
} satisfies TranslationCatalog;

export default messages;
