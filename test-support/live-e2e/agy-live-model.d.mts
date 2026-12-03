export const AGY_LIVE_MODEL_DEFAULT: string;
export const AGY_LIVE_MODEL: string;
export const AGY_MODEL_WHAT_TO_DO: string;
export const AGY_MODEL_CATALOG_QUERY: string;
export const AGY_MODEL_CATALOG_VARIABLES: Readonly<{ runtimeKind: 'antigravity_cli' }>;
export function agyModelsOfCatalog(data: unknown): string[];
export function pickOfferedAgyModel(models: readonly string[], model?: string): string;
