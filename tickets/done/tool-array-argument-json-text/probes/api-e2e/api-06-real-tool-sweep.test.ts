// API-06 (autobyteus-88, API/E2E temporary probe): every tool the server registers for the native runtime, with the
// argument shapes a model writes. For each tool and each parameter:
//   (a) an array/object parameter given the JSON text of a valid value is accepted, and the tool would receive the
//       real array/object (UC-001, REQ-001);
//   (b) every wrong value is either accepted as before or refused with the plain message in its exact frame, and
//       never fails any other way (a throw inside the wording would turn a refusal into another error) (UC-002);
//   (c) a string parameter keeps JSON-looking text as text (UC-003).
// Run: env -i PATH=... HOME=<temp> TMPDIR=/tmp pnpm -C autobyteus-server-ts exec vitest run tests/unit/api88-probe --no-watch
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { defaultToolRegistry } from "autobyteus-ts/tools/registry/tool-registry.js";
import { ToolArgumentsError } from "autobyteus-ts/tools/tool-arguments-error.js";
import { ParameterDefinition, ParameterSchema, ParameterType } from "autobyteus-ts/utils/parameter-schema.js";
import { AgentToolRegistryReadiness } from "../../../src/startup/agent-tool-loader.js";

type Json = Record<string, any>;
const RECEIPT = process.env.TEST_API88_SWEEP_RECEIPT || "";

const isRecord = (v: unknown): v is Json => v !== null && typeof v === "object" && !Array.isArray(v);

const validOfJsonSchema = (schema: Json): unknown => {
  if (Array.isArray(schema.enum) && schema.enum.length) return schema.enum[0];
  switch (schema.type) {
    case "integer": return 1;
    case "number": return 1.5;
    case "boolean": return true;
    case "array": return [isRecord(schema.items) ? validOfJsonSchema(schema.items) : "text"];
    case "object": {
      const out: Json = {};
      const required: string[] = Array.isArray(schema.required) ? schema.required : [];
      for (const [name, prop] of Object.entries<Json>(isRecord(schema.properties) ? schema.properties : {})) {
        if (required.includes(name)) out[name] = validOfJsonSchema(prop);
      }
      return out;
    }
    default: return "text";
  }
};

const validOf = (p: ParameterDefinition): unknown | undefined => {
  switch (p.type) {
    case ParameterType.STRING: return p.pattern ? undefined : "text";
    case ParameterType.INTEGER: return 1;
    case ParameterType.FLOAT: return 1.5;
    case ParameterType.BOOLEAN: return true;
    case ParameterType.ENUM: return p.enumValues?.[0];
    case ParameterType.ARRAY: {
      const items = p.arrayItemSchema;
      if (items === undefined || items === null) return [];
      if (items instanceof ParameterSchema) return [validOfSchema(items)];
      if (typeof items === "string") return [items === ParameterType.STRING ? "text" : items === ParameterType.INTEGER ? 1 : "text"];
      return [validOfJsonSchema(items as Json)];
    }
    case ParameterType.OBJECT: return p.objectSchema ? validOfSchema(p.objectSchema) : {};
    default: return undefined;
  }
};
const validOfSchema = (schema: ParameterSchema): Json => {
  const out: Json = {};
  for (const p of schema.parameters) if (p.required) out[p.name] = validOf(p);
  return out;
};

const WRONG: Array<[string, unknown]> = [
  ["number 7", 7], ["true", true], ["text abc", "abc"], ["text {}", "{}"], ["text [1]", "[1]"],
  ["text of a string", "\"a.md\""], ["unparsable list text", "[\"/a.md\""], ["object", { a: 1 }], ["list", [1]],
];

