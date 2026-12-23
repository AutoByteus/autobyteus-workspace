/**
 * The chat panel's stylesheet (autobyteus-789 DS-F4, AR-008), from the approved design (lead-radar-design
 * `prototype/sdk/agent-chat.css`). It has no brand of its own: the font is the page's, and every colour and the radius
 * come from `--agent-chat-*` custom properties the app sets from its own look; unset, each falls back to a neutral slate
 * and blue: `--agent-chat-accent` #2563eb, `-accent-hover` #1d4ed8, `-accent-soft` #eff6ff, `-surface` #fff, `-subtle`
 * #f8fafc, `-border` #e2e8f0, `-text` #0f172a, `-muted` #64748b, `-danger` #dc2626, `-danger-soft` #fee2e2, `-radius`
 * 12px, `-width` 400px, `-top` 0px. Below 900 px the panel is a bottom sheet.
 */
export const AGENT_CHAT_STYLES = `
.abc-launcher, .abc-panel { font: inherit; color: var(--agent-chat-text, #0f172a); -webkit-font-smoothing: antialiased; }
.abc-launcher[hidden], .abc-panel[hidden], .abc-panel [hidden] { display: none !important; }

/* Launcher: a round button at the bottom right, above the page. */
.abc-launcher { position: fixed; right: 24px; bottom: 24px; z-index: 40; display: inline-flex; align-items: center; justify-content: center; width: 48px; height: 48px; padding: 0; border: 0; border-radius: 50%; background: var(--agent-chat-accent, #2563eb); color: #fff; box-shadow: 0 6px 20px rgba(15, 23, 42, .22); cursor: pointer; transition: background 160ms ease, transform 160ms ease; }
.abc-launcher svg { width: 24px; height: 24px; }
.abc-launcher .abc-spin { box-sizing: border-box; width: 20px; height: 20px; }
.abc-launcher:hover { background: var(--agent-chat-accent-hover, #1d4ed8); }
.abc-launcher:active { transform: scale(.98); }
.abc-launcher:focus-visible { outline: 2px solid var(--agent-chat-accent, #2563eb); outline-offset: 3px; }
.abc-launcher-working { background: var(--agent-chat-surface, #fff); color: var(--agent-chat-text, #0f172a); box-shadow: 0 6px 20px rgba(15, 23, 42, .18), inset 0 0 0 1px var(--agent-chat-border, #e2e8f0); }
.abc-launcher-working:hover { background: var(--agent-chat-subtle, #f8fafc); }
.abc-dot { position: absolute; top: 2px; right: 2px; width: 9px; height: 9px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 2px var(--agent-chat-accent, #2563eb); }

/* Panel: docked at the right on a wide page. */
.abc-panel { position: fixed; z-index: 45; top: var(--agent-chat-top, 0px); right: 0; bottom: 0; width: var(--agent-chat-width, 400px); display: flex; flex-direction: column; background: var(--agent-chat-surface, #fff); border-left: 1px solid var(--agent-chat-border, #e2e8f0); box-shadow: -8px 0 24px rgba(15, 23, 42, .06); }
.abc-room { padding-right: var(--agent-chat-width, 400px); transition: padding-right 200ms ease; }
.abc-handle { display: none; }

.abc-head { flex: none; display: flex; align-items: center; gap: 10px; min-height: 60px; padding: 10px 8px 10px 16px; border-bottom: 1px solid var(--agent-chat-border, #e2e8f0); }
.abc-avatar { flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; background: var(--agent-chat-accent-soft, #eff6ff); color: var(--agent-chat-accent, #2563eb); font-size: 12px; font-weight: 700; letter-spacing: .02em; }
.abc-avatar-lg { width: 44px; height: 44px; font-size: 15px; }
.abc-titles { flex: 1; min-width: 0; }
.abc-title { display: flex; align-items: center; gap: 8px; font-weight: 600; font-size: 15px; line-height: 1.3; }
.abc-status { display: inline-flex; align-items: center; height: 20px; padding: 0 8px; border-radius: 999px; background: var(--agent-chat-accent-soft, #eff6ff); color: var(--agent-chat-accent, #2563eb); font-size: 12px; font-weight: 600; }
.abc-subtitle { font-size: 13px; color: var(--agent-chat-muted, #64748b); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.abc-icon-btn { flex: none; display: grid; place-items: center; width: 40px; height: 40px; border: 0; border-radius: 10px; background: transparent; color: var(--agent-chat-muted, #64748b); cursor: pointer; }
.abc-icon-btn:hover { background: var(--agent-chat-subtle, #f8fafc); color: var(--agent-chat-text, #0f172a); }
.abc-icon-btn:focus-visible, .abc-panel button:focus-visible, .abc-input:focus-visible { outline: 2px solid var(--agent-chat-accent, #2563eb); outline-offset: 1px; }

.abc-log-wrap { position: relative; flex: 1; min-height: 0; }
.abc-log { position: absolute; inset: 0; overflow-y: auto; overscroll-behavior: contain; padding: 8px 16px 16px; scroll-padding-bottom: 16px; display: flex; flex-direction: column; gap: 12px; font-size: 15px; line-height: 1.55; }
/* No line above the input: messages scrolled behind it fade out. The fade is inside the list, so it never covers the
   list's scrollbar. Its height is the list's bottom padding (nothing is faded at the end) and its scroll padding (what
   is scrolled into view stands above it); its margins take back that padding and the list's gap, so it adds no height. */
.abc-log::after { content: ""; position: sticky; bottom: -16px; flex: none; height: 16px; margin: -12px -16px -16px; background: linear-gradient(to top, var(--agent-chat-surface, #fff), transparent); pointer-events: none; }
.abc-day { align-self: center; margin: 8px 0 0; font-size: 12px; font-weight: 600; color: var(--agent-chat-muted, #64748b); }
.abc-loading { margin: auto; color: var(--agent-chat-muted, #64748b); font-size: 14px; }

.abc-row { display: flex; flex-direction: column; }
.abc-user { align-items: flex-end; }
.abc-bubble { max-width: 85%; padding: 8px 12px; border-radius: 16px 16px 4px 16px; background: var(--agent-chat-accent-soft, #eff6ff); white-space: pre-wrap; overflow-wrap: anywhere; }
.abc-queued .abc-bubble { background: var(--agent-chat-subtle, #f8fafc); box-shadow: inset 0 0 0 1px var(--agent-chat-border, #e2e8f0); }
.abc-meta { margin-top: 4px; font-size: 12px; color: var(--agent-chat-muted, #64748b); }
.abc-agent { align-items: flex-start; }
.abc-text { max-width: 100%; white-space: pre-wrap; overflow-wrap: anywhere; }
.abc-streaming::after { content: ""; display: inline-block; width: 7px; height: 15px; margin-left: 2px; vertical-align: -2px; border-radius: 1px; background: var(--agent-chat-accent, #2563eb); animation: abc-blink 1s steps(2) infinite; }

.abc-activity { font-size: 13px; line-height: 1.45; color: var(--agent-chat-muted, #64748b); }
.abc-activity-toggle { display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 8px 0 4px; margin-left: -4px; border: 0; border-radius: 8px; background: transparent; color: var(--agent-chat-muted, #64748b); font: inherit; cursor: pointer; }
.abc-activity-toggle:hover { background: var(--agent-chat-subtle, #f8fafc); color: var(--agent-chat-text, #0f172a); }
.abc-activity-toggle svg { transition: transform 150ms ease; }
.abc-activity.abc-open .abc-activity-toggle svg { transform: rotate(90deg); }
.abc-steps { list-style: none; margin: 2px 0 0; padding: 0 0 0 4px; display: flex; flex-direction: column; gap: 4px; border-left: 2px solid var(--agent-chat-border, #e2e8f0); }
.abc-step { display: flex; align-items: flex-start; gap: 8px; padding-left: 8px; }
.abc-step-mark { flex: none; display: grid; place-items: center; width: 16px; height: 19px; }
.abc-step-done .abc-step-mark { color: #16a34a; }
.abc-step-failed .abc-step-mark { color: var(--agent-chat-danger, #dc2626); font-weight: 700; }
.abc-step-running { color: var(--agent-chat-text, #0f172a); }
.abc-step-label { min-width: 0; overflow-wrap: anywhere; }

.abc-note { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 8px 12px; border-radius: 10px; background: var(--agent-chat-subtle, #f8fafc); box-shadow: inset 0 0 0 1px var(--agent-chat-border, #e2e8f0); font-size: 14px; }
.abc-note-text { flex: 1; min-width: 0; font-weight: 500; }
.abc-note-action { height: 30px; padding: 0 10px; border: 0; border-radius: 8px; background: transparent; color: var(--agent-chat-accent, #2563eb); font: inherit; font-weight: 600; cursor: pointer; }
.abc-note-action:hover { background: var(--agent-chat-accent-soft, #eff6ff); }

.abc-error { display: flex; gap: 10px; padding: 12px; border-radius: var(--agent-chat-radius, 12px); background: var(--agent-chat-danger-soft, #fee2e2); color: #7f1d1d; font-size: 14px; }
.abc-error-icon { flex: none; color: var(--agent-chat-danger, #dc2626); padding-top: 1px; }
.abc-error-body { min-width: 0; }
.abc-error-body strong { display: block; }
.abc-error-body p { margin: 2px 0 8px; overflow-wrap: anywhere; }
.abc-retry { height: 32px; padding: 0 12px; border: 1px solid #fecaca; border-radius: 8px; background: #fff; color: #991b1b; font: inherit; font-weight: 600; cursor: pointer; }
.abc-retry:hover { background: #fff5f5; }
.abc-stopped { align-self: center; font-size: 13px; color: var(--agent-chat-muted, #64748b); }

.abc-empty { margin: auto 0; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 4px; padding: 24px 8px; }
.abc-empty-title { margin: 10px 0 0; font-weight: 600; font-size: 16px; }
.abc-empty-sub { margin: 0 0 12px; color: var(--agent-chat-muted, #64748b); font-size: 14px; }
.abc-chips { display: flex; flex-direction: column; align-items: stretch; gap: 8px; width: 100%; max-width: 320px; }
.abc-chip { min-height: 40px; padding: 8px 14px; border: 1px solid var(--agent-chat-border, #e2e8f0); border-radius: 12px; background: var(--agent-chat-surface, #fff); color: var(--agent-chat-text, #0f172a); font: inherit; font-size: 14px; text-align: left; cursor: pointer; }
.abc-chip:hover { border-color: var(--agent-chat-accent, #2563eb); background: var(--agent-chat-accent-soft, #eff6ff); }

.abc-jump { position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 4px; height: 32px; padding: 0 12px 0 8px; border: 0; border-radius: 999px; background: var(--agent-chat-surface, #fff); color: var(--agent-chat-text, #0f172a); font: inherit; font-size: 13px; font-weight: 600; box-shadow: 0 2px 10px rgba(15, 23, 42, .16), inset 0 0 0 1px var(--agent-chat-border, #e2e8f0); cursor: pointer; }

.abc-workbar { flex: none; display: flex; align-items: center; gap: 8px; min-height: 40px; padding: 6px 16px; font-size: 13px; color: var(--agent-chat-muted, #64748b); }
.abc-worktext { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.abc-composer { flex: none; display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0 8px; padding: 10px 12px 12px 16px; }
.abc-workbar:not([hidden]) + .abc-composer { padding-top: 0; }
.abc-input { flex: 1; min-width: 0; min-height: 44px; max-height: 168px; padding: 11px 14px; border: 1px solid var(--agent-chat-border, #e2e8f0); border-radius: 22px; background: var(--agent-chat-surface, #fff); color: var(--agent-chat-text, #0f172a); font: inherit; font-size: 15px; line-height: 1.45; resize: none; }
.abc-input:focus { outline: none; border-color: var(--agent-chat-accent, #2563eb); box-shadow: 0 0 0 3px var(--agent-chat-accent-soft, #eff6ff); }
.abc-input::placeholder { color: var(--agent-chat-muted, #64748b); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.abc-send { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 50%; background: var(--agent-chat-accent, #2563eb); color: #fff; cursor: pointer; }
.abc-send:hover:not(:disabled) { background: var(--agent-chat-accent-hover, #1d4ed8); }
.abc-send:disabled { background: var(--agent-chat-border, #e2e8f0); color: #fff; cursor: default; }
/* While the agent works and the box is empty, the same button is Stop (a square). Typing turns it back into Send. */
.abc-send.abc-send-stop { background: var(--agent-chat-text, #0f172a); }
.abc-send.abc-send-stop:hover { background: var(--agent-chat-danger, #dc2626); }
/* Voice input: a round button left of Send (grey, red while recording) and its status line above the box. */
.abc-mic { flex: none; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 1px solid var(--agent-chat-border, #e2e8f0); border-radius: 50%; background: var(--agent-chat-subtle, #f8fafc); color: var(--agent-chat-muted, #64748b); cursor: pointer; box-sizing: border-box; }
.abc-mic:hover { color: var(--agent-chat-text, #0f172a); }
.abc-mic:focus-visible { outline: 2px solid var(--agent-chat-accent, #2563eb); outline-offset: 2px; }
.abc-mic[aria-disabled="true"] { opacity: .6; cursor: default; }
.abc-mic.abc-mic-recording, .abc-mic.abc-mic-recording:hover { border-color: transparent; background: var(--agent-chat-danger, #dc2626); color: #fff; }
.abc-voice-status { flex: 1 0 100%; display: flex; flex-wrap: wrap; align-items: center; column-gap: 8px; font-size: 13px; line-height: 1.4; color: var(--agent-chat-muted, #64748b); }
.abc-voice-status:not(:empty) { padding: 0 4px 8px 0; }
.abc-voice-mark { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--agent-chat-accent, #2563eb); }
.abc-voice-recording .abc-voice-mark { background: var(--agent-chat-danger, #dc2626); animation: abc-blink 1.2s steps(1) infinite; }
.abc-voice-text { min-width: 0; }
.abc-voice-slow { box-sizing: border-box; flex: 0 0 100%; margin-top: 2px; padding-left: 16px; font-size: 12px; }
.abc-voice-time { flex: none; margin-left: auto; font-variant-numeric: tabular-nums; }

.abc-spin { flex: none; display: inline-block; width: 16px; height: 16px; border-radius: 50%; border: 2px solid var(--agent-chat-accent-soft, #eff6ff); border-top-color: var(--agent-chat-accent, #2563eb); animation: abc-spin .8s linear infinite; }
.abc-spin-sm { width: 12px; height: 12px; }
@keyframes abc-spin { to { transform: rotate(360deg); } }
@keyframes abc-blink { 50% { opacity: 0; } }

/* A phone (narrower than 900 px): a bottom sheet over the page's lower part, so the results stay in view above it;
   taller on request and while typing (the keyboard shrinks the visible height, the sheet stays above it). */
@media (max-width: 899px) {
  .abc-launcher { right: 16px; bottom: max(16px, env(safe-area-inset-bottom)); width: 52px; height: 52px; }
  .abc-room { padding-right: 0; }
  .abc-panel { top: auto; left: 0; width: auto; height: min(58dvh, 520px); border-left: 0; border-radius: 18px 18px 0 0; box-shadow: 0 -8px 32px rgba(15, 23, 42, .18); transition: height 200ms ease; }
  .abc-panel.abc-tall { height: calc(100dvh - 8px); }
  .abc-panel.abc-peek { height: auto; }
  .abc-panel.abc-peek .abc-log-wrap, .abc-panel.abc-peek .abc-workbar, .abc-panel.abc-peek .abc-composer { display: none; }
  .abc-panel.abc-peek .abc-head { cursor: pointer; border-bottom: 0; padding-bottom: max(10px, env(safe-area-inset-bottom)); }
  .abc-handle { display: flex; justify-content: center; padding: 8px 0 2px; cursor: pointer; }
  .abc-handle span { width: 40px; height: 4px; border-radius: 2px; background: #cbd5e1; }
  .abc-head { min-height: 52px; padding-top: 4px; }
  .abc-composer { padding-bottom: max(12px, env(safe-area-inset-bottom)); }
  .abc-input { font-size: 16px; } /* 16 px: phones do not zoom into the field */
}
@media (prefers-reduced-motion: reduce) { .abc-panel, .abc-room, .abc-launcher { transition: none; } .abc-spin, .abc-streaming::after, .abc-voice-recording .abc-voice-mark { animation: none; } }
.abc-earlier { align-self: center; font-size: 12px; color: var(--agent-chat-muted, #64748b); }
/* ---- The header: the agent's name (and the app's subtitle) on the first line, the conversation's model under it.
   On a narrow header the runtime's name gives way first; the model's name stays whole. ---- */
.abc-title-name { flex: none; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.abc-title-sub { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 400; color: var(--agent-chat-muted, #64748b); }
.abc-title-sub::before { content: "·"; margin-right: 6px; }
.abc-status { flex: none; }
.abc-model { display: inline-flex; align-items: center; gap: 6px; max-width: calc(100% + 6px); min-height: 26px; margin: 1px 0 -1px -6px; padding: 0 4px 0 6px; border: 0; border-radius: 6px; background: transparent; color: var(--agent-chat-text, #0f172a); font: inherit; font-size: 13px; line-height: 1.3; text-align: left; cursor: pointer; }
.abc-model:hover, .abc-model[aria-expanded="true"] { background: var(--agent-chat-subtle, #f8fafc); box-shadow: inset 0 0 0 1px var(--agent-chat-border, #e2e8f0); }
.abc-model-static { cursor: default; }
.abc-model-name { flex: 0 0 auto; max-width: calc(100% - 30px); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
.abc-model-runtime { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--agent-chat-muted, #64748b); }
.abc-model-chevron { flex: none; display: grid; color: var(--agent-chat-muted, #64748b); }
.abc-model[aria-expanded="true"] .abc-model-chevron svg { transform: rotate(180deg); }

/* ---- The header's picker: a layer under the header, over the conversation ---------------------------------------- */
.abc-layer-wrap { position: absolute; left: 0; right: 0; bottom: 0; z-index: 3; }
.abc-scrim { position: absolute; inset: 0; background: rgba(15, 23, 42, .28); }
.abc-layer { position: relative; max-height: 100%; overflow-y: auto; overscroll-behavior: contain; padding: 14px 16px 16px; background: var(--agent-chat-surface, #fff); border-bottom: 1px solid var(--agent-chat-border, #e2e8f0); box-shadow: 0 12px 28px rgba(15, 23, 42, .16); }
.abc-layer .abc-picker { margin: 0; padding: 0; border: 0; box-shadow: none; }

/* ---- Buttons on the card and in the picker ------------------------------------------------------------------------ */
.abc-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 36px; padding: 0 14px; border: 1px solid transparent; border-radius: 8px; font: inherit; font-size: 14px; font-weight: 600; line-height: 1; white-space: nowrap; cursor: pointer; }
.abc-btn:disabled { cursor: default; opacity: .6; }
.abc-btn-primary { background: var(--agent-chat-accent, #2563eb); color: #fff; }
.abc-btn-primary:hover:not(:disabled) { background: var(--agent-chat-accent-hover, #1d4ed8); }
.abc-btn-primary .abc-spin { border-color: rgba(255, 255, 255, .45); border-top-color: #fff; }
.abc-btn-secondary { background: var(--agent-chat-surface, #fff); color: var(--agent-chat-text, #0f172a); border-color: rgba(15, 23, 42, .16); }
.abc-btn-secondary:hover:not(:disabled) { background: var(--agent-chat-subtle, #f8fafc); }

/* ---- The failed-turn card: the panel's error box with the main product's content ------------------------------------ */
.abc-failure .abc-error-icon { padding-top: 0; }
.abc-failure .abc-error-body { flex: 1; }
.abc-failure .abc-failure-title { font-weight: 700; line-height: 20px; }
.abc-failure .abc-error-body p.abc-failure-reset,
.abc-failure .abc-error-body p.abc-failure-message { margin: 2px 0 0; }
.abc-failure .abc-error-body p.abc-failure-guide { margin: 6px 0 0; }
.abc-failure-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.abc-failure .abc-error-body p.abc-refusal, .abc-layer p.abc-refusal { display: flex; align-items: flex-start; gap: 6px; margin: 10px 0 0; font-weight: 500; }
.abc-refusal-icon { flex: none; display: grid; padding-top: 2px; }
.abc-picker-refusal { color: #991b1b; font-size: 14px; }
.abc-failure-details { margin-top: 10px; font-size: 13px; }
.abc-failure-details summary { display: inline-flex; align-items: center; gap: 4px; list-style: none; color: #991b1b; font-weight: 500; cursor: pointer; border-radius: 4px; }
.abc-failure-details summary::-webkit-details-marker { display: none; }
.abc-failure-details summary:focus-visible { outline: 2px solid var(--agent-chat-accent, #2563eb); outline-offset: 2px; }
.abc-caret { display: grid; transition: transform 150ms ease; }
.abc-failure-details[open] .abc-caret { transform: rotate(90deg); }
.abc-failure-details pre { margin: 6px 0 0; padding: 8px 10px; border-radius: 8px; background: rgba(255, 255, 255, .65); color: #7f1d1d; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }

/* ---- The picker: Model and Thinking, then Cancel and the switch ----------------------------------------------------- */
.abc-picker { margin-top: 12px; padding: 12px; border: 1px solid var(--agent-chat-border, #e2e8f0); border-radius: 12px; background: var(--agent-chat-surface, #fff); box-shadow: 0 1px 2px rgba(15, 23, 42, .05); color: var(--agent-chat-text, #0f172a); font-size: 14px; scroll-margin: 12px; }
.abc-picker-loading { display: flex; align-items: center; gap: 8px; color: var(--agent-chat-muted, #64748b); }
.abc-failure .abc-error-body p.abc-picker-empty, .abc-picker-empty { margin: 0; color: var(--agent-chat-text, #0f172a); }
.abc-picker-rows { display: flex; flex-direction: column; gap: 10px; }
.abc-picker-row { display: flex; flex-direction: column; gap: 4px; }
.abc-picker-label { font-size: 12px; font-weight: 600; color: var(--agent-chat-muted, #64748b); }
.abc-select { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 40px; padding: 5px 10px 5px 12px; border: 1px solid var(--agent-chat-border, #e2e8f0); border-radius: 10px; background: var(--agent-chat-surface, #fff); color: var(--agent-chat-text, #0f172a); font: inherit; text-align: left; cursor: pointer; }
.abc-select:hover:not(:disabled) { border-color: #cbd5e1; }
.abc-select[aria-expanded="true"] { border-color: var(--agent-chat-accent, #2563eb); box-shadow: 0 0 0 3px var(--agent-chat-accent-soft, #eff6ff); }
.abc-select:disabled { cursor: default; opacity: .7; }
.abc-select-value { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.abc-select-line { display: flex; align-items: center; gap: 8px; min-width: 0; }
.abc-select-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px; font-weight: 600; line-height: 20px; }
.abc-select-compact .abc-select-name { flex: 1; font-weight: 500; }
.abc-select-sub { font-size: 12px; line-height: 16px; color: var(--agent-chat-muted, #64748b); }
.abc-select-chevron { flex: none; display: grid; color: var(--agent-chat-muted, #64748b); }
.abc-select[aria-expanded="true"] .abc-select-chevron svg { transform: rotate(180deg); }
.abc-suggested { flex: none; display: inline-flex; align-items: center; height: 20px; padding: 0 7px; border-radius: 999px; background: var(--agent-chat-accent-soft, #eff6ff); color: var(--agent-chat-accent, #2563eb); font-size: 11px; font-weight: 600; }
.abc-picker-na { min-height: 24px; font-size: 14px; color: var(--agent-chat-muted, #64748b); }
.abc-options { max-height: 264px; overflow-y: auto; overscroll-behavior: contain; padding: 4px; border: 1px solid var(--agent-chat-border, #e2e8f0); border-radius: 10px; background: var(--agent-chat-surface, #fff); box-shadow: 0 8px 24px rgba(15, 23, 42, .12); }
.abc-options-group { padding: 8px 10px 4px; font-size: 11px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--agent-chat-muted, #64748b); }
.abc-option { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 40px; padding: 0 10px; border: 0; border-radius: 8px; background: transparent; color: var(--agent-chat-text, #0f172a); font: inherit; font-size: 14px; text-align: left; cursor: pointer; }
.abc-option:hover { background: var(--agent-chat-subtle, #f8fafc); }
.abc-option-selected, .abc-option-selected:hover { background: var(--agent-chat-accent-soft, #eff6ff); }
.abc-option-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.abc-option-tag { flex: none; font-size: 12px; color: var(--agent-chat-muted, #64748b); }
.abc-option-check { flex: none; display: grid; width: 16px; color: var(--agent-chat-accent, #2563eb); }
.abc-picker-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; }

/* ---- A platform notice row ("Agent runtime changed", "Continued after an error"): light, not an alert ---------------- */
.abc-notice { display: flex; align-items: flex-start; gap: 8px; padding: 2px 0; }
.abc-notice-icon { flex: none; display: grid; padding-top: 1px; color: #94a3b8; }
.abc-notice-body { min-width: 0; }
.abc-notice-label { font-size: 11px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--agent-chat-muted, #64748b); }
.abc-notice-solo { align-items: center; }
.abc-notice-solo .abc-notice-icon { padding-top: 0; }
.abc-notice-text { margin-top: 2px; font-size: 14px; line-height: 1.5; color: #475569; overflow-wrap: anywhere; }

/* ---- A phone: bigger touch targets; Continue and Switch model share the row; the switch fills the picker's row ----- */
@media (max-width: 899px) {
  .abc-model { min-height: 30px; }
  .abc-btn { height: 40px; }
  .abc-failure-actions .abc-btn { flex: 1 1 0; }
  .abc-picker-actions .abc-btn-secondary { flex: none; padding: 0 18px; }
  .abc-picker-actions .abc-btn-wide { flex: 1; }
  .abc-select { min-height: 44px; }
  .abc-option { min-height: 44px; }
}
@media (prefers-reduced-motion: reduce) { .abc-caret { transition: none; } }

.abc-layer, .abc-select, .abc-option, .abc-btn { box-sizing: border-box; }
.abc-failure-refusal { color: #991b1b; }
.abc-picker-actions .abc-btn { min-width: 0; }
@media (max-width: 400px) {
  .abc-picker-actions .abc-btn, .abc-failure-actions .abc-btn { padding: 0 8px; }
}
@media (max-width: 350px) {
  .abc-picker-actions { flex-wrap: wrap; }
  .abc-picker-actions .abc-btn-wide { flex-basis: 100%; }
}
`;

const STYLE_MARKER = "data-autobyteus-agent-chat";

/** Adds the panel's one style element to the page's document the first time a panel mounts; later mounts reuse it. */
export const ensureAgentChatStyles = (doc: Document): void => {
  if (doc.head.querySelector(`style[${STYLE_MARKER}]`)) return;
  const style = doc.createElement("style");
  style.setAttribute(STYLE_MARKER, "");
  style.textContent = AGENT_CHAT_STYLES;
  doc.head.append(style);
};
