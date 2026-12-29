/**
 * An agent tool that a package declares as data: a name, a description and the form of its
 * arguments. Applications and extensions share this form; which of its parts each contract allows
 * is that contract's decision.
 */
import { createHash } from "node:crypto";
import {
  parseApplicationAgentToolDeclarations,
  type ApplicationAgentToolDeclaration,
  type ApplicationAgentToolInputSchema,
} from "@autobyteus/application-sdk-contracts";

export type DeclaredAgentTool = ApplicationAgentToolDeclaration;
export type DeclaredAgentToolInputSchema = ApplicationAgentToolInputSchema;

export type DeclaredAgentToolSnapshot = Readonly<{
  declaration: DeclaredAgentTool;
  fingerprint: string;
}>;

/** Reads a list of declarations; an absent list is empty, anything unfit is refused. */
export const readDeclaredAgentTools = (value: unknown, fieldName = "agentTools"): readonly DeclaredAgentTool[] =>
  parseApplicationAgentToolDeclarations(value, fieldName);

const canonicalize = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => [key, canonicalize(child)]),
  );
};

const canonicalJson = (value: unknown): string => JSON.stringify(canonicalize(value));

export const createDeclaredAgentToolSnapshot = (
  declaration: DeclaredAgentTool,
): DeclaredAgentToolSnapshot => {
  const cloned = structuredClone(declaration) as DeclaredAgentTool;
  const fingerprint = createHash("sha256")
    .update(canonicalJson(cloned))
    .digest("hex");
  return Object.freeze({
    declaration: deepFreeze(cloned),
    fingerprint,
  });
};

export const cloneDeclaredAgentToolSnapshot = (
  snapshot: DeclaredAgentToolSnapshot,
): DeclaredAgentToolSnapshot => Object.freeze({
  declaration: deepFreeze(structuredClone(snapshot.declaration)),
  fingerprint: snapshot.fingerprint,
});

export const canonicalizeDeclaredAgentToolSchema = (value: unknown): unknown =>
  canonicalize(value);

const deepFreeze = <T>(value: T): T => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value as Record<string, unknown>)) {
      deepFreeze(child);
    }
  }
  return value;
};
