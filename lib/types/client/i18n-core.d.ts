/**
 * UI copy for the OpenDesign Go settings page.
 *
 * The Chinese source strings double as dictionary keys: `zh` renders the key
 * unchanged, `en` and `pt` (Brazilian Portuguese) carry the translations. The
 * active language follows the DSH shell locale (`ctx.locale`): `zh*` → Chinese,
 * `pt*` → Portuguese, everything else → English. Without a locale service the
 * browser language decides, and without a browser (tests, SSR) the original
 * Chinese copy is kept so existing snapshots stay byte-identical.
 *
 * This file is the pure half: dictionaries and lookup only, no React import.
 * The host bundle re-exports `windowLabel` from `client/usage-format.ts`, which
 * imports `t` from here; keeping React out of this module keeps the host
 * process from importing a package that only the client shell provides.
 *
 * @module dsh-opendesign-multi-language/client/i18n-core
 */
/** Languages this plugin ships copy for. */
export type UiLocale = 'zh' | 'en' | 'pt';
/** English dictionary. Keys are the Chinese source strings. */
export declare const en: Record<string, string>;
/** Brazilian Portuguese dictionary. Keys are the Chinese source strings. */
export declare const pt: Record<string, string>;
/** Chinese renders the source keys unchanged (with placeholders filled). */
export declare const zh: Record<string, string>;
/**
 * Map a DSH locale tag (or browser language) to the shipped copy.
 * @param tag - BCP 47-style language tag, e.g. `pt`, `pt-BR`, `zh-CN`, `en`.
 * @returns the matching dictionary id; anything unsupported falls back to English.
 */
export declare function mapLocale(tag: string | undefined): UiLocale;
/** Current UI language of this plugin. */
export declare function getUiLocale(): UiLocale;
/** Switch the UI language and notify mounted components. */
export declare function setUiLocale(locale: UiLocale): void;
/** Subscribe to UI language changes (for `useSyncExternalStore`). */
export declare function subscribeUiLocale(listener: () => void): () => void;
/**
 * Translate a source string (the Chinese copy) into the active language.
 * @param key - Chinese source string, with `{name}` placeholders where dynamic.
 * @param params - values for the placeholders.
 * @returns the translated text, falling back to the key itself.
 */
export declare function t(key: string, params?: Record<string, string | number>): string;
