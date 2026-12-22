/**
 * Host-side messages for the OpenDesign Go plugin.
 *
 * The Chinese source strings double as dictionary keys: `zh` renders the key
 * unchanged, while `en` and `pt` (Brazilian Portuguese) carry the translations.
 * Unlike the page, the host has no locale service of its own; the plugin reads
 * the host language preference from the settings service's `locale` row and
 * registers it as a reader. `hostT` consults that reader on every call, so a
 * language switch applies without restarting the host. Without a preference the
 * original Chinese copy is kept, matching existing snapshots and zh users.
 *
 * @module dsh-opendesign-multi-language/host-i18n
 */
/** Languages the host messages ship copy for. */
export type HostLocale = 'zh' | 'en' | 'pt';
/** English dictionary. Keys are the Chinese source strings. */
export declare const en: Record<string, string>;
/** Brazilian Portuguese dictionary. Keys are the Chinese source strings. */
export declare const pt: Record<string, string>;
/** Chinese renders the source keys unchanged (with placeholders filled). */
export declare const zh: Record<string, string>;
/** A reader returning the host's current language preference, if any. */
export type LocaleReader = () => string | undefined | null;
/**
 * Map a host locale tag to the shipped host copy.
 * @param tag - BCP 47-style language tag, e.g. `zh`, `zh-CN`, `pt`, `pt-BR`, `en`.
 * @returns the matching dictionary id; anything unsupported falls back to English.
 */
export declare function mapHostLocale(tag: string | undefined | null): HostLocale;
/**
 * Register the live reader for the host language preference.
 *
 * The reader is called on every `hostT` lookup, so a changed preference takes
 * effect without a restart. Passing `undefined` removes it and returns the host
 * to the default language (or to the explicit locale, when one was set).
 * @param reader - returns the preference tag, or undefined when there is none.
 */
export declare function setLocaleReader(reader?: LocaleReader): void;
/**
 * Set an explicit host locale, used when no live reader answers.
 * @param locale - `zh`, `en`, `pt`, or another tag mapped by {@link mapHostLocale}.
 */
export declare function setHostLocale(locale: HostLocale | string | undefined): void;
/** The language host messages are currently rendered in. */
export declare function getHostLocale(): HostLocale;
/**
 * Translate a host source string (the Chinese copy) into the active language.
 * @param key - Chinese source string, with `{name}` placeholders where dynamic.
 * @param params - values for the placeholders.
 * @returns the translated text, falling back to the key itself.
 */
export declare function hostT(key: string, params?: Record<string, string | number>): string;
