import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { harness, versionProgram, type Harness } from "./node-installs-fixtures.js";

const stable = "1.0.117";
const unified = "2.0.25";
const offer = (version = unified) => ({ channel: "unified", version, switchArgv: null });
let h: Harness;
afterEach(() => h?.cleanup());
const start = async () => {
  const store = h.reopen();
  store.open();
  await store.reconcile();
  return store;
};
type Store = Harness["installs"];
const check = (store: Store) => store.readNewestVersion(h.strategyOf("grok"));
const update = (store: Store, target = stable) => store.startUpdate(h.strategyOf("grok"), "grok", "1.0.106", target).finished;
const change = (store: Store, version = unified) => store.startSwitchChannel(h.strategyOf("grok"), "grok", stable, offer(version)).finished;
const state = () => (h.state().runtimes as { grok: Record<string, unknown> }).grok;

describe("Grok node copies and channels", () => {
  it.each(["", " [stable]", " [alpha]"])("reads stable even with a cached tag '%s'; update stays there", async (tag) => {
    h = await harness({ images: { grok: "1.0.106" + tag }, newest: { grok: stable } });
    const store = await start();
    expect(await check(store)).toEqual({ version: stable, channel: "stable", newerChannel: offer() });
    expect(await update(store, "2.0.99")).toEqual({ result: "installed", version: stable });
    expect(h.packageInstalls[0]).toMatchObject({ version: stable, channel: "stable", nodeDir: null });
    expect(h.downloads).toEqual([]);
  });

  it("uses unified for a missing program, and re-reads the active channel for a stale Update", async () => {
    h = await harness();
    const store = await start();
    await expect(check(store)).rejects.toThrow();
    expect(await store.startInstall(h.strategyOf("grok"))!.finished).toEqual({ result: "installed", version: unified });
    expect(await check(store)).toEqual({ channel: "unified", version: unified, newerChannel: null });
    h.feeds.unified = "2.0.26";
    expect(await update(store)).toEqual({ result: "installed", version: "2.0.26" });
    expect(h.packageInstalls.map((r) => r.channel)).toEqual(["unified", "unified"]);
  });

  it("does not mistake unreadable output for stable or require an optional offer", async () => {
    h = await harness({ images: { grok: "unreadable" }, newest: { grok: stable } });
    const store = h.reopen();
    store.open();
    await expect(check(store)).rejects.toThrow("Could not read the installed grok version.");
    versionProgram(path.join(h.imageBin, "grok"), "grok", stable);
    h.feeds.unified = null;
    expect(await check(store)).toEqual({ channel: "stable", version: stable, newerChannel: null });
  });

  it("can retry a failed Switch but rejects a script that gives a different version", async () => {
    let bad = true;
    h = await harness({ images: { grok: stable }, installs: () => bad ? { prints: "2.0.26 [unified]" } : {} });
    const store = await start();
    expect(await change(store)).toMatchObject({ result: "failed" });
    expect(state().skipped).toEqual({ version: unified, reason: "failedCheck" });
    expect(await h.run("grok")).toBe(stable);
    bad = false;
    expect(await change(store)).toMatchObject({ version: unified });
    expect(state().skipped).toBeUndefined();
  });

  it("uses the image immediately if the active folder lacks its program and prunes that folder at start", async () => {
    h = await harness({ images: { grok: unified + " [unified]" } });
    const { layout } = h.installs;
    fs.mkdirSync(layout.versionDir("grok", stable), { recursive: true });
    const active = { source: "store", version: stable };
    fs.writeFileSync(layout.stateFile, JSON.stringify({ runtimes: { grok: { active } } }));
    h.installs.open();
    expect(await h.run("grok")).toBe(unified);
    await h.installs.reconcile();
    expect(state()).toEqual({ active: { source: "image", version: unified } });
    expect(fs.readdirSync(layout.commandDir("grok"))).toEqual([]);
  });
});
