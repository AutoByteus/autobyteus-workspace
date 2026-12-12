// Prototype: contracts + backend SDK changes (types only).
import type { ApplicationHandlerContext, ApplicationBackendDefinition as Current } from '@autobyteus/application-backend-sdk';
export type ApplicationQueryHandler = { bivarianceHack(input: unknown, context: ApplicationHandlerContext): unknown }['bivarianceHack'];
export type ApplicationCommandHandler = ApplicationQueryHandler;
export type ApplicationBackendDefinition = Omit<Current, 'queries' | 'commands'> & {
  queries?: Readonly<Record<string, ApplicationQueryHandler>>;
  commands?: Readonly<Record<string, ApplicationCommandHandler>>;
};
export const defineApplication = <D extends ApplicationBackendDefinition>(d: D): D => d;
export type JsonSerialized<T> =
  unknown extends T ? unknown
  : T extends { toJSON(): infer J } ? JsonSerialized<J>
  : T extends string | number | boolean | null ? T
  : T extends undefined | ((...a: never[]) => unknown) | symbol ? never
  : T extends readonly (infer U)[] ? Array<[JsonSerialized<U>] extends [never] ? null : JsonSerialized<U>>
  : T extends object ? { [K in keyof T as [JsonSerialized<T[K]>] extends [never] ? never : K]: JsonSerialized<T[K]> }
  : never;
