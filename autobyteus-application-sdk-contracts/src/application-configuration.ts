/**
 * Application configuration: the typed settings an application declares in `application.json`
 * (`configurationFields`), their value validation, the Studio view/save contract, and the backend
 * context API (`context.configuration`). Secret fields never carry a value in any of these types
 * except the one write-only `SET_SECRET` change and the host-to-worker resolve result.
 */

import type {
  ApplicationDeclaredConfigurationValues,
  ApplicationDeclaredSecretKey,
  ApplicationDeclaresConfiguration,
} from "./application-declared-types.js";

export const APPLICATION_CONFIGURATION_REDACTION_MARKER = "<redacted-secret>" as const;

export const APPLICATION_CONFIGURATION_FIELD_KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_]{0,63}$/;

export const APPLICATION_CONFIGURATION_FIELD_KINDS = [
  "text",
  "number",
  "boolean",
  "choice",
  "multiChoice",
  "secret",
] as const;

export type ApplicationConfigurationFieldKind = (typeof APPLICATION_CONFIGURATION_FIELD_KINDS)[number];

export type ApplicationConfigurationOption = Readonly<{ value: string; label: string }>;

type ApplicationConfigurationFieldBase = Readonly<{
  key: string;
  label: string;
  description?: string;
  required?: boolean;
}>;

export type ApplicationConfigurationTextField = ApplicationConfigurationFieldBase & Readonly<{
  kind: "text";
  default?: string;
  maxLength?: number;
  /** A full-match regular expression. */
  pattern?: string;
}>;

export type ApplicationConfigurationNumberField = ApplicationConfigurationFieldBase & Readonly<{
  kind: "number";
  default?: number;
  min?: number;
  max?: number;
  integer?: boolean;
}>;

export type ApplicationConfigurationBooleanField = ApplicationConfigurationFieldBase & Readonly<{
  kind: "boolean";
  default?: boolean;
}>;

export type ApplicationConfigurationChoiceField = ApplicationConfigurationFieldBase & Readonly<{
  kind: "choice";
  default?: string;
  options: readonly ApplicationConfigurationOption[];
}>;

export type ApplicationConfigurationMultiChoiceField = ApplicationConfigurationFieldBase & Readonly<{
  kind: "multiChoice";
  default?: readonly string[];
  options: readonly ApplicationConfigurationOption[];
}>;

/** A secret has no default: a default would ship a value in the package. */
export type ApplicationConfigurationSecretField = ApplicationConfigurationFieldBase & Readonly<{
  kind: "secret";
}>;

export type ApplicationConfigurationValueFieldDeclaration =
  | ApplicationConfigurationTextField
  | ApplicationConfigurationNumberField
  | ApplicationConfigurationBooleanField
  | ApplicationConfigurationChoiceField
  | ApplicationConfigurationMultiChoiceField;

export type ApplicationConfigurationFieldDeclaration =
  | ApplicationConfigurationValueFieldDeclaration
  | ApplicationConfigurationSecretField;

export type ApplicationConfigurationValue = string | number | boolean | readonly string[];

export type ApplicationConfigurationSecretState = "SET" | "NOT_SET" | "UNAVAILABLE";

export type ApplicationConfigurationValueIssue = Readonly<{
  code: "INVALID_VALUE";
  message: string;
}>;

export type ApplicationConfigurationFieldState =
  | Readonly<{
      kind: "VALUE";
      source: "SAVED" | "DEFAULT" | "NONE";
      value: ApplicationConfigurationValue | null;
      issue: ApplicationConfigurationValueIssue | null;
    }>
  | Readonly<{ kind: "SECRET"; secretState: ApplicationConfigurationSecretState }>;

export type ApplicationConfigurationReadinessIssueCode =
  | "REQUIRED_MISSING"
  | "INVALID_VALUE"
  | "SECRET_NOT_SET"
  | "SECRET_UNAVAILABLE";

export type ApplicationConfigurationReadinessIssue = Readonly<{
  fieldKey: string;
  code: ApplicationConfigurationReadinessIssueCode;
  message: string;
}>;

export type ApplicationConfigurationReadiness = Readonly<{
  status: "READY" | "INCOMPLETE";
  issues: readonly ApplicationConfigurationReadinessIssue[];
}>;

