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
/** Re-render the calling component when the DSH locale changes. */
export declare function useUiLocale(): UiLocale;
/**
 * Follow the DSH shell language. Call once from the client plugin's `apply`.
 *
 * The locale service is optional and may activate after this plugin, so it is
 * awaited through `ctx.inject`. Until it arrives the browser language decides
 * (a non-browser environment such as the test runner keeps the Chinese source
 * copy). Once the service is present, every switch re-syncs the dictionary.
 * @param ctx - client root context.
 */
export declare function bindUiLocale(ctx: unknown): void;
