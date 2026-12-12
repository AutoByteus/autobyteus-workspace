import type { JsonSerialized } from './backend-types.js';
type InputOf<H> = H extends (input: infer I, ...rest: never[]) => unknown ? I : unknown;
type ResultOf<H> = H extends (...a: never[]) => infer R ? JsonSerialized<Awaited<R>> : unknown;
type InputArgs<H> = unknown extends InputOf<H> ? [input?: unknown] : undefined extends InputOf<H> ? [input?: InputOf<H>] : [input: InputOf<H>];
type HandlersOf<M> = [M] extends [undefined] ? Record<never, never> : NonNullable<M>;
// Structural constraint: only the call maps matter to the page.
export type ApplicationBackendCalls = { queries?: Readonly<Record<string, unknown>>; commands?: Readonly<Record<string, unknown>> };
export type BackendClient<D extends ApplicationBackendCalls = ApplicationBackendCalls> = {
  query<K extends keyof HandlersOf<D['queries']> & string>(name: K, ...input: InputArgs<HandlersOf<D['queries']>[K]>): Promise<ResultOf<HandlersOf<D['queries']>[K]>>;
  command<K extends keyof HandlersOf<D['commands']> & string>(name: K, ...input: InputArgs<HandlersOf<D['commands']>[K]>): Promise<ResultOf<HandlersOf<D['commands']>[K]>>;
};
