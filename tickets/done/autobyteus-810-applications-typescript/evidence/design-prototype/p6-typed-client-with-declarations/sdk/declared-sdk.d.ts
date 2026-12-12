import type { ApplicationHandlerContext as UntypedContext, ApplicationAgentToolResult, ApplicationAgentToolHandlerContext, ApplicationSecret, ApplicationConfigurationSecretState, ApplicationConfigurationValue } from '@autobyteus/application-backend-sdk';
/** Filled by the devkit's generated declarations (application.json agentTools, configurationFields). Empty: untyped. */
export interface ApplicationDeclarations {}
type Manifest = ApplicationDeclarations extends { manifest: infer M } ? M : { agentTools?: undefined; configurationFields?: undefined };
// schema -> type (agent tool input)
type Prop<S> = S extends { type: 'string'; enum: readonly (infer E)[] } ? E
  : S extends { type: 'string' } ? string : S extends { type: 'integer' | 'number' } ? number : S extends { type: 'boolean' } ? boolean
  : S extends { type: 'array'; items: infer I } ? Prop<I>[] : S extends { type: 'object'; properties: infer P; required: readonly (infer R)[] } ? Obj<P, R> : unknown;
type Obj<P, R> = { readonly [K in keyof P as K extends R ? K : never]: Prop<P[K]> } & { readonly [K in keyof P as K extends R ? never : K]?: Prop<P[K]> };
type Tools = Manifest['agentTools'] extends readonly (infer T)[] ? T : never;
export type DeclaredAgentToolInputs = [Tools] extends [never] ? Record<string, Readonly<Record<string, unknown>>> : { [T in Tools as T extends { name: infer N extends string } ? N : never]: T extends { inputSchema: infer S } ? Prop<S> : never };
// configuration
type Fields = Manifest['configurationFields'] extends readonly (infer F)[] ? F : never;
type ValueOf<F> = F extends { kind: 'text' } ? string : F extends { kind: 'number' } ? number : F extends { kind: 'boolean' } ? boolean
  : F extends { kind: 'choice'; options: readonly (infer O)[] } ? (O extends { value: infer V } ? V : never)
  : F extends { kind: 'multiChoice'; options: readonly (infer O)[] } ? readonly (O extends { value: infer V } ? V : never)[] : never;
type Values = [Fields] extends [never] ? Readonly<Record<string, ApplicationConfigurationValue | null>>
  : { readonly [F in Fields as F extends { kind: 'secret' } ? never : F extends { key: infer K extends string } ? K : never]: ValueOf<F> | (F extends { default: unknown } ? never : null) };
type SecretKeyOf<F> = F extends { kind: 'secret'; key: infer K extends string } ? K : never;
type SecretKeys = [Fields] extends [never] ? string : SecretKeyOf<Fields>;
export type ApplicationConfiguration = {
  read: () => Promise<Readonly<{ values: Values; secrets: Readonly<Record<SecretKeys, ApplicationConfigurationSecretState>> }>>;
  resolveSecret: (key: SecretKeys) => Promise<ApplicationSecret>;
};
export type ApplicationHandlerContext = Omit<UntypedContext, 'configuration'> & { configuration: ApplicationConfiguration };
type ToolHandler<I> = { bivarianceHack(input: I, context: ApplicationHandlerContext & ApplicationAgentToolHandlerContext): Promise<ApplicationAgentToolResult> | ApplicationAgentToolResult }['bivarianceHack'];
export type ApplicationAgentToolHandlerMap = { readonly [N in keyof DeclaredAgentToolInputs]: ToolHandler<DeclaredAgentToolInputs[N]> };
type Def = { agentToolHandlers?: ApplicationAgentToolHandlerMap; queries?: Readonly<Record<string, { bivarianceHack(input: unknown, context: ApplicationHandlerContext): unknown }['bivarianceHack']>> };
type NoUndeclaredTools<D> = D extends { agentToolHandlers: infer H } ? { agentToolHandlers: { [K in Exclude<keyof H, keyof DeclaredAgentToolInputs>]: never } } : unknown;
export declare const defineApplication: <D extends Def>(d: D & NoUndeclaredTools<D>) => D;
