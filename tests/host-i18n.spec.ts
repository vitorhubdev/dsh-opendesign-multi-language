import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  en,
  getHostLocale,
  hostT,
  mapHostLocale,
  pt,
  setHostLocale,
  setLocaleReader,
  zh,
} from '../src/host-i18n.ts'
import { assertAccounts } from '../src/accounts.ts'
import { parseAccountCommand } from '../src/account-command.ts'
import { REASONING_EFFORTS } from '../src/model-params.ts'
import { retainedReading } from '../src/usage-contract.ts'
import type { UsageSnapshot } from '../src/usage-contract.ts'
import { readVelaUsage } from '../src/vela-billing.ts'

// Activation also checks the version endpoints; a test must not need network.
vi.mock('../src/update-check.ts', () => ({
  fetchLatestRelease: async () => ({ version: '0.0.0' }),
  fetchLatestTag: async () => 'v0.0.0',
  snapshotOf: () => ({ current: '0.0.0', checkedAt: 0 }),
}))

import * as plugin from '../src/index.ts'

const placeholders = (text: string): string[] =>
  [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] as string).sort()

const good: UsageSnapshot = {
  asOf: '2026-11-11T09:00:15.251Z',
  tier: 'go',
  eligible: true,
  windows: [{
    status: 'ok',
    durationSeconds: 18_000,
    usedCredits: '10',
    limitCredits: '50',
    remainingCredits: '40',
    percentUsed: 20,
    resetsAt: '2026-11-11T14:00:00.000Z',
  }],
  wallet: { balanceUsd: '1.00' },
  creditsPerUsd: 10_000,
}

const failed: UsageSnapshot = {
  asOf: '2026-11-11T09:12:00.000Z',
  tier: '',
  eligible: false,
  windows: [],
}

afterEach(() => {
  setLocaleReader(undefined)
  setHostLocale(undefined)
})

describe('host i18n dictionaries', () => {
  it('ships the same key set in English, Portuguese and Chinese', () => {
    expect(Object.keys(pt).sort()).toEqual(Object.keys(en).sort())
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort())
    expect(Object.keys(en).length).toBeGreaterThan(0)
  })

  it('keeps every placeholder of the source string in both translations', () => {
    for (const key of Object.keys(en)) {
      expect(placeholders(en[key] ?? ''), `en: ${key}`).toEqual(placeholders(key))
      expect(placeholders(pt[key] ?? ''), `pt: ${key}`).toEqual(placeholders(key))
    }
  })

  it('leaves no Chinese characters in the en or pt values', () => {
    for (const [locale, table] of [['en', en], ['pt', pt]] as const) {
      for (const [key, value] of Object.entries(table)) {
        expect(/[\u4e00-\u9fff]/.test(value), `${locale}: ${key}`).toBe(false)
      }
    }
  })

  it('keeps the Chinese source copy unchanged by default', () => {
    expect(getHostLocale()).toBe('zh')
    expect(hostT('账号 id 无效')).toBe('账号 id 无效')
    expect(hostT('最多支持 {max} 个账号', { max: 20 })).toBe('最多支持 20 个账号')
    expect(hostT('账号凭据引用名无效：{ref}', { ref: 'bad-ref' })).toBe('账号凭据引用名无效：bad-ref')
    expect(hostT('未收录的字符串')).toBe('未收录的字符串')
    expect(REASONING_EFFORTS.map((effort) => effort.name)).toEqual([
      '关闭', '最低', '低', '中', '高', '较高', '极高', '最高',
    ])
    expect(retainedReading(good, failed).error).toBe('额度读取失败')
    expect(() => parseAccountCommand(null)).toThrow('账号命令格式无效')
    expect(() => assertAccounts([{ id: 'a', name: 'n', apiKeyEnv: 'bad-ref' }], 'bad-ref'))
      .toThrow('账号凭据引用名无效：bad-ref')
  })

  it('maps host locale tags: zh* → zh, pt* → pt, everything else → en', () => {
    expect(mapHostLocale('zh')).toBe('zh')
    expect(mapHostLocale('zh-CN')).toBe('zh')
    expect(mapHostLocale('pt')).toBe('pt')
    expect(mapHostLocale('pt-BR')).toBe('pt')
    expect(mapHostLocale('en')).toBe('en')
    expect(mapHostLocale('ja')).toBe('en')
    expect(mapHostLocale(undefined)).toBe('en')
  })

  it('translates host messages, errors and reasoning levels with explicit locales', () => {
    setHostLocale('en')
    expect(getHostLocale()).toBe('en')
    expect(hostT('账号 id 无效')).toBe('Invalid account id')
    expect(hostT('最多支持 {max} 个账号', { max: 20 })).toBe('At most 20 accounts are supported')
    expect(REASONING_EFFORTS.map((effort) => effort.name)).toEqual([
      'Off', 'Minimal', 'Low', 'Medium', 'High', 'Extra high', 'Ultra', 'Max',
    ])
    expect(retainedReading(good, failed).error).toBe('Failed to read quota')
    expect(() => parseAccountCommand({ kind: 'drop-table' })).toThrow('Unknown account command')
    expect(() => assertAccounts([{ id: 'a', name: 'n', apiKeyEnv: 'bad-ref' }], 'bad-ref'))
      .toThrow('Invalid account credential reference name: bad-ref')

    setHostLocale('pt')
    expect(getHostLocale()).toBe('pt')
    expect(hostT('账号 id 无效')).toBe('ID da conta inválido')
    expect(hostT('最多支持 {max} 个账号', { max: 20 })).toBe('No máximo 20 contas são suportadas')
    expect(REASONING_EFFORTS.find((effort) => effort.id === 'medium')?.name).toBe('Médio')
    expect(retainedReading(good, failed).error).toBe('Falha ao ler a cota')
    expect(() => parseAccountCommand({ kind: 'drop-table' })).toThrow('Comando de conta desconhecido')

    setHostLocale('zh')
    expect(hostT('账号 id 无效')).toBe('账号 id 无效')
  })

  it('localizes vela workspace errors through the active locale', async () => {
    setHostLocale('pt')
    const snapshot = await readVelaUsage('/definitely/not/here/vela', undefined)
    expect(snapshot.error).toContain('Não foi possível obter o ID do workspace')
  })
})

