import assert from "node:assert/strict";
import test from "node:test";
import {
  ApplicationConfigurationDeclarationParseError,
  ApplicationConfigurationError,
  parseApplicationConfigurationFields,
  validateApplicationConfigurationValue,
} from "../dist/index.js";

const LEAD_RADAR = [
  { key: "disclosureName", label: "Your name", kind: "text", required: true, maxLength: 80 },
  { key: "draftTone", label: "Draft tone", kind: "choice", default: "friendly", options: [{ value: "friendly", label: "Friendly" }, { value: "direct", label: "Direct" }] },
  { key: "platforms", label: "Platforms", kind: "multiChoice", default: ["reddit"], options: [{ value: "reddit", label: "Reddit" }, { value: "x", label: "X" }] },
  { key: "maxLeads", label: "Maximum leads", kind: "number", integer: true, min: 1, max: 50, default: 10 },
  { key: "verbose", label: "Verbose", kind: "boolean", default: false },
  { key: "tavilyApiKey", label: "Tavily API key", description: "Optional.", kind: "secret" },
];

const refused = (raw, pattern) =>
  assert.throws(() => parseApplicationConfigurationFields(raw), (error) => {
    assert.ok(error instanceof ApplicationConfigurationDeclarationParseError);
    assert.match(error.message, pattern);
    return true;
  });

test("parses every kind and keeps declared order", () => {
  const fields = parseApplicationConfigurationFields(LEAD_RADAR);
  assert.deepEqual(fields.map((field) => field.kind), ["text", "choice", "multiChoice", "number", "boolean", "secret"]);
  assert.deepEqual(fields.map((field) => field.key), LEAD_RADAR.map((field) => field.key));
});

test("absent or null means no fields", () => {
  assert.deepEqual([...parseApplicationConfigurationFields(undefined)], []);
  assert.deepEqual([...parseApplicationConfigurationFields(null)], []);
});

test("refuses invalid declarations and names the field", () => {
  refused([{ key: "k", label: "K", kind: "secret", default: "sk-in-package" }], /'k'.*secret field cannot have a default/);
  refused([{ key: "a", label: "A", kind: "text" }, { key: "a", label: "A", kind: "text" }], /duplicate key 'a'/);
  refused([{ key: "c", label: "C", kind: "choice", options: [] }], /'c'.*options must not be empty/);
  refused([{ key: "c", label: "C", kind: "choice", options: [{ value: "a", label: "A" }, { value: "a", label: "B" }] }], /duplicate value 'a'/);
  refused([{ key: "n", label: "N", kind: "number", min: 1, default: 0 }], /default does not satisfy/);
  refused([{ key: "c", label: "C", kind: "choice", default: "z", options: [{ value: "a", label: "A" }] }], /default does not satisfy/);
  refused([{ key: "x", label: "X", kind: "file" }], /kind is unsupported/);
  refused([{ key: "1bad", label: "B", kind: "text" }], /key must match/);
  refused([{ key: "t", label: "T", kind: "text", pattern: "(" }], /pattern is not a valid/);
  refused([{ key: "t", label: "T", kind: "text", min: 1 }], /unsupported key 'min'/);
  refused({}, /must be an array/);
});

test("validates values per kind, pattern is a full match", () => {
  const [name, tone, platforms, max, verbose] = parseApplicationConfigurationFields(LEAD_RADAR);
  assert.equal(validateApplicationConfigurationValue(name, "Ryan"), null);
  assert.equal(validateApplicationConfigurationValue(name, "x".repeat(81))?.code, "INVALID_VALUE");
  assert.equal(validateApplicationConfigurationValue(name, 5)?.code, "INVALID_VALUE");
  const [code] = parseApplicationConfigurationFields([{ key: "code", label: "Code", kind: "text", pattern: "[A-Z]{3}" }]);
  assert.equal(validateApplicationConfigurationValue(code, "ABC"), null);
  assert.equal(validateApplicationConfigurationValue(code, "ABCD")?.code, "INVALID_VALUE");
  assert.equal(validateApplicationConfigurationValue(tone, "direct"), null);
  assert.equal(validateApplicationConfigurationValue(tone, "formal")?.code, "INVALID_VALUE");
  assert.equal(validateApplicationConfigurationValue(platforms, ["reddit", "x"]), null);
  assert.equal(validateApplicationConfigurationValue(platforms, ["reddit", "reddit"])?.code, "INVALID_VALUE");
  assert.equal(validateApplicationConfigurationValue(platforms, ["y"])?.code, "INVALID_VALUE");
  assert.equal(validateApplicationConfigurationValue(max, 50), null);
  assert.equal(validateApplicationConfigurationValue(max, 51)?.code, "INVALID_VALUE");
  assert.equal(validateApplicationConfigurationValue(max, 1.5)?.code, "INVALID_VALUE");
  assert.equal(validateApplicationConfigurationValue(max, Number.NaN)?.code, "INVALID_VALUE");
  assert.equal(validateApplicationConfigurationValue(verbose, true), null);
  assert.equal(validateApplicationConfigurationValue(verbose, "true")?.code, "INVALID_VALUE");
});

test("ApplicationConfigurationError is recognised by name and code, also across copies of the class", () => {
  const error = new ApplicationConfigurationError("NOT_SET", "The secret is not set.");
  assert.ok(error instanceof ApplicationConfigurationError);
  assert.equal(error.code, "NOT_SET");
  const copy = Object.assign(new Error("The secret is not set."), { name: "ApplicationConfigurationError", code: "NOT_SET" });
  assert.ok(copy instanceof ApplicationConfigurationError);
  assert.ok(!(new Error("other") instanceof ApplicationConfigurationError));
  assert.ok(!(Object.assign(new Error("x"), { name: "ApplicationConfigurationError", code: "UNKNOWN" }) instanceof ApplicationConfigurationError));
});
