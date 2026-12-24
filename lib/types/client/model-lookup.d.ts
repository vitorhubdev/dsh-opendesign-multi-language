/**
 * Online lookup for undocumented model specs (context window & max output tokens).
 *
 * Queries public, unauthenticated model catalogs:
 * 1. `models.dev` (`https://models.dev/api.json`) — broad coverage (10k+ models)
 *    with vendor-documented output limits.
 * 2. OpenRouter (`https://openrouter.ai/api/v1/models`) — fast fallback catalog.
 *
 * When an exact match is not found, strips common gateway variant suffixes
 * (`eco`, `fast`, `ultra-fast`, `turbo`, `flex`, etc.) and trailing date
 * snapshots (`-1214`, `-20261214`) to match the underlying base model.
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
 * Generate ranked normalized lookup candidates, from exact to base model.
 *
 * Example: `deepseek-v4.1-flash-eco-1214` yields:
 * `['deepseekv41flasheco1214', 'deepseekv41flash1214', 'deepseekv41flasheco', 'deepseekv41flash']`.
 */
export declare function lookupCandidates(modelId: string): readonly string[];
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
/**
 * Look up specs for many models at once, fetching each remote catalog only once.
 * Never throws.
 */
export declare function fetchAllOnlineModelSpecs(modelIds: readonly string[], fetchImpl?: typeof fetch): Promise<Readonly<Record<string, ModelSpecLookupResult>>>;
