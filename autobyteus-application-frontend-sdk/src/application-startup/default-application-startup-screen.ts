import type { ApplicationStartupState } from "./application-startup-types.js";
import { shownLanguageOf } from "../shown-language.js";
import { STARTUP_WORDS } from "./startup-screen-texts.js";

const escapeHtml = (value: string): string => (
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
);

export const renderDefaultApplicationStartupScreen = (input: {
  rootElement: HTMLElement;
  state: ApplicationStartupState;
  language: string;
  errorMessage?: string | null;
}): void => {
  if (input.state === "handoff_complete" || input.state === "disposed") {
    return;
  }
  const shown = shownLanguageOf(input.language);
  const words = STARTUP_WORDS[shown];
  const copy = words[input.state];
  const detail = input.state === "startup_failed" && input.errorMessage?.trim();
  const detailHtml = detail
    ? `<div style="margin-top:16px;border-radius:12px;background:rgba(15,23,42,0.72);padding:14px 16px;color:#cbd5e1;font-size:13px;line-height:1.5;word-break:break-word;">${escapeHtml(detail)}</div>`
    : "";
  const loading = input.state !== "startup_failed";
  const statusHtml = loading
    ? `<div aria-hidden="true" style="height:28px;width:28px;border-radius:999px;border:3px solid rgba(96,165,250,0.2);border-top-color:#60a5fa;animation:autobyteus-app-spin 1s linear infinite;"></div>`
    : `<div aria-hidden="true" style="display:flex;height:28px;width:28px;align-items:center;justify-content:center;border-radius:999px;background:rgba(96,165,250,0.12);color:#93c5fd;font-size:18px;line-height:1;">!</div>`;

  input.rootElement.innerHTML = `
    <section lang="${shown}" style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at top, #172554 0%, #020617 55%, #020617 100%);padding:32px;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#e2e8f0;box-sizing:border-box;">
      <div style="width:min(100%,560px);border:1px solid rgba(148,163,184,0.18);border-radius:24px;background:rgba(15,23,42,0.88);box-shadow:0 24px 60px rgba(2,6,23,0.4);padding:28px 28px 24px;backdrop-filter:blur(8px);">
        <style>@keyframes autobyteus-app-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}</style>
        <div style="display:flex;align-items:center;gap:14px;">
          ${statusHtml}
          <div>
            <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#93c5fd;">${escapeHtml(words.eyebrow)}</div>
            <h1 style="margin:6px 0 0;font-size:28px;line-height:1.2;font-weight:700;color:#f8fafc;">${escapeHtml(copy.title)}</h1>
          </div>
        </div>
        <p style="margin:18px 0 0;font-size:15px;line-height:1.7;color:#cbd5e1;">${escapeHtml(copy.description)}</p>
        ${detailHtml}
      </div>
    </section>
  `;
};
