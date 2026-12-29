import type { ShownLanguage } from "../shown-language.js";

const en = {
  eyebrow: "AutoByteus application",
  resolving_provider: {
    title: "Resolving application host",
    description: "Selecting the runtime bootstrap provider for this application document.",
  },
  acquiring_bootstrap: {
    title: "Preparing application",
    description: "Waiting for the host to finish runtime preparation.",
  },
  starting_application: {
    title: "Starting application",
    description: "Runtime bootstrap is complete and the business interface is starting.",
  },
  startup_failed: {
    title: "Application failed to start",
    description: "The application could not complete runtime startup.",
  },
};

export const STARTUP_WORDS: Record<ShownLanguage, typeof en> = {
  en,
  "zh-CN": {
    eyebrow: "AutoByteus 应用",
    resolving_provider: { title: "正在查找应用宿主", description: "正在为此应用页面选择启动方式。" },
    acquiring_bootstrap: { title: "正在准备应用", description: "正在等待宿主完成运行准备。" },
    starting_application: { title: "正在启动应用", description: "运行环境已就绪，正在启动应用界面。" },
    startup_failed: { title: "应用启动失败", description: "应用未能完成启动。" },
  },
};
