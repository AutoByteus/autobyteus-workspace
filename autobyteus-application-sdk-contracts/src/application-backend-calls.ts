/**
 * The types of a page's calls to its backend's queries and commands (autobyteus-810). They read a backend
 * definition's own handler types (`typeof backend`, imported with `import type`), so the frontend SDK never depends
 * on the backend SDK. Types only: nothing here checks a value at run time.
 */

/**
 * What a value becomes after `JSON.stringify` and `JSON.parse`, as a handler's result reaches the page: a `Date`
 * (anything with `toJSON`) becomes what `toJSON` returns; `undefined`, functions and symbols are dropped from objects
 * (a property that may be `undefined` becomes optional) and become `null` in arrays. `unknown` stays `unknown`.
 */
export type JsonSerialized<T> =
  unknown extends T ? unknown
  : T extends { toJSON(): infer J } ? JsonSerialized<J>
  : T extends string | number | boolean | null ? T
  : T extends JsonDropped ? never
  : T extends readonly (infer U)[] ? JsonArrayElement<U>[]
  : T extends object ? JsonObject<T>
  : never;

type JsonDropped = undefined | ((...args: never[]) => unknown) | symbol;
type JsonArrayElement<U> = U extends JsonDropped ? null : JsonSerialized<U>;
type JsonKept<V> = [Exclude<V, JsonDropped>] extends [never] ? false : true;
type JsonObject<T> = JsonFlat<
  { -readonly [K in keyof T as JsonKept<T[K]> extends true ? undefined extends T[K] ? never : K : never]-?: JsonSerialized<T[K]> }
  & { -readonly [K in keyof T as JsonKept<T[K]> extends true ? undefined extends T[K] ? K : never : never]?:
    JsonSerialized<Exclude<T[K], JsonDropped>> }
>;
type JsonFlat<T> = { [K in keyof T]: T[K] };

/**
 * What a page's typed client needs of a backend definition: its queries and commands. Structural, so any definition
 * (typed or not) is accepted.
 */
export type ApplicationBackendCalls = {
  readonly queries?: Readonly<Record<string, (...args: never[]) => unknown>>;
  readonly commands?: Readonly<Record<string, (...args: never[]) => unknown>>;
};

type HandlersOf<H> = [H] extends [undefined] ? Record<never, never> : NonNullable<H>;

/** The queries (or commands) of a definition, by name. */
export type ApplicationBackendQueries<D extends ApplicationBackendCalls> = HandlersOf<D["queries"]>;
export type ApplicationBackendCommands<D extends ApplicationBackendCalls> = HandlersOf<D["commands"]>;

type ApplicationBackendCallInputOf<H> = H extends (input: infer I, ...rest: never[]) => unknown ? I : unknown;

/**
 * The arguments after a call's name: none or any value for a handler that does not declare its input (`unknown`, or
 * the `never` of `ApplicationBackendCalls`' own handler type), an optional input when the handler accepts
 * `undefined`, else the declared input.
 */
export type ApplicationBackendCallArgs<H> =
  [ApplicationBackendCallInputOf<H>] extends [never] ? [input?: unknown]
  : unknown extends ApplicationBackendCallInputOf<H> ? [input?: unknown]
  : undefined extends ApplicationBackendCallInputOf<H> ? [input?: ApplicationBackendCallInputOf<H>]
  : [input: ApplicationBackendCallInputOf<H>];

/** A call's result as the page receives it: the handler's awaited result, through JSON. */
export type ApplicationBackendCallResult<H> =
  H extends (...args: never[]) => infer R ? JsonSerialized<Awaited<R>> : unknown;
