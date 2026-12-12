// Prototype: frontend SDK changes (types only).
import type { ApplicationClient as CurrentClient } from '@autobyteus/application-frontend-sdk';
import type { ApplicationBackendDefinition, JsonSerialized } from './backend-types.js';
type InputOf<H> = H extends (input: infer I, ...rest: never[]) => unknown ? I : unknown;
type ResultOf<H> = H extends (...a: never[]) => infer R ? JsonSerialized<Awaited<R>> : unknown;
type InputArgs<H> = unknown extends InputOf<H> ? [input?: unknown] : undefined extends InputOf<H> ? [input?: InputOf<H>] : [input: InputOf<H>];
type HandlersOf<M> = [M] extends [undefined] ? Record<never, never> : NonNullable<M>;
export type ApplicationBackendClient<D extends ApplicationBackendDefinition = ApplicationBackendDefinition> = Omit<CurrentClient['backend'], 'query' | 'command'> & {
  query<K extends keyof HandlersOf<D['queries']> & string>(name: K, ...input: InputArgs<HandlersOf<D['queries']>[K]>): Promise<ResultOf<HandlersOf<D['queries']>[K]>>;
  command<K extends keyof HandlersOf<D['commands']> & string>(name: K, ...input: InputArgs<HandlersOf<D['commands']>[K]>): Promise<ResultOf<HandlersOf<D['commands']>[K]>>;
};
export type ApplicationClient<D extends ApplicationBackendDefinition = ApplicationBackendDefinition> = Omit<CurrentClient, 'backend'> & { backend: ApplicationBackendClient<D> };
export declare function startApplication<D extends ApplicationBackendDefinition = ApplicationBackendDefinition>(o: { rootElement: HTMLElement | null; onBootstrapped: (c: { applicationClient: ApplicationClient<D>; rootElement: HTMLElement }) => void | Promise<void> }): void;
