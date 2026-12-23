/**
 * React-facing half of the client i18n: the `useUiLocale` hook that re-renders
 * a component on a language switch, and `bindUiLocale`, which follows the DSH
 * shell locale (`ctx.locale`). Dictionaries and the pure lookup live in
 * `i18n-core.ts` so host-side code can import `t` without React.
 *
 * @module dsh-opendesign-go/client/i18n
 */
import { useSyncExternalStore } from 'react'
import { t, getUiLocale, mapLocale, setUiLocale, subscribeUiLocale } from './i18n-core.ts'
import type { UiLocale } from './i18n-core.ts'

export { en, getUiLocale, mapLocale, pt, setUiLocale, subscribeUiLocale, t, zh } from './i18n-core.ts'
export type { UiLocale } from './i18n-core.ts'

/** Re-render the calling component when the DSH locale changes. */
export function useUiLocale(): UiLocale {
  return useSyncExternalStore(subscribeUiLocale, getUiLocale, getUiLocale)
}

/** The subset of the shell's locale service this plugin reads. */
interface LocaleFace {
  getLocale(): { readonly active: string }
  subscribe(listener: () => void): () => void
}

/** Minimal context surface needed to follow the shell locale. */
interface LocaleHost {
  readonly locale?: LocaleFace
  effect?(callback: () => () => void, label?: string): void
}

/** Client context surface used to wait for the optional locale service. */
interface LocaleContext extends LocaleHost {
  inject?(dependencies: string[], callback: (ready: LocaleHost) => void): void
}

/**
 * Follow the DSH shell language. Call once from the client plugin's `apply`.
 *
 * The locale service is optional and may activate after this plugin, so it is
 * awaited through `ctx.inject`. Until it arrives the browser language decides
 * (a non-browser environment such as the test runner keeps the Chinese source
 * copy). Once the service is present, every switch re-syncs the dictionary.
 * @param ctx - client root context.
 */
export function bindUiLocale(ctx: unknown): void {
  const host = ctx as LocaleContext
  const language = typeof navigator === 'undefined' ? undefined : navigator.language
  if (language !== undefined) setUiLocale(mapLocale(language))

  const follow = (ready: LocaleHost): void => {
    const bridge = ready.locale
    if (bridge === undefined) return
    const sync = (): void => { setUiLocale(mapLocale(bridge.getLocale().active)) }
    sync()
    const off = bridge.subscribe(sync)
    if (typeof ready.effect === 'function') ready.effect(() => off, 'opendesign-go: locale sync')
  }

  if (typeof host.inject === 'function') {
    host.inject(['locale'], follow)
    return
  }
  follow(host)
}

/** Keep detailed host diagnostics intact when there is no known channel state. */
export function channelLabel(state: string): string {
  switch (state) {
    case 'ready': return t('已就绪')
    case 'mounting': return t('连接中')
    case 'namespace present but methods missing':
    case 'namespaces present but methods missing': return t('服务方法不可用')
    default: return state
  }
}