describe('live host locale reader', () => {
  it('follows settings.describe() preference changes and returns to zh when the reader goes away', () => {
    let rows: { ns: string, value?: Record<string, unknown> }[] = [
      { ns: 'locale', value: { preference: 'pt' } },
    ]
    const settings = { describe: () => rows }
    setLocaleReader(() => {
      const row = settings.describe().find((candidate) => candidate.ns === 'locale')
      const preference = row?.value?.preference
      return typeof preference === 'string' ? preference : undefined
    })

    expect(hostT('账号 id 无效')).toBe('ID da conta inválido')
    expect(hostT('缺少 API Key')).toBe('API Key ausente')
    expect(REASONING_EFFORTS[0]?.name).toBe('Desligado')

    // A preference change applies on the next lookup, without re-registering.
    rows = [{ ns: 'locale', value: { preference: 'en' } }]
    expect(hostT('账号 id 无效')).toBe('Invalid account id')
    expect(hostT('缺少 API Key')).toBe('Missing API Key')
    expect(REASONING_EFFORTS[0]?.name).toBe('Off')

    rows = [{ ns: 'locale', value: { preference: 'zh-CN' } }]
    expect(hostT('账号 id 无效')).toBe('账号 id 无效')

    rows = [{ ns: 'locale', value: { preference: 'pt-BR' } }]
    expect(hostT('账号 id 无效')).toBe('ID da conta inválido')

    // A reader that answers undefined falls back to the original Chinese copy;
    // the OS-locale fallback belongs to the apply() wiring, tested below.
    rows = []
    expect(hostT('账号 id 无效')).toBe('账号 id 无效')

    rows = [{ ns: 'locale', value: { preference: 'pt' } }]
    expect(hostT('账号 id 无效')).toBe('ID da conta inválido')
    setLocaleReader(undefined)
    expect(hostT('账号 id 无效')).toBe('账号 id 无效')
  })

  it('falls back to zh when the reader throws', () => {
    setLocaleReader(() => { throw new Error('settings unavailable') })
    expect(hostT('账号 id 无效')).toBe('账号 id 无效')
  })

  it('reads the locale row from the settings service injected by apply()', () => {
    let rows: { ns: string, value?: Record<string, unknown> }[] = [
      { ns: 'locale', value: { preference: 'pt' } },
    ]
    const settings = { describe: () => rows }
    const cleanups: (() => void)[] = []
    const provided = new Set<string>()

    const makeCtx = (): Record<string, unknown> => {
      const get = (name: string): unknown => (name === 'settings' ? settings : undefined)
      const ctx: Record<string, unknown> = {
        settings: get('settings'),
        logger: { info: () => undefined, warn: () => undefined, error: () => undefined },
        effect: (callback: () => unknown) => {
          const dispose = callback()
          if (typeof dispose === 'function') cleanups.push(dispose as () => void)
          return dispose
        },
        get,
        on: () => undefined,
        provide: (name: string) => { provided.add(name) },
        set: (name: string) => {
          if (!provided.has(name)) throw new Error(`cannot set "${name}" without provide`)
        },
        inject: (deps: string[], callback: (child: unknown) => void) => {
          // Only the settings service is present on this fake host.
          if (deps.includes('settings')) callback(makeCtx())
        },
      }
      return ctx
    }

    plugin.apply(makeCtx() as never)
    expect(hostT('账号 id 无效')).toBe('ID da conta inválido')
    expect(hostT('未能读取网关模型目录，正在显示内置的 Go 套餐列表')).toContain('catálogo')

    rows = [{ ns: 'locale', value: { preference: 'en' } }]
    expect(hostT('账号 id 无效')).toBe('Invalid account id')

    rows = []
    // No saved preference: the host follows the OS locale, the same source the
    // client resolves from when no explicit preference is stored.
    const system = mapHostLocale(Intl.DateTimeFormat().resolvedOptions().locale)
    expect(hostT('账号 id 无效')).toBe(
      system === 'zh' ? '账号 id 无效' : system === 'pt' ? 'ID da conta inválido' : 'Invalid account id',
    )

    rows = [{ ns: 'locale', value: { preference: 'pt' } }]
    expect(hostT('账号 id 无效')).toBe('ID da conta inválido')

    // Disposing the injected settings scope removes the reader.
    for (const cleanup of cleanups) cleanup()
    expect(hostT('账号 id 无效')).toBe('账号 id 无效')
  })
})
