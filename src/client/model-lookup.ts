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
  readonly source: 'models.dev' | 'openrouter'
  readonly matchedId: string
  readonly contextWindow: number
  readonly maxTokens?: number
}

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/models'
const MODELS_DEV_URL = 'https://models.dev/api.json'
const LOOKUP_TIMEOUT_MS = 8_000

/** Normalize a model id for cross-provider matching (e.g. `deepseek/deepseek-v4.1-flash:free` -> `deepseekv41flash`). */
export function normalizeModelId(id: string): string {
  return id
    .trim()
    .toLowerCase()
    .replace(/^[^/]+\//, '')
    .replace(/:[^/]+$/, '')
    .replace(/[^a-z0-9]/g, '')
}

/** Prefer first-party vendor ids in `models.dev` when multiple resellers list the same model. */
const PREFERRED_PROVIDERS = new Set([
  'anthropic',
  'openai',
  'google',
  'deepseek',
  'moonshotai',
  'moonshot',
  'zhipuai',
  'z-ai',
  'zai',
  'alibaba',
  'dashscope',
  'qwen',
  'minimax',
  'xai',
  'mistral',
  'meta',
])

function positiveInt(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.round(value)
    : undefined
}

/**
 * Find the best match for `modelId` inside a decoded `models.dev/api.json` payload.
 */
export function lookupModelsDev(modelId: string, data: unknown): ModelSpecLookupResult | undefined {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) return undefined
  const target = normalizeModelId(modelId)
  if (target.length === 0) return undefined

  let best: { result: ModelSpecLookupResult; score: number } | undefined

  for (const [providerId, providerValue] of Object.entries(data as Record<string, unknown>)) {
    if (providerValue === null || typeof providerValue !== 'object') continue
    const models = (providerValue as { models?: unknown }).models
    if (models === null || typeof models !== 'object' || Array.isArray(models)) continue

    const isPreferred = PREFERRED_PROVIDERS.has(providerId.toLowerCase())

    for (const [rawId, entryValue] of Object.entries(models as Record<string, unknown>)) {
      if (normalizeModelId(rawId) !== target) continue
      if (entryValue === null || typeof entryValue !== 'object') continue
      const limit = (entryValue as { limit?: unknown }).limit
      if (limit === null || typeof limit !== 'object') continue
      const ctx = positiveInt((limit as { context?: unknown }).context)
      if (ctx === undefined) continue
      const max = positiveInt((limit as { output?: unknown }).output)

      // Rank matches: preferred vendor > has output limit > realistic output (< 80% of ctx)
      const score = (isPreferred ? 100 : 0)
        + (max !== undefined ? 20 : 0)
        + (max !== undefined && max < ctx * 0.8 ? 10 : 0)
        + (rawId.toLowerCase() === modelId.toLowerCase() ? 5 : 0)

      if (best === undefined || score > best.score) {
        best = {
          score,
          result: {
            source: 'models.dev',
            matchedId: `${providerId}/${rawId}`,
            contextWindow: ctx,
            ...(max !== undefined ? { maxTokens: max } : {}),
          },
        }
      }
    }
  }

  return best?.result
}

/**
 * Find the best match for `modelId` inside a decoded OpenRouter `/api/v1/models` payload.
 */
export function lookupOpenRouter(modelId: string, data: unknown): ModelSpecLookupResult | undefined {
  if (data === null || typeof data !== 'object') return undefined
  const list = (data as { data?: unknown }).data
  if (!Array.isArray(list)) return undefined
  const target = normalizeModelId(modelId)
  if (target.length === 0) return undefined

  for (const item of list) {
    if (item === null || typeof item !== 'object') continue
    const row = item as {
      id?: unknown
      context_length?: unknown
      top_provider?: { max_completion_tokens?: unknown; context_length?: unknown }
    }
    if (typeof row.id !== 'string' || normalizeModelId(row.id) !== target) continue
    const ctx = positiveInt(row.context_length) ?? positiveInt(row.top_provider?.context_length)
    if (ctx === undefined) continue
    const max = positiveInt(row.top_provider?.max_completion_tokens)
    return {
      source: 'openrouter',
      matchedId: row.id,
      contextWindow: ctx,
      ...(max !== undefined ? { maxTokens: max } : {}),
    }
  }

  return undefined
}

async function fetchJson(url: string, fetchImpl: typeof fetch): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => { controller.abort() }, LOOKUP_TIMEOUT_MS)
  try {
    const res = await fetchImpl(url, { signal: controller.signal })
    if (!res.ok) return undefined
    return await res.json()
  } catch {
    return undefined
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Look up a model's context window and max output tokens online.
 *
 * Queries `models.dev` first (broader coverage and vendor-documented output caps)
 * and falls back to OpenRouter. Never throws.
 */
export async function fetchOnlineModelSpecs(
  modelId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ModelSpecLookupResult | undefined> {
  const [modelsDevData, openRouterData] = await Promise.all([
    fetchJson(MODELS_DEV_URL, fetchImpl),
    fetchJson(OPENROUTER_URL, fetchImpl),
  ])

  const mdHit = lookupModelsDev(modelId, modelsDevData)
  if (mdHit !== undefined) return mdHit

  return lookupOpenRouter(modelId, openRouterData)
}
