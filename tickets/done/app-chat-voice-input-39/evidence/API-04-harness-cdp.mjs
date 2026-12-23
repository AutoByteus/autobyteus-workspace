// evidence harness, autobyteus-39 API/E2E, 2026-12-22, commit a33b82c655; run from the scratch folder (node step.mjs <cdp port> <file>)
// Shared attach helper for the isolated instance (attach only; the instance is started and stopped by app.sh).
import { createRequire } from 'node:module';
export const E = '/home/ryan-ai/hdd_drive/ab39-e2e';
export const { chromium } = createRequire(`${E}/clone/autobyteus-web/package.json`)('playwright-core');
export const attach = async (port) => {
  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
  const context = browser.contexts()[0];
  const page = context.pages().find((p) => p.url().startsWith('file:')) ?? context.pages()[0];
  return { browser, context, page };
};
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const waitFor = async (description, fn, ms = 30000) => {
  const deadline = Date.now() + ms; let last;
  while (Date.now() < deadline) { try { const v = await fn(); if (v) return v; } catch (e) { last = e; } await sleep(150); }
  throw new Error(`Timed out waiting for ${description}${last ? `: ${last.message}` : ''}`);
};
