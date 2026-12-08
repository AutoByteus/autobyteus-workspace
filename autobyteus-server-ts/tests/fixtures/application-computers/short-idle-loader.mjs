// The loader `short-idle-hook.mjs` registers: the idle limit of the built computer settings, shortened for a test.
const minutes = Number(process.env.COMPUTER_PROBE_IDLE_MINUTES ?? "2");

export async function load(url, context, nextLoad) {
  const result = await nextLoad(url, context);
  if (!url.endsWith("/dist/computers/computer-settings.js")) return result;
  const source = String(result.source);
  const changed = source.replace(/idleMinutes:\s*30\b/, `idleMinutes: ${minutes}`);
  if (changed === source) throw new Error("short-idle-loader: idleMinutes: 30 not found in computer-settings.js");
  return { ...result, source: changed };
}
