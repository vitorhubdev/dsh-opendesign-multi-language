/**
 * Online lookup for undocumented model specs (context window & max output tokens).
 *
 * Queries public, unauthenticated model catalogs:
 * 1. `models.dev` (`https://models.dev/api.json`) — broad coverage (10k+ models)
 *    with vendor-documented output limits.
 * 2. OpenRouter (`https://openrouter.ai/api/v1/models`) — fast fallback catalog.
 *
 * @module dsh-opendesign-multi-language/client/model-lookup
 */
export interface ModelSpecLookupResult {
    readonly source: 'models.dev' | 'openrouter';
    readonly matchedId: string;
    readonly contextWindow: number;
    readonly maxTokens?: number;
}
/** Normalize a model id for cross-provider matching (e.g. `deepseek/deepseek-v4.1-flash:free` -> `deepseekv41flash`). */
export declare function normalizeModelId(id: string): string;
/**
 * Find the best match for `modelId` inside a decoded `models.dev/api.json` payload.
 */
export declare function lookupModelsDev(modelId: string, data: unknown): ModelSpecLookupResult | undefined;
/**
 * Find the best match for `modelId` inside a decoded OpenRouter `/api/v1/models` payload.
 */
export declare function lookupOpenRouter(modelId: string, data: unknown): ModelSpecLookupResult | undefined;
/**
 * Look up a model's context window and max output tokens online.
 *
 * Queries `models.dev` first (broader coverage and vendor-documented output caps)
 * and falls back to OpenRouter. Never throws.
 */
export declare function fetchOnlineModelSpecs(modelId: string, fetchImpl?: typeof fetch): Promise<ModelSpecLookupResult | undefined>;
