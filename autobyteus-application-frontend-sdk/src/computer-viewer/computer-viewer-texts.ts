import type { ShownLanguage } from "../shown-language.js";

const en = {
  viewer: "The agent's computer",
  control: "You have control",
  view: "View only",
  giveBack: "Give back",
  takeOver: "Take over",
  maximize: "Maximize",
  restore: "Restore",
  restoreEsc: "Restore (Esc)",
  connecting: "Connecting…",
  ended: {
    removed: "This computer was removed",
    "not-available": "This computer can't be shown",
    "too-many-screens": "Too many screens are open. Close one first.",
    "connection-failed": "This computer can't be shown",
  },
  retry: "Try again",
};

export const COMPUTER_VIEWER_WORDS: Record<ShownLanguage, typeof en> = {
  en,
  "zh-CN": {
    viewer: "智能体的电脑",
    control: "你正在控制",
    view: "仅查看",
    giveBack: "交还",
    takeOver: "接管",
    maximize: "最大化",
    restore: "还原",
    restoreEsc: "还原（Esc）",
    connecting: "正在连接…",
    ended: {
      removed: "这台电脑已被移除",
      "not-available": "无法显示这台电脑",
      "too-many-screens": "打开的屏幕过多，请先关闭一个。",
      "connection-failed": "无法显示这台电脑",
    },
    retry: "重试",
  },
};