export type ApplicationConfigurationFieldView = Readonly<{
  field: ApplicationConfigurationFieldDeclaration;
  state: ApplicationConfigurationFieldState;
}>;

export type ApplicationConfigurationView = Readonly<{
  fields: readonly ApplicationConfigurationFieldView[];
  readiness: ApplicationConfigurationReadiness;
}>;

export type ApplicationConfigurationChange =
  | Readonly<{ key: string; action: "SET_VALUE"; value: ApplicationConfigurationValue }>
  | Readonly<{ key: string; action: "SET_SECRET"; secret: string }>
  | Readonly<{ key: string; action: "CLEAR" }>;

export type ApplicationConfigurationSaveRequest = Readonly<{
  changes: readonly ApplicationConfigurationChange[];
}>;

/**
 * What the backend sees: non-secret effective values (null = no valid value) and each secret's state. `M` is the
 * application's declared manifest (autobyteus-810): with it, values and secret keys are typed by field; the default
 * (`undefined`) keeps them untyped.
 */
export type ApplicationConfigurationSnapshot<M = undefined> = Readonly<{
  values: ApplicationDeclaresConfiguration<M> extends true
    ? ApplicationDeclaredConfigurationValues<M>
    : Readonly<Record<string, ApplicationConfigurationValue | null>>;
  secrets: Readonly<Record<ApplicationDeclaredSecretKey<M>, ApplicationConfigurationSecretState>>;
}>;

/** A resolved secret: renders as the redaction marker everywhere except an explicit `reveal()`. */
export interface ApplicationSecret {
  reveal(): string;
  toString(): string;
  toJSON(): string;
}

export type ApplicationConfiguration<M = undefined> = {
  read: () => Promise<ApplicationConfigurationSnapshot<M>>;
  resolveSecret: (key: ApplicationDeclaredSecretKey<M>) => Promise<ApplicationSecret>;
};

export const APPLICATION_CONFIGURATION_ERROR_CODES = [
  "NOT_DECLARED",
  "NOT_SET",
  "VAULT_UNAVAILABLE",
] as const;

export type ApplicationConfigurationErrorCode = (typeof APPLICATION_CONFIGURATION_ERROR_CODES)[number];

export const isApplicationConfigurationErrorCode = (
  value: unknown,
): value is ApplicationConfigurationErrorCode =>
  typeof value === "string"
  && (APPLICATION_CONFIGURATION_ERROR_CODES as readonly string[]).includes(value);

/**
 * A value-free failure of `context.configuration`; the message never contains a value.
 *
 * `instanceof` recognises an error by its name and code, not by class identity: an application's self-contained backend
 * bundle carries its own copy of this class, and the worker's host bridge throws the host's copy.
 */
export class ApplicationConfigurationError extends Error {
  readonly code: ApplicationConfigurationErrorCode;

  static [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error
      && value.name === "ApplicationConfigurationError"
      && isApplicationConfigurationErrorCode((value as { code?: unknown }).code);
  }

  constructor(code: ApplicationConfigurationErrorCode, message: string) {
    super(message);
    this.name = "ApplicationConfigurationError";
    this.code = code;
  }
}

export class ApplicationConfigurationDeclarationParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApplicationConfigurationDeclarationParseError";
  }
}

type JsonRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is JsonRecord =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const parseError = (message: string): ApplicationConfigurationDeclarationParseError =>
  new ApplicationConfigurationDeclarationParseError(message);

const compilePattern = (pattern: string): RegExp => new RegExp(`^(?:${pattern})$`);

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const issue = (message: string): ApplicationConfigurationValueIssue => ({ code: "INVALID_VALUE", message });

/**
 * The one definition of a valid non-secret value. Used for declaration defaults, saves, reads and the web form.
 * Returns null when the value is valid for the field.
 */
