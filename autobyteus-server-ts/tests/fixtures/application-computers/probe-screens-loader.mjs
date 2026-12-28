// The loader `probe-screens-hook.mjs` registers: the built Studio computer service reads its computers and run lookup
// through `probe-screens.mjs`.
const helper = new URL("./probe-screens.mjs", import.meta.url).href;

export async function load(url, context, nextLoad) {
  const result = await nextLoad(url, context);
  if (!url.endsWith("/dist/application-computers/studio-application-computer-service.js")) return result;
  const source = String(result.source);
  const changed = source.replace("this.deps = deps;", "this.deps = withProbeScreens(deps);");
  if (changed === source) throw new Error("probe-screens-loader: the service's constructor was not found");
  return { ...result, source: `import { withProbeScreens } from ${JSON.stringify(helper)};\n${changed}` };
}
