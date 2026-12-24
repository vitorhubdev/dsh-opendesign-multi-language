import { describe, expect, it } from 'vitest'
import {
  fetchOnlineModelSpecs,
  lookupCandidates,
  lookupModelsDev,
  lookupOpenRouter,
  normalizeModelId,
} from '../src/client/model-lookup.ts'

describe('model-lookup', () => {
  it('normalizes provider prefixes, tags, and punctuation', () => {
    expect(normalizeModelId('deepseek/deepseek-v4.1-flash:free')).toBe('deepseekv41flash')
    expect(normalizeModelId('anthropic/claude-sonnet-4.6')).toBe('claudesonnet46')
    expect(normalizeModelId('claude-sonnet-4-6')).toBe('claudesonnet46')
  })

  it('prefers first-party vendor entries in models.dev', () => {
    const payload = {
      reseller: {
        models: {
          'deepseek-v4.1-flash': { limit: { context: 1000000, output: 128000 } },
        },
      },
      deepseek: {
        models: {
          'deepseek-v4.1-flash': { limit: { context: 1000000, output: 384000 } },
        },
      },
    }
    expect(lookupModelsDev('deepseek-v4.1-flash', payload)).toEqual({
      source: 'models.dev',
      matchedId: 'deepseek/deepseek-v4.1-flash',
      contextWindow: 1000000,
      maxTokens: 384000,
    })
  })

  it('extracts specs from OpenRouter models payload', () => {
    const payload = {
      data: [
        {
          id: 'anthropic/claude-sonnet-4.6',
          context_length: 1000000,
          top_provider: { max_completion_tokens: 128000 },
        },
      ],
    }
    expect(lookupOpenRouter('claude-sonnet-4-6', payload)).toEqual({
      source: 'openrouter',
      matchedId: 'anthropic/claude-sonnet-4.6',
      contextWindow: 1000000,
      maxTokens: 128000,
    })
  })

  it('generates fallback candidates stripping variant modifiers and date snapshots', () => {
    expect(lookupCandidates('deepseek-v4.1-flash-eco-1214')).toEqual([
      'deepseekv41flasheco1214',
      'deepseekv41flash1214',
      'deepseekv41flasheco',
      'deepseekv41flash',
    ])
    expect(lookupCandidates('glm-5.3-ultra-fast')).toEqual([
      'glm53ultrafast',
      'glm53',
    ])
  })

  it('matches variant model ids like eco + date snapshot to base model', () => {
    const payload = {
      deepseek: {
        models: {
          'deepseek-v4.1-flash': { limit: { context: 1000000, output: 384000 } },
        },
      },
    }
    expect(lookupModelsDev('deepseek-v4.1-flash-eco-1214', payload)).toEqual({
      source: 'models.dev',
      matchedId: 'deepseek/deepseek-v4.1-flash',
      contextWindow: 1000000,
      maxTokens: 384000,
    })
  })

  it('falls back to OpenRouter when models.dev misses or fails', async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input)
      if (url.includes('models.dev')) return new Response('error', { status: 503 })
      return new Response(JSON.stringify({
        data: [
          {
            id: 'z-ai/glm-5.3-flash',
            context_length: 1048576,
            top_provider: { max_completion_tokens: 131072 },
          },
        ],
      }), { status: 200 })
    }

    const result = await fetchOnlineModelSpecs('glm-5.3-flash', mockFetch)
    expect(result).toEqual({
      source: 'openrouter',
      matchedId: 'z-ai/glm-5.3-flash',
      contextWindow: 1048576,
      maxTokens: 131072,
    })
  })
})
