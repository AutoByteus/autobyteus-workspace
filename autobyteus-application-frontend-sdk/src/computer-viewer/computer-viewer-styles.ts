import { addPageStyleOnce } from "../page-style.js";

/**
 * The computer viewer's stylesheet (autobyteus-995), from the approved picture. It has no brand of its own: the font is
 * the page's, and the colours and the corner radius come from `--computer-viewer-*` custom properties the application
 * sets from its own look; unset, each falls back to a neutral slate and blue: `--computer-viewer-accent` #2563eb,
 * `-surface` #fff, `-subtle` #f1f5f9, `-border` #e2e8f0, `-text` #0f172a, `-muted` #64748b, `-radius` 10px. The buttons
 * are selected as `.acv .acv-…` so that an application's own `button` rules leave them as they are.
 */
const COMPUTER_VIEWER_STYLES = `
.acv { display: flex; flex-direction: column; width: 100%; min-width: 0; min-height: 0; max-height: 100%; }
.acv [hidden] { display: none !important; }
.acv-frame { display: flex; flex-direction: column; min-width: 0; min-height: 0; box-sizing: border-box; padding: 0; overflow: hidden; border: 1px solid var(--computer-viewer-border, #e2e8f0); border-radius: var(--computer-viewer-radius, 10px); background: var(--computer-viewer-surface, #fff); color: var(--computer-viewer-text, #0f172a); font: inherit; font-size: 14px; outline: none; }
.acv[data-mode="control"] .acv-frame { border-color: var(--computer-viewer-accent, #2563eb); box-shadow: 0 0 0 1px var(--computer-viewer-accent, #2563eb); }
.acv-bar { flex: none; display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 6px 0 14px; }
.acv-state { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--computer-viewer-muted, #64748b); font-size: 13px; }
.acv[data-mode="control"] .acv-state { color: var(--computer-viewer-text, #0f172a); font-weight: 600; }
.acv .acv-btn { flex: none; height: 32px; margin: 0; padding: 0 14px; border: 0; border-radius: 8px; background: color-mix(in srgb, var(--computer-viewer-accent, #2563eb) 10%, transparent); color: var(--computer-viewer-accent, #2563eb); font: inherit; font-size: 14px; font-weight: 600; white-space: nowrap; cursor: pointer; }
.acv .acv-btn:disabled { opacity: .6; cursor: default; }
.acv .acv-btn:hover:not(:disabled) { filter: brightness(.97); }
.acv .acv-icon { flex: none; display: grid; place-items: center; width: 32px; height: 32px; margin: 0; padding: 0; border: 0; border-radius: 8px; background: transparent; color: var(--computer-viewer-muted, #64748b); cursor: pointer; }
.acv .acv-icon:hover { background: var(--computer-viewer-subtle, #f1f5f9); }
.acv button:focus-visible { outline: 2px solid var(--computer-viewer-accent, #2563eb); outline-offset: 1px; }
.acv-restore-icon, .acv-frame:popover-open .acv-maximize-icon { display: none; }
.acv-frame:popover-open .acv-restore-icon { display: inline; }
.acv-stage { position: relative; flex: 0 1 auto; width: 100%; min-height: 0; aspect-ratio: 16 / 9; overflow: hidden; background: var(--computer-viewer-subtle, #f1f5f9); }
.acv-screen { position: absolute; inset: 0; }
.acv-says { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 16px; text-align: center; background: var(--computer-viewer-subtle, #f1f5f9); font-size: 15px; }
.acv .acv-frame:popover-open { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; border-radius: 0; }
.acv-frame:popover-open .acv-stage { flex: 1; aspect-ratio: auto; }
@media (pointer: coarse) {
  .acv-bar { height: 52px; }
  .acv .acv-btn { height: 40px; }
  .acv .acv-icon { width: 40px; height: 40px; }
}
`;

/** Adds the viewer's one style element to the page's document the first time a viewer mounts; later mounts reuse it. */
export const ensureComputerViewerStyles = (doc: Document): void =>
  addPageStyleOnce(doc, "data-autobyteus-computer-viewer", COMPUTER_VIEWER_STYLES);
