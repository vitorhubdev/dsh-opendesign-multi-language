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
export type HostLocale = 'zh' | 'en' | 'pt'

/** Placeholder interpolation: `{name}` is replaced from `params`. */
function interpolate(template: string, params?: Record<string, string | number>): string {
  if (params === undefined) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    (Object.hasOwn(params, name) ? String(params[name]) : match))
}

/** English dictionary. Keys are the Chinese source strings. */
export const en: Record<string, string> = {
  // ── accounts ───────────────────────────────────────────────────────────
  '账号 id 无效': 'Invalid account id',
  '账号 id 与 legacy 标记不一致': 'Account id does not match the legacy marker',
  '账号名称过长': 'Account name is too long',
  '账号名称不能为空': 'Account name cannot be empty',
  '账号凭据引用名无效：{ref}': 'Invalid account credential reference name: {ref}',
  '工作空间 ID 不能为空字符串': 'Workspace ID cannot be an empty string',
  '账号列表格式无效': 'Invalid account list format',
  '最多支持 {max} 个账号': 'At most {max} accounts are supported',
  '账号 id 重复：{id}': 'Duplicate account id: {id}',
  '凭据引用名重复：{ref}': 'Duplicate credential reference name: {ref}',
  '已达 {max} 个账号上限，当前选中的账号必须在列表中':
    'Reached the limit of {max} accounts; the currently selected account must be in the list',

  // ── account-command ────────────────────────────────────────────────────
  '账号命令格式无效': 'Invalid account command format',
  '账号名称无效': 'Invalid account name',
  '缺少 API Key': 'Missing API Key',
  '工作空间 ID 无效': 'Invalid workspace ID',
  '账号引用无效': 'Invalid account reference',
  '自动切换取值无效': 'Invalid auto-switch value',
  '未知的账号命令': 'Unknown account command',
  '账号命令结果无效': 'Invalid account command result',

  // ── model-params ───────────────────────────────────────────────────────
  '关闭': 'Off',
  '最低': 'Minimal',
  '低': 'Low',
  '中': 'Medium',
  '高': 'High',
  '较高': 'Extra high',
  '极高': 'Ultra',
  '最高': 'Max',

  // ── usage-contract ─────────────────────────────────────────────────────
  '额度读取失败': 'Failed to read quota',

  // ── vela-billing ───────────────────────────────────────────────────────
  '未能从 vela 取得工作空间 ID。请确认已在 OpenDesign 桌面端登录；也可在下方手动填写工作空间 ID 覆盖自动探测。':
    'Could not get the workspace ID from vela. Make sure you are signed in to the OpenDesign desktop app; you can also enter the workspace ID manually below to override automatic detection.',
  'vela 未返回套餐信息': 'vela returned no plan information',
  'vela 未返回任何额度窗口': 'vela returned no quota windows',

  // ── index ──────────────────────────────────────────────────────────────
  '未找到 vela 命令行。（home={home} LOCALAPPDATA={localAppData}）安装并登录 OpenDesign 桌面端后即可自动读取。':
    'vela command line not found. (home={home} LOCALAPPDATA={localAppData}) Install and sign in to the OpenDesign desktop app to read it automatically.',
  '未能读取网关模型目录，正在显示内置的 Go 套餐列表':
    'Could not read the gateway model catalog; showing the built-in Go plan list',
}

