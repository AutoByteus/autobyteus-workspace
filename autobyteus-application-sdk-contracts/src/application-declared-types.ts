/**
 * Types that follow an application's own declarations (autobyteus-810). The devkit copies `application.json`'s
 * `agentTools` and `configurationFields` into the project's generated declarations; the backend SDK passes that copy
 * here as `M`. With `M = undefined` (no declarations) every type below is the untyped one the host uses.
 *
 * These are types only. Nothing here validates a value at run time: a declared input type is a promise about what
 * callers send, not a check.
 */

/** What `M` may be: the declared parts of `application.json`, as the generated declarations copy them. */
export type ApplicationDeclaredManifest = {
  readonly agentTools?: readonly unknown[];
  readonly configurationFields?: readonly unknown[];
};

type Simplify<T> = { [K in keyof T]: T[K] } & {};

type DeclaredObjectOf<P, R> = Simplify<
  { readonly [K in keyof P as K extends R ? K : never]: ApplicationAgentToolInputOf<P[K]> }
  & { readonly [K in keyof P as K extends R ? never : K]?: ApplicationAgentToolInputOf<P[K]> }
>;

/**
 * The TypeScript type of one agent tool schema (`inputSchema` or one of its properties): a string `enum` is the union
 * of its values, `integer` is a `number`, an object's `required` properties are required. A schema feature this
 * mapping does not know is `unknown`, never an error.
 */
export type ApplicationAgentToolInputOf<S> =
  S extends { readonly type: "string"; readonly enum: readonly (infer E)[] } ? E
  : S extends { readonly type: "string" } ? string
  : S extends { readonly type: "integer" | "number" } ? number
  : S extends { readonly type: "boolean" } ? boolean
  : S extends { readonly type: "array"; readonly items: infer I } ? ApplicationAgentToolInputOf<I>[]
  : S extends { readonly type: "object"; readonly properties: infer P }
    ? DeclaredObjectOf<P, S extends { readonly required: readonly (infer R)[] } ? R : never>
  : unknown;

type DeclaredAgentTool<M> = M extends { readonly agentTools: readonly (infer T)[] } ? T : never;

/**
 * Each declared agent tool's input, by tool name. Untyped (`M = undefined`): any name, an input record. Declared: only
 * the declared names, so a handler for a tool `application.json` does not declare is refused.
 */
export type ApplicationDeclaredAgentToolInputs<M> = [M] extends [undefined]
  ? Readonly<Record<string, Readonly<Record<string, unknown>>>>
  : {
    readonly [T in DeclaredAgentTool<M> as T extends { readonly name: infer N extends string } ? N : never]:
      T extends { readonly inputSchema: infer S } ? ApplicationAgentToolInputOf<S> : never;
  };

type DeclaredConfigurationField<M> = M extends { readonly configurationFields: readonly (infer F)[] } ? F : never;

type DeclaredOptionValue<O> = O extends { readonly value: infer V } ? V : never;

type DeclaredFieldValue<F> =
  F extends { readonly kind: "text" } ? string
  : F extends { readonly kind: "number" } ? number
  : F extends { readonly kind: "boolean" } ? boolean
  : F extends { readonly kind: "choice"; readonly options: readonly (infer O)[] } ? DeclaredOptionValue<O>
  : F extends { readonly kind: "multiChoice"; readonly options: readonly (infer O)[] } ? readonly DeclaredOptionValue<O>[]
  : never;

/** True when `M` declares configuration fields; the configuration types stay untyped otherwise. */
export type ApplicationDeclaresConfiguration<M> = [DeclaredConfigurationField<M>] extends [never] ? false : true;

/**
 * The declared non-secret values, by key: a `choice` is the union of its option values, a `multiChoice` an array of
 * them. Every value may be `null`, also for a field with a `default`: the host gives `null` when no value is set and no
 * default applies, and when the saved value no longer satisfies the declaration (an update changed its options or
 * limits); it does not fall back to the default then. Only meaningful when {@link ApplicationDeclaresConfiguration} is true.
 */
export type ApplicationDeclaredConfigurationValues<M> = {
  readonly [F in DeclaredConfigurationField<M> as F extends { readonly kind: "secret" } ? never
    : F extends { readonly key: infer K extends string } ? K : never]: DeclaredFieldValue<F> | null;
};

/** The declared secret keys; any key (`string`) while the configuration is untyped. */
export type ApplicationDeclaredSecretKey<M> = ApplicationDeclaresConfiguration<M> extends true
  ? DeclaredConfigurationField<M> extends infer F
    ? F extends { readonly kind: "secret"; readonly key: infer K extends string } ? K : never
    : never
  : string;
