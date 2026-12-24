import { describe, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { LlmAdapter } from '@deepseek-ai/dsh-llm'
import { OpenDesignAdapter } from '../src/adapter.ts'
import { createEffortMemory } from '../src/effort-memory.ts'
import type { ObservedSelection } from '../src/effort-memory.ts'
import { Config, readConfig } from '../src/config.ts'
import * as plugin from '../src/index.ts'

const MAIN = 'dsh-opendesign-go'
const SECOND = 'dsh-opendesign-go--opendesign-account-1'
const FLASH = 'deepseek-v4.1-flash'
const ECO = 'deepseek-v4.1-flash-eco-1214'
const GLM = 'glm-5.3-flash'

const pick = (provider: string, model: string, reasoningEffort?: string): ObservedSelection =>
  ({ provider, model, ...(reasoningEffort === undefined ? {} : { reasoningEffort }) })

describe('effort memory', () => {
  it('learns an effort picked on the current model and keeps it across switches', () => {
    const learned = vi.fn()
    const memory = createEffortMemory('', learned)
    memory.observe(pick(MAIN, FLASH))
    memory.observe(pick(MAIN, FLASH, 'high'))
    // The host records a switch either without an effort or with the default.
    memory.observe(pick(SECOND, ECO))
    memory.observe(pick(MAIN, FLASH, 'medium'))
    expect(memory.current()).toBe('high')
    expect(learned.mock.calls).toEqual([['high']])
  })

  it('does not learn the default a switch filled in, even when it is announced twice', () => {
    const memory = createEffortMemory('medium', () => {})
    memory.observe(pick(MAIN, FLASH, 'medium'))
    memory.observe(pick(MAIN, GLM, 'low'))
    memory.observe(pick(MAIN, GLM, 'low'))
    expect(memory.current()).toBe('medium')
    memory.observe(pick(MAIN, GLM, 'max'))
    expect(memory.current()).toBe('max')
  })

  it('adopts the selection saved by an earlier build only when nothing is remembered', () => {
    const fresh = createEffortMemory('', () => {})
    fresh.observe(pick(SECOND, ECO, 'high'))
    expect(fresh.current()).toBe('high')
    const stored = createEffortMemory('max', () => {})
    stored.observe(pick(SECOND, ECO, 'high'))
    expect(stored.current()).toBe('max')
  })

  it('ignores efforts picked on another provider', () => {
    const memory = createEffortMemory('high', () => {})
    memory.observe(pick('open-design', FLASH, 'low'))
    memory.observe(pick('open-design', FLASH, 'medium'))
    memory.observe(pick('dsh-opendesign-gone', FLASH, 'low'))
    memory.observe(pick('dsh-opendesign-gone', FLASH, 'medium'))
    expect(memory.current()).toBe('high')
  })
})

describe('advertised default effort', () => {
  const defaultOf = async (preferred: string | undefined, model: string): Promise<string | undefined> => {
    const adapter = new OpenDesignAdapter({
      config: () => readConfig(Config({}) as never),
      resolveApiKey: async () => 'sk-test',
      ...(preferred === undefined ? {} : { preferredEffort: () => preferred }),
    })
    return (await adapter.resolveModel(MAIN, model)).reasoning?.defaultEffort
  }

  it('offers the remembered effort where the model accepts it', async () => {
    expect(await defaultOf('high', FLASH)).toBe('high')
    expect(await defaultOf('high', ECO)).toBe('high')
    expect(await defaultOf('high', GLM)).toBe('high')
  })

  it('falls back to the model default otherwise', async () => {
    expect(await defaultOf(undefined, FLASH)).toBe('medium')
    expect(await defaultOf('', FLASH)).toBe('medium')
    expect(await defaultOf('not-a-level', FLASH)).toBe('medium')
    expect(await defaultOf('xhigh', GLM)).toBe('low')
  })
})

describe('plugin wiring', () => {
  it('follows the host selection on a real Cordis context', async () => {
    const ctx = new Context()
    let adapter: LlmAdapter | undefined
    let selection = pick(MAIN, FLASH)
    const provide = (name: string, value: unknown): void => {
      ctx.provide(name as never)
      ctx.set(name as never, value as never)
    }
    provide('llm', { registerAdapter: (_routes: string[], next: LlmAdapter) => { adapter = next; return () => {} } })
    provide('credentials', { resolve: async () => ({ value: 'sk-test-key-0123456789' }) })
    provide('agentDefaultModel', { currentSelection: () => selection })
    const fiber = ctx.plugin(plugin as never, {} as never)
    await vi.waitFor(() => { expect(adapter).toBeDefined() })
    const defaultEffort = async (): Promise<string | undefined> =>
      (await adapter!.resolveModel(SECOND, ECO)).reasoning?.defaultEffort

    expect(await defaultEffort()).toBe('medium')
    selection = pick(MAIN, FLASH, 'high')
    ctx.emit('settings/document-updated' as never, 'agent-default-model' as never, 1 as never)
    expect(await defaultEffort()).toBe('high')
    selection = pick(SECOND, ECO)
    ctx.emit('settings/document-updated' as never, 'agent-default-model' as never, 2 as never)
    expect(await defaultEffort()).toBe('high')
    await (fiber as { dispose?(): unknown }).dispose?.()
  })
})
