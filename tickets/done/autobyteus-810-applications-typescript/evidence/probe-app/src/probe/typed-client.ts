// Feasibility probe only: a type layer over the published 0.2.0 client, no runtime change.
import type { ApplicationClient } from '@autobyteus/application-frontend-sdk';

type AnyHandler = (input: any, context: any) => unknown;
type Jsonified<T> = T extends Date ? string
  : T extends (infer U)[] ? Jsonified<U>[]
  : T extends object ? { [K in keyof T as T[K] extends (...a: any[]) => any ? never : K]: Jsonified<T[K]> }
  : T;
type InputOf<H> = H extends (input: infer I, ...rest: any[]) => unknown ? I : never;
type ResultOf<H> = H extends (...a: any[]) => infer R ? Jsonified<Awaited<R>> : never;
type Calls<M> = M extends Record<string, AnyHandler> ? M : {};
export type TypedBackend<D extends { queries?: object; commands?: object }> = {
  query<K extends keyof Calls<D['queries']> & string>(name: K, ...input: unknown extends InputOf<Calls<D['queries']>[K]> ? [input?: unknown] : [input: InputOf<Calls<D['queries']>[K]>]): Promise<ResultOf<Calls<D['queries']>[K]>>;
  command<K extends keyof Calls<D['commands']> & string>(name: K, ...input: unknown extends InputOf<Calls<D['commands']>[K]> ? [input?: unknown] : [input: InputOf<Calls<D['commands']>[K]>]): Promise<ResultOf<Calls<D['commands']>[K]>>;
};
export const typed = <D extends { queries?: object; commands?: object }>(client: ApplicationClient): TypedBackend<D> =>
  client.backend as unknown as TypedBackend<D>;
