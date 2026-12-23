import type { UiLocale } from './i18n-core.ts';
export { en, getUiLocale, mapLocale, pt, setUiLocale, subscribeUiLocale, t, zh } from './i18n-core.ts';
export type { UiLocale } from './i18n-core.ts';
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
/** Keep detailed host diagnostics intact when there is no known channel state. */
export declare function channelLabel(state: string): string;
