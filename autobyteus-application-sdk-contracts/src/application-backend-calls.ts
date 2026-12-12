/**
 * The types of a page's calls to its backend's queries and commands (autobyteus-810). They read a backend
 * definition's own handler types (`typeof backend`, imported with `import type`), so the frontend SDK never depends
 * on the backend SDK. Types only: nothing here checks a value at run time.
 */

/**
 * What a value becomes after `JSON.stringify` and `JSON.parse`, as a handler's result reaches the page: a `Date`
 * (anything with `toJSON`) becomes what `toJSON` returns, `undefined`, functions and symbols are dropped from objects
 * and become `null` in arrays. `unknown` stays `unknown`.
 */
export type JsonSerialized<T> =
  unknown extends T ? unknown
  : T extends { toJSON(): infer J } ? JsonSerialized<J>
  : T extends string | number | boolean | null ? T
  : T extends undefined | ((...args: never[]) => unknown) | symbol ? never
  : T extends readonly (infer U)[] ? Array<[JsonSerialized<U>] extends [never] ? null : JsonSerialized<U>>
  : T extends object ? { [K in keyof T as [JsonSerialized<T[K]>] extends [never] ? never : K]: JsonSerialized<T[K]> }
  : never;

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
 * The arguments after a call's name: none or any value for a handler that does not declare its input, an optional
 * input when the handler accepts `undefined`, else the declared input.
 */
export type ApplicationBackendCallArgs<H> =
  unknown extends ApplicationBackendCallInputOf<H> ? [input?: unknown]
  : undefined extends ApplicationBackendCallInputOf<H> ? [input?: ApplicationBackendCallInputOf<H>]
  : [input: ApplicationBackendCallInputOf<H>];

/** A call's result as the page receives it: the handler's awaited result, through JSON. */
export type ApplicationBackendCallResult<H> =
  H extends (...args: never[]) => infer R ? JsonSerialized<Awaited<R>> : unknown;