/** Brazilian Portuguese dictionary. Keys are the Chinese source strings. */
export const pt: Record<string, string> = {
  // ── accounts ───────────────────────────────────────────────────────────
  '账号 id 无效': 'ID da conta inválido',
  '账号 id 与 legacy 标记不一致': 'ID da conta não corresponde à marcação legacy',
  '账号名称过长': 'Nome da conta é longo demais',
  '账号名称不能为空': 'O nome da conta não pode ficar vazio',
  '账号凭据引用名无效：{ref}': 'Nome de referência da credencial da conta inválido: {ref}',
  '工作空间 ID 不能为空字符串': 'O ID do workspace não pode ser uma string vazia',
  '账号列表格式无效': 'Formato da lista de contas inválido',
  '最多支持 {max} 个账号': 'No máximo {max} contas são suportadas',
  '账号 id 重复：{id}': 'ID de conta duplicado: {id}',
  '凭据引用名重复：{ref}': 'Nome de referência de credencial duplicado: {ref}',
  '已达 {max} 个账号上限，当前选中的账号必须在列表中':
    'Limite de {max} contas atingido; a conta selecionada no momento precisa estar na lista',

  // ── account-command ────────────────────────────────────────────────────
  '账号命令格式无效': 'Formato do comando de conta inválido',
  '账号名称无效': 'Nome da conta inválido',
  '缺少 API Key': 'API Key ausente',
  '工作空间 ID 无效': 'ID do workspace inválido',
  '账号引用无效': 'Referência de conta inválida',
  '自动切换取值无效': 'Valor de alternância automática inválido',
  '未知的账号命令': 'Comando de conta desconhecido',
  '账号命令结果无效': 'Resultado do comando de conta inválido',

  // ── model-params ───────────────────────────────────────────────────────
  '关闭': 'Desligado',
  '最低': 'Mínimo',
  '低': 'Baixo',
  '中': 'Médio',
  '高': 'Alto',
  '较高': 'Muito alto',
  '极高': 'Ultra',
  '最高': 'Máximo',

  // ── usage-contract ─────────────────────────────────────────────────────
  '额度读取失败': 'Falha ao ler a cota',

  // ── vela-billing ───────────────────────────────────────────────────────
  '未能从 vela 取得工作空间 ID。请确认已在 OpenDesign 桌面端登录；也可在下方手动填写工作空间 ID 覆盖自动探测。':
    'Não foi possível obter o ID do workspace pelo vela. Verifique se você está conectado ao app desktop do OpenDesign; você também pode informar o ID do workspace manualmente abaixo para substituir a detecção automática.',
  'vela 未返回套餐信息': 'O vela não retornou informações do plano',
  'vela 未返回任何额度窗口': 'O vela não retornou nenhuma janela de cota',

  // ── index ──────────────────────────────────────────────────────────────
  '未找到 vela 命令行。（home={home} LOCALAPPDATA={localAppData}）安装并登录 OpenDesign 桌面端后即可自动读取。':
    'Linha de comando vela não encontrada. (home={home} LOCALAPPDATA={localAppData}) Instale e faça login no app desktop do OpenDesign para ler automaticamente.',
  '未能读取网关模型目录，正在显示内置的 Go 套餐列表':
    'Não foi possível ler o catálogo de modelos do gateway; exibindo a lista interna do plano Go',
}

/** Chinese renders the source keys unchanged (with placeholders filled). */
export const zh: Record<string, string> = Object.fromEntries(
  Object.keys(en).map((key) => [key, key]),
)

/** A reader returning the host's current language preference, if any. */
export type LocaleReader = () => string | undefined | null

let localeReader: LocaleReader | undefined
let explicitLocale: HostLocale | undefined

/**
 * Map a host locale tag to the shipped host copy.
 * @param tag - BCP 47-style language tag, e.g. `zh`, `zh-CN`, `pt`, `pt-BR`, `en`.
 * @returns the matching dictionary id; anything unsupported falls back to English.
 */
export function mapHostLocale(tag: string | undefined | null): HostLocale {
  const lower = (tag ?? '').toLowerCase()
  if (lower.startsWith('zh')) return 'zh'
  if (lower.startsWith('pt')) return 'pt'
  return 'en'
}

/**
 * Register the live reader for the host language preference.
 *
 * The reader is called on every `hostT` lookup, so a changed preference takes
 * effect without a restart. Passing `undefined` removes it and returns the host
 * to the default language (or to the explicit locale, when one was set).
 * @param reader - returns the preference tag, or undefined when there is none.
 */
export function setLocaleReader(reader?: LocaleReader): void {
  localeReader = reader
}

/**
 * Set an explicit host locale, used when no live reader answers.
 * @param locale - `zh`, `en`, `pt`, or another tag mapped by {@link mapHostLocale}.
 */
export function setHostLocale(locale: HostLocale | string | undefined): void {
  explicitLocale = locale === undefined ? undefined : mapHostLocale(locale)
}

/** The language host messages are currently rendered in. */
export function getHostLocale(): HostLocale {
  if (localeReader !== undefined) {
    try {
      const tag = localeReader()
      if (typeof tag === 'string' && tag.trim().length > 0) return mapHostLocale(tag)
    } catch {
      // A broken settings read must never break host messages; fall through.
    }
  }
  return explicitLocale ?? 'zh'
}

/**
 * Translate a host source string (the Chinese copy) into the active language.
 * @param key - Chinese source string, with `{name}` placeholders where dynamic.
 * @param params - values for the placeholders.
 * @returns the translated text, falling back to the key itself.
 */
export function hostT(key: string, params?: Record<string, string | number>): string {
  const locale = getHostLocale()
  const table = locale === 'en' ? en : locale === 'pt' ? pt : undefined
  return interpolate(table?.[key] ?? key, params)
}