const context = { agentId: "probe-agent" } as never;
/** A tool's own pre-check refuses with its own JSON error text (`{"error":{"code":…}}`), not with `ToolArgumentsError`. */
const isOwnToolRefusal = (error: unknown): boolean => error instanceof Error && !(error instanceof ToolArgumentsError) && /^\{"error":\{/.test(error.message);
const attempt = async (tool: { prepareExecution: (c: never, a: Json) => Promise<{ args: Json }> }, args: Json) => {
  try { return { ok: true as const, args: (await tool.prepareExecution(context, args)).args }; }
  catch (error) { return { ok: false as const, error }; }
};

describe("API-06 real tool sweep", () => {
  it("accepts JSON text for every real list/object parameter and words every refusal the same way", async () => {
    await new AgentToolRegistryReadiness({ publishedArtifactPublicationService: { publish: async () => undefined } }).registerRequiredGroups();
    const names = defaultToolRegistry.listToolNames().sort();
    const rows: Json[] = [];
    const problems: string[] = [];
    let longest = { tool: "", length: 0 };
    let plainRefusals = 0, ownRefusals = 0, acceptedChecks = 0, textKeptChecks = 0;
    const jsonText: Json[] = [];

    for (const name of names) {
      const definition = defaultToolRegistry.getToolDefinition(name)!;
      const schema = definition.argumentSchema;
      let tool: any;
      try { tool = defaultToolRegistry.createTool(name); } catch (error) { rows.push({ tool: name, note: `not creatable here: ${String(error).slice(0, 80)}` }); continue; }
      if (!schema) { rows.push({ tool: name, note: "no argument schema" }); continue; }
      const ownPrepare = Object.getPrototypeOf(tool).prepareExecution !== undefined
        && (() => { let proto = Object.getPrototypeOf(tool); while (proto && proto.constructor?.name !== "BaseTool") { if (Object.prototype.hasOwnProperty.call(proto, "prepareExecution")) return true; proto = Object.getPrototypeOf(proto); } return false; })();
      const baseline: Json = {};
      let skip = "";
      for (const p of schema.parameters) {
        if (!p.required) continue;
        const v = validOf(p);
        if (v === undefined) { skip = `required parameter ${p.name} (${p.type}) has no generated value`; break; }
        baseline[p.name] = v;
      }
      const row: Json = { tool: name, ownPrepare, parameters: schema.parameters.map((p) => `${p.name}:${p.type}${p.required ? "*" : ""}`).join(", ") };
      if (skip) { row.note = skip; rows.push(row); continue; }
      const base = await attempt(tool, baseline);
      if (!base.ok) { row.note = `baseline refused (${base.error instanceof ToolArgumentsError ? "plain" : "own"}): ${String((base.error as Error).message).slice(0, 120)}`; rows.push(row); continue; }

      for (const p of schema.parameters) {
        const valid = validOf(p);
        // (a) JSON text of a valid list/object: accepted, and the tool would receive the real value.
        if ((p.type === ParameterType.ARRAY || p.type === ParameterType.OBJECT) && valid !== undefined) {
          const text = JSON.stringify(valid);
          const result = await attempt(tool, { ...baseline, [p.name]: text });
          if (result.ok) {
            const got = result.args[p.name];
            const wantArray = p.type === ParameterType.ARRAY;
            if (wantArray ? !Array.isArray(got) : !isRecord(got)) problems.push(`${name}.${p.name}: accepted but the tool would receive ${typeof got}`);
            acceptedChecks++;
            jsonText.push({ tool: name, parameter: p.name, type: p.type, outcome: "accepted", ownPrepare });
          } else if (result.error instanceof ToolArgumentsError) {
            problems.push(`${name}.${p.name}: JSON text refused by BaseTool: ${result.error.message}`);
            jsonText.push({ tool: name, parameter: p.name, type: p.type, outcome: "refused by BaseTool", ownPrepare });
          } else {
            jsonText.push({ tool: name, parameter: p.name, type: p.type, outcome: "refused by the tool's own check", ownPrepare, text: String((result.error as Error).message).slice(0, 160), sent: text.slice(0, 100) });
          }
        }
        // (c) a string parameter keeps JSON-looking text.
        if (p.type === ParameterType.STRING && !p.pattern) {
          const result = await attempt(tool, { ...baseline, [p.name]: "[1,2]" });
          if (result.ok) { if (result.args[p.name] !== "[1,2]") problems.push(`${name}.${p.name}: string parameter changed JSON-looking text`); textKeptChecks++; }
          else if (result.error instanceof ToolArgumentsError) problems.push(`${name}.${p.name}: string parameter refused JSON-looking text`);
        }
        // (b) wrong values and a missing required parameter.
        const cases: Array<[string, Json]> = WRONG.map(([label, wrong]) => [label, { ...baseline, [p.name]: wrong }]);
        if (p.required) { const { [p.name]: _omitted, ...rest } = baseline; cases.push(["missing", rest]); }
        for (const [label, args] of cases) {
          const result = await attempt(tool, args);
          if (result.ok) continue;
          if (isOwnToolRefusal(result.error)) { ownRefusals++; continue; }
          if (!(result.error instanceof ToolArgumentsError)) { problems.push(`${name}.${p.name} <- ${label}: failed another way: ${String(result.error).slice(0, 160)}`); continue; }
          const text = result.error.message;
          plainRefusals++;
          if (!text.startsWith(`${name} was not run: its arguments do not fit.\n- `)) problems.push(`${name}.${p.name} <- ${label}: bad opening: ${text.slice(0, 80)}`);
          if (!text.endsWith(`\nCall ${name} again with corrected arguments.`)) problems.push(`${name}.${p.name} <- ${label}: bad closing`);
          if (!text.includes(`- ${p.name} must be `) && !text.includes(`- ${p.name} is required: `)) problems.push(`${name}.${p.name} <- ${label}: parameter line missing`);
          for (const bad of ["undefined", "[object", "NaN", "Error preparing", "Expected type compatible"]) {
            if (text.includes(bad)) problems.push(`${name}.${p.name} <- ${label}: contains ${bad}`);
          }
          if (text.length > longest.length) longest = { tool: `${name}.${p.name} <- ${label}`, length: text.length };
        }
      }
      // A sample refusal for the first list/object parameter, as the model reads it.
      const firstComposite = schema.parameters.find((p) => p.type === ParameterType.ARRAY || p.type === ParameterType.OBJECT);
      if (firstComposite) {
        const sample = await attempt(tool, { ...baseline, [firstComposite.name]: "abc" });
        if (!sample.ok) row.sample = sample.error instanceof ToolArgumentsError ? sample.error.message.split("\n")[1] : `OWN: ${String((sample.error as Error).message).slice(0, 140)}`;
      }
      rows.push(row);
    }

    const receipt = { tools: names.length, swept: rows.filter((r) => !r.note).length, acceptedChecks, plainRefusals, ownRefusals, textKeptChecks, longest, problems, jsonText, rows };
    if (RECEIPT) fs.writeFileSync(RECEIPT, `${JSON.stringify(receipt, null, 2)}\n`);
    console.log(`API88_SWEEP tools=${names.length} swept=${receipt.swept} accepted=${acceptedChecks} plainRefusals=${plainRefusals} ownRefusals=${ownRefusals} textKept=${textKeptChecks} longest=${longest.length} (${longest.tool}) problems=${problems.length}`);
    for (const row of rows) console.log(`API88_ROW ${row.tool} | ownPrepare=${row.ownPrepare} | ${row.parameters ?? ""} | ${row.note ?? ""} | ${row.sample ?? ""}`);
    for (const j of jsonText) console.log(`API88_JSONTEXT ${j.tool}.${j.parameter} (${j.type}) ownPrepare=${j.ownPrepare}: ${j.outcome}${j.text ? ` | ${j.text}` : ""}`);
    for (const problem of problems) console.log(`API88_PROBLEM ${problem}`);
    expect(problems).toEqual([]);
  }, 120_000);
});
