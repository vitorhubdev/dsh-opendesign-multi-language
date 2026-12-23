import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { relativeTime, windowLabel } from '../src/client/usage-format.ts'
import { bindUiLocale, channelLabel, en, getUiLocale, mapLocale, pt, setUiLocale, t, zh } from '../src/client/i18n.ts'
import { QuotaCard } from '../src/client/QuotaCard.tsx'

const placeholders = (text: string): string[] =>
  [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] as string).sort()

afterEach(() => { setUiLocale('zh') })

describe('client i18n dictionaries', () => {
  it('ships the same key set in English and Portuguese', () => {
    expect(Object.keys(pt).sort()).toEqual(Object.keys(en).sort())
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort())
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

  it('keeps the Chinese source copy unchanged', () => {
    setUiLocale('zh')
    expect(t('启用 OpenDesign Go')).toBe('启用 OpenDesign Go')
    expect(t('已启用 {model}', { model: 'gpt-x' })).toBe('已启用 gpt-x')
  })

  it('switches language and interpolates placeholders', () => {
    setUiLocale('en')
    expect(getUiLocale()).toBe('en')
    expect(t('启用 OpenDesign Go')).toBe('Enable OpenDesign Go')
    expect(t('已启用 {model}', { model: 'gpt-x' })).toBe('Enabled gpt-x')

    setUiLocale('pt')
    expect(t('启用 OpenDesign Go')).toBe('Ativar OpenDesign Go')
    expect(t('已启用 {model}', { model: 'gpt-x' })).toBe('gpt-x ativado')
    expect(t('已启用 {model}', { model: 'gpt-x' })).not.toContain('{model}')
  })

  it('localizes channel status and singular durations', () => {
    const start = new Date(0).toISOString()
    setUiLocale('pt')
    expect(channelLabel('ready')).toBe('pronto')
    expect(windowLabel(86400)).toBe('1 dia')
    expect(relativeTime(start, 3600000)).toBe('há 1 hora')
    setUiLocale('en')
    expect(windowLabel(60)).toBe('1 minute')
    expect(relativeTime(start, 86400000)).toBe('1 day ago')
    setUiLocale('zh')
    expect(channelLabel('ready')).toBe('已就绪')
  })

  it('falls back to the key itself for unknown entries', () => {
    setUiLocale('en')
    expect(t('未收录的字符串')).toBe('未收录的字符串')
  })

  it('maps DSH locales: zh → zh, pt/pt-BR → pt, everything else → en', () => {
    expect(mapLocale('zh')).toBe('zh')
    expect(mapLocale('zh-CN')).toBe('zh')
    expect(mapLocale('pt')).toBe('pt')
    expect(mapLocale('pt-BR')).toBe('pt')
    expect(mapLocale('en')).toBe('en')
    expect(mapLocale('ja')).toBe('en')
    expect(mapLocale(undefined)).toBe('en')
  })
})

describe('localized panel rendering', () => {
  it('renders the settings cards in Portuguese and English', () => {
    setUiLocale('pt')
    const ptHtml = renderToStaticMarkup(createElement(QuotaCard, { snapshot: undefined, loading: false }))
    expect(ptHtml).toContain('Cota da assinatura')
    expect(ptHtml).toContain('Ainda não lido.')
    expect(ptHtml).not.toContain('订阅额度')

    setUiLocale('en')
    const enHtml = renderToStaticMarkup(createElement(QuotaCard, { snapshot: undefined, loading: false }))
    expect(enHtml).toContain('Subscription quota')
    expect(enHtml).toContain('Not read yet.')
    expect(enHtml).not.toContain('订阅额度')
  })
})

describe('following the DSH locale service', () => {
  it('mirrors the active locale and re-syncs on change notifications', () => {
    let active = 'pt'
    const subscribers = new Set<() => void>()
    const ctx = {
      locale: {
        getLocale: () => ({ active }),
        subscribe: (listener: () => void) => { subscribers.add(listener); return () => { subscribers.delete(listener) } },
      },
      effect: (callback: () => () => void) => { callback() },
    }
    bindUiLocale(ctx)
    expect(getUiLocale()).toBe('pt')
    expect(t('订阅额度')).toBe('Cota da assinatura')

    active = 'en'
    for (const listener of subscribers) listener()
    expect(getUiLocale()).toBe('en')
    expect(t('订阅额度')).toBe('Subscription quota')

    active = 'zh'
    for (const listener of subscribers) listener()
    expect(getUiLocale()).toBe('zh')
    expect(t('订阅额度')).toBe('订阅额度')
  })
})
