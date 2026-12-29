// The loader `probe-computers-hook.mjs` registers: the built `ComputerManager` also answers for the stand-in computers of
// `probe-computers.mjs`.
const helper = new URL("./probe-computers.mjs", import.meta.url).href;

export async function load(url, context, nextLoad) {
  const result = await nextLoad(url, context);
  if (!url.endsWith("/dist/computers/computer-manager.js")) return result;
  const source = String(result.source);
  if (!source.includes("export class ComputerManager")) throw new Error("probe-computers-loader: ComputerManager was not found");
  return { ...result, source: `${source}\nimport { addProbeComputers } from ${JSON.stringify(helper)};\naddProbeComputers(ComputerManager);\n` };
}