export const validateApplicationConfigurationValue = (
  field: ApplicationConfigurationValueFieldDeclaration,
  value: unknown,
): ApplicationConfigurationValueIssue | null => {
  switch (field.kind) {
    case "text": {
      if (typeof value !== "string") return issue(`${field.label} must be text.`);
      if (field.maxLength !== undefined && value.length > field.maxLength) {
        return issue(`${field.label} must be at most ${field.maxLength} characters.`);
      }
      if (field.pattern !== undefined && !compilePattern(field.pattern).test(value)) {
        return issue(`${field.label} does not match the required format.`);
      }
      return null;
    }
    case "number": {
      if (!isFiniteNumber(value)) return issue(`${field.label} must be a number.`);
      if (field.integer && !Number.isInteger(value)) return issue(`${field.label} must be a whole number.`);
      if (field.min !== undefined && value < field.min) return issue(`${field.label} must be at least ${field.min}.`);
      if (field.max !== undefined && value > field.max) return issue(`${field.label} must be at most ${field.max}.`);
      return null;
    }
    case "boolean":
      return typeof value === "boolean" ? null : issue(`${field.label} must be on or off.`);
    case "choice":
      return typeof value === "string" && field.options.some((option) => option.value === value)
        ? null
        : issue(`${field.label} must be one of the listed options.`);
    case "multiChoice":
      return Array.isArray(value)
        && new Set(value).size === value.length
        && value.every((item) => field.options.some((option) => option.value === item))
        ? null
        : issue(`${field.label} must be a set of the listed options.`);
  }
};

const COMMON_KEYS = ["key", "label", "description", "kind", "required"] as const;
const KIND_KEYS: Record<ApplicationConfigurationFieldKind, readonly string[]> = {
  text: ["default", "maxLength", "pattern"],
  number: ["default", "min", "max", "integer"],
  boolean: ["default"],
  choice: ["default", "options"],
  multiChoice: ["default", "options"],
  secret: [],
};

const parseOptions = (
  value: unknown,
  at: string,
): readonly ApplicationConfigurationOption[] => {
  if (!Array.isArray(value) || value.length === 0) throw parseError(`${at}.options must not be empty.`);
  const seen = new Set<string>();
  return Object.freeze(value.map((entry, index) => {
    const optionAt = `${at}.options[${index}]`;
    if (!isRecord(entry)) throw parseError(`${optionAt} must be an object.`);
    const unknown = Object.keys(entry).find((key) => key !== "value" && key !== "label");
    if (unknown) throw parseError(`${optionAt} contains unsupported key '${unknown}'.`);
    if (typeof entry.value !== "string" || !entry.value) throw parseError(`${optionAt}.value must be a non-empty string.`);
    if (typeof entry.label !== "string" || !entry.label.trim()) throw parseError(`${optionAt}.label must be a non-empty string.`);
    if (seen.has(entry.value)) throw parseError(`${at}.options contains duplicate value '${entry.value}'.`);
    seen.add(entry.value);
    return Object.freeze({ value: entry.value, label: entry.label });
  }));
};

const optionalFiniteNumber = (value: unknown, at: string): number | undefined => {
  if (value === undefined) return undefined;
  if (!isFiniteNumber(value)) throw parseError(`${at} must be a finite number.`);
  return value;
};

const parseField = (entry: unknown, index: number, fieldName: string): ApplicationConfigurationFieldDeclaration => {
  const at = `${fieldName}[${index}]`;
  if (!isRecord(entry)) throw parseError(`${at} must be an object.`);
  if (typeof entry.key !== "string" || !APPLICATION_CONFIGURATION_FIELD_KEY_PATTERN.test(entry.key)) {
    throw parseError(`${at}.key must match ${APPLICATION_CONFIGURATION_FIELD_KEY_PATTERN.source}.`);
  }
  const key = entry.key;
  const named = `${at} ('${key}')`;
  const kind = entry.kind;
  if (typeof kind !== "string" || !(APPLICATION_CONFIGURATION_FIELD_KINDS as readonly string[]).includes(kind)) {
    throw parseError(`${named}.kind is unsupported.`);
  }
  const fieldKind = kind as ApplicationConfigurationFieldKind;
  const allowed = new Set<string>([...COMMON_KEYS, ...KIND_KEYS[fieldKind]]);
  const unknownKey = Object.keys(entry).find((candidate) => !allowed.has(candidate));
  if (unknownKey === "default" && fieldKind === "secret") {
    throw parseError(`${named}: a secret field cannot have a default.`);
  }
  if (unknownKey) throw parseError(`${named} contains unsupported key '${unknownKey}'.`);
  if (typeof entry.label !== "string" || !entry.label.trim()) throw parseError(`${named}.label must be a non-empty string.`);
  if (entry.description !== undefined && (typeof entry.description !== "string" || !entry.description.trim())) {
    throw parseError(`${named}.description must be a non-empty string.`);
  }
  if (entry.required !== undefined && typeof entry.required !== "boolean") {
    throw parseError(`${named}.required must be a boolean.`);
  }
  const base = {
    key,
    label: entry.label,
    ...(entry.description !== undefined ? { description: entry.description as string } : {}),
    ...(entry.required !== undefined ? { required: entry.required as boolean } : {}),
  };

  let field: ApplicationConfigurationFieldDeclaration;
  switch (fieldKind) {
    case "text": {
      const maxLength = optionalFiniteNumber(entry.maxLength, `${named}.maxLength`);
      if (maxLength !== undefined && (!Number.isInteger(maxLength) || maxLength < 1)) {
        throw parseError(`${named}.maxLength must be a positive integer.`);
      }
      if (entry.pattern !== undefined) {
        if (typeof entry.pattern !== "string") throw parseError(`${named}.pattern must be a string.`);
        try {
          compilePattern(entry.pattern);
        } catch {
          throw parseError(`${named}.pattern is not a valid regular expression.`);
        }
      }
      field = {
        ...base,
        kind: "text",
        ...(entry.default !== undefined ? { default: entry.default as string } : {}),
        ...(maxLength !== undefined ? { maxLength } : {}),
        ...(entry.pattern !== undefined ? { pattern: entry.pattern as string } : {}),
      };
      break;
    }
    case "number": {
      const min = optionalFiniteNumber(entry.min, `${named}.min`);
      const max = optionalFiniteNumber(entry.max, `${named}.max`);
      if (min !== undefined && max !== undefined && min > max) throw parseError(`${named}.min must not exceed max.`);
      if (entry.integer !== undefined && typeof entry.integer !== "boolean") {
        throw parseError(`${named}.integer must be a boolean.`);
      }
      field = {
        ...base,
        kind: "number",
        ...(entry.default !== undefined ? { default: entry.default as number } : {}),
        ...(min !== undefined ? { min } : {}),
        ...(max !== undefined ? { max } : {}),
        ...(entry.integer !== undefined ? { integer: entry.integer as boolean } : {}),
      };
      break;
    }
    case "boolean":
      field = { ...base, kind: "boolean", ...(entry.default !== undefined ? { default: entry.default as boolean } : {}) };
      break;
    case "choice":
      field = {
        ...base,
        kind: "choice",
        ...(entry.default !== undefined ? { default: entry.default as string } : {}),
        options: parseOptions(entry.options, named),
      };
      break;
    case "multiChoice":
      field = {
        ...base,
        kind: "multiChoice",
        ...(entry.default !== undefined ? { default: entry.default as string[] } : {}),
        options: parseOptions(entry.options, named),
      };
      break;
    case "secret":
      field = { ...base, kind: "secret" };
      break;
  }
  if (field.kind !== "secret" && field.default !== undefined && validateApplicationConfigurationValue(field, field.default)) {
    throw parseError(`${named}: default does not satisfy the field's validation.`);
  }
  return Object.freeze(field);
};

/** Parses `configurationFields`. Absent or null means no fields. Throws `ApplicationConfigurationDeclarationParseError`. */
export const parseApplicationConfigurationFields = (
  value: unknown,
  fieldName = "configurationFields",
): readonly ApplicationConfigurationFieldDeclaration[] => {
  if (value === undefined || value === null) return Object.freeze([]);
  if (!Array.isArray(value)) throw parseError(`${fieldName} must be an array.`);
  const keys = new Set<string>();
  const fields = value.map((entry, index) => {
    const field = parseField(entry, index, fieldName);
    if (keys.has(field.key)) throw parseError(`${fieldName} contains duplicate key '${field.key}'.`);
    keys.add(field.key);
    return field;
  });
  return Object.freeze(fields);
};
