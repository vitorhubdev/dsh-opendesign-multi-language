/* Model names and limits wrap independently. The editor occupies the full row. */
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client'
import { catalogRowsOf, parseCatalog } from '../catalog.ts'
import type { CatalogModel } from '../catalog.ts'
import type { OpenDesignConfig } from '../config-contract.ts'
import {
  GENERIC_DEFAULTS,
  MAX_CONTEXT_WINDOW,
  MAX_MAX_TOKENS,
  MIN_CONTEXT_WINDOW,
  MIN_MAX_TOKENS,
  MODEL_DEFAULTS,
  isModelEnabled,
  parseEnabledModels,
  parseModelParams,
} from '../model-params.ts'
import type { ModelParamOverride } from '../model-params.ts'
import { usableInputTokens } from '../output-budget.ts'
import { Button, Card, Field, Input } from './ui/primitives.tsx'
import { Switch } from './controls.tsx'
import { fetchAllOnlineModelSpecs, fetchOnlineModelSpecs } from './model-lookup.ts'
import { t, useUiLocale } from './i18n.ts'
import styles from './ModelsCard.module.css'

/** Compact token count, e.g. 1048000 → 1.05M. */
function tokens(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`
  if (value >= 1_000) return `${Math.round(value / 1_000)}k`
  return String(value)
}

/** Infer the model vendor/company from its id for compact filter chips. */
export function vendorOf(modelId: string): string {
  const id = modelId.toLowerCase()
  if (id.startsWith('claude') || id.includes('anthropic')) return 'Anthropic'
  if (id.startsWith('deepseek')) return 'DeepSeek'
  if (id.startsWith('glm') || id.includes('zhipu') || id.startsWith('z-ai')) return 'Zhipu'
  if (id.startsWith('gpt') || id.startsWith('o1') || id.startsWith('o3') || id.startsWith('o4')) return 'OpenAI'
  if (id.startsWith('kimi') || id.includes('moonshot')) return 'Moonshot'
  if (id.startsWith('minimax')) return 'MiniMax'
  if (id.startsWith('mimo') || id.includes('xiaomi')) return 'Xiaomi'
  if (id.startsWith('qwen')) return 'Alibaba'
  if (id.startsWith('gemini')) return 'Google'
  if (id.startsWith('hy') || id.startsWith('hunyuan')) return 'Tencent'
  if (id.startsWith('muse') || id.startsWith('llama')) return 'Meta'
  if (id.startsWith('grok')) return 'xAI'
  if (id.startsWith('mistral')) return 'Mistral'
  return 'Other'
}

interface ModelRowProps {
  readonly model: CatalogModel
  readonly on: boolean
  readonly override: ModelParamOverride | undefined
  readonly isEditing: boolean
  readonly editable: boolean
  readonly draftContext: string
  readonly draftMax: string
  readonly lookingUp: boolean
  readonly rowFeedback?: { readonly tone: 'error' | 'ok'; readonly text: string } | undefined
  readonly onToggle: (id: string) => void
  readonly onEditStart: (id: string) => void
  readonly onCancelEdit: () => void
  readonly onDraftContext: (next: string) => void
  readonly onDraftMax: (next: string) => void
  readonly onLookup: (id: string) => void
  readonly onSave: (id: string) => void
}

const ModelRow = memo(function ModelRow({
  model,
  on,
  override,
  isEditing,
  editable,
  draftContext,
  draftMax,
  lookingUp,
  rowFeedback,
  onToggle,
  onEditStart,
  onCancelEdit,
  onDraftContext,
  onDraftMax,
  onLookup,
  onSave,
}: ModelRowProps): ReactElement {
  useUiLocale()
  const base = MODEL_DEFAULTS[model.id]
  const undocumented = base === undefined && override === undefined
  const effective = base ?? GENERIC_DEFAULTS
  const context = override?.contextWindow ?? effective.contextWindow
  const max = override?.maxTokens ?? effective.maxTokens

  const ctxText = context === undefined ? t('未知') : tokens(context)
  const maxText = max === undefined ? t('未知') : tokens(max)
  const usableText = context !== undefined && max !== undefined ? tokens(usableInputTokens(context, max)) : undefined

  return (
    <div className={on ? styles.model : `${styles.model} ${styles.modelOff}`}>
      {/* Line 1: switch + model display name (dedicated flex row, no other content) */}
      <div className={styles.rowHead}>
        <span className={styles.switchSlot}>
          <Switch
            checked={on}
            disabled={!editable}
            onChange={() => { onToggle(model.id) }}
            label={on ? t('在模型列表中停用 {model}', { model: model.name }) : t('在模型列表中启用 {model}', { model: model.name })}
          />
        </span>
        <span className={styles.modelName} title={model.name}>{model.name}</span>
        {override !== undefined && <span className={styles.editedBadge}>{t('（已改）')}</span>}
      </div>

      {/* Line 2: model id and token limits */}
      <div className={styles.rowFoot}>
        <span className={styles.modelId} title={model.id}>{model.id}</span>
        {model.imageGeneration !== true && (
          <span className={styles.specs}>
            {t('上下文 {value}', { value: ctxText })}
            {usableText !== undefined && t('（可用输入 {value}）', { value: usableText })}
            {' · '}<span className={styles.output}>{t('输出 {value}', { value: maxText })}</span>
          </span>
        )}
        {undocumented && <span className={styles.generic}>{t('参数未收录')}</span>}
      </div>
      {model.imageGeneration !== true && (
        <span className={styles.actionSlot}>
          {undocumented && editable && !isEditing && (
            <Button
              size="sm"
              disabled={lookingUp}
              onClick={() => { onLookup(model.id) }}
            >
              {lookingUp ? t('查询中…') : t('在线获取')}
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            disabled={!editable}
            onClick={() => {
              if (isEditing) {
                onCancelEdit()
                return
              }
              onEditStart(model.id)
            }}
          >
            {isEditing ? t('取消') : t('改参数')}
          </Button>
        </span>
      )}

      {model.imageGeneration !== true && undocumented && (
        <p className={styles.hint}>
          {t('插件未收录该模型的官方规格，上面是通用默认值（上下文 1M、输出 128K、全部思考档位）。请按厂商文档核对后点「改参数」修改；改过的值不再显示此提示。')}
        </p>
      )}

      {rowFeedback !== undefined && (
        <p className={rowFeedback.tone === 'error' ? styles.rowError : styles.rowNotice} role={rowFeedback.tone === 'error' ? 'alert' : 'status'}>
          {rowFeedback.text}
        </p>
      )}

      {model.imageGeneration !== true && isEditing && (
        <div className={styles.editor}>
          <div className={styles.editorRow}>
            <Field label={t('上下文窗口')}>
              <Input
                type="number"
                value={draftContext}
                placeholder={String(effective.contextWindow)}
                onChange={onDraftContext}
              />
            </Field>
            <Field label={t('输出上限 max_tokens')}>
              <Input
                type="number"
                value={draftMax}
                placeholder={String(effective.maxTokens)}
                onChange={onDraftMax}
              />
            </Field>
          </div>
          <div className={styles.editorFoot}>
            <Button variant="primary" size="sm" onClick={() => { onSave(model.id) }}>{t('保存')}</Button>
            <Button size="sm" disabled={lookingUp} onClick={() => { onLookup(model.id) }}>
              {lookingUp ? t('查询中…') : t('在线获取')}
            </Button>
            <span className={styles.cap}>{t('两项都留空 = 恢复官方值')}</span>
          </div>
        </div>
      )}
    </div>
  )
})

/**
 * Render the model list with editable parameters.
 */
export function ModelsCard({ form, config, editable }: {
  readonly form: ConfigForm<OpenDesignConfig>
  readonly config: OpenDesignConfig | undefined
  readonly editable: boolean
}): ReactElement {
  useUiLocale()
  const overrides = useMemo(() => parseModelParams(config?.modelParamsJson), [config?.modelParamsJson])
  // Track the latest overrides synchronously so rapid back-to-back mutations
  // never clobber a previous row before the host pushes the new config snapshot.
  const latestOverridesRef = useRef<Record<string, ModelParamOverride>>(overrides)
  useEffect(() => {
    latestOverridesRef.current = { ...overrides }
  }, [overrides])
  const [rowFeedback, setRowFeedback] = useState<Readonly<Record<string, { readonly tone: 'error' | 'ok'; readonly text: string }>>>({})
  const setModelFeedback = (model: string, feedback: { readonly tone: 'error' | 'ok'; readonly text: string } | undefined): void => {
    setRowFeedback((prev) => {
      if (feedback === undefined) {
        if (!(model in prev)) return prev
        const { [model]: _drop, ...rest } = prev
        return rest
      }
      return { ...prev, [model]: feedback }
    })
  }
  const catalog = useMemo(() => parseCatalog(config?.catalogJson), [config?.catalogJson])
  const rows = useMemo(() => catalogRowsOf(catalog), [catalog])
  const stored = useMemo(() => parseEnabledModels(config?.enabledModelsJson), [config?.enabledModelsJson])
  const [pending, setPending] = useState<readonly string[] | undefined>(undefined)
  const enabled = pending ?? stored
  const [editing, setEditing] = useState<string | undefined>(undefined)
  const [draftContext, setDraftContext] = useState('')
  const [draftMax, setDraftMax] = useState('')
  const [lookingUp, setLookingUp] = useState(false)
  const [lookingUpId, setLookingUpId] = useState<string | undefined>(undefined)
  const [search, setSearch] = useState('')
  const [vendor, setVendor] = useState<string>('__all__')
  const [error, setError] = useState<string | undefined>(undefined)
  const [notice, setNotice] = useState<string | undefined>(undefined)
  const autoTriedRef = useRef<Set<string>>(new Set())

  const vendorCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const row of rows) {
      const name = vendorOf(row.id)
      counts.set(name, (counts.get(name) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => {
      if (a[0] === 'Other') return 1
      if (b[0] === 'Other') return -1
      return a[0].localeCompare(b[0])
    })
  }, [rows])

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((row) => {
      if (vendor !== '__all__' && vendorOf(row.id) !== vendor) return false
      if (q.length === 0) return true
      return row.id.toLowerCase().includes(q) || row.name.toLowerCase().includes(q) || vendorOf(row.id).toLowerCase().includes(q)
    })
  }, [rows, search, vendor])

  const undocumentedIds = useMemo(
    () => rows
      .filter((row) => row.imageGeneration !== true && MODEL_DEFAULTS[row.id] === undefined && overrides[row.id] === undefined)
      .map((row) => row.id),
    [rows, overrides],
  )

  // Automatically fetch specs for newly discovered undocumented models once per
  // session using the broader fallback lookup (models.dev + OpenRouter).
  useEffect(() => {
    if (!editable || undocumentedIds.length === 0) return
    const pendingIds = undocumentedIds.filter((id) => !autoTriedRef.current.has(id))
    if (pendingIds.length === 0) return
    for (const id of pendingIds) autoTriedRef.current.add(id)
    let cancelled = false
    setLookingUp(true)
    setLookingUpId('__all__')
    void fetchAllOnlineModelSpecs(pendingIds)
      .then((found) => {
        if (cancelled) return
        const entries = Object.entries(found)
        if (entries.length === 0) return
        const next: Record<string, ModelParamOverride> = { ...latestOverridesRef.current }
        for (const [id, spec] of entries) {
          if (next[id] !== undefined) continue
          next[id] = {
            contextWindow: spec.contextWindow,
            ...(spec.maxTokens !== undefined ? { maxTokens: spec.maxTokens } : {}),
          }
        }
        latestOverridesRef.current = next
        return form.mutate([{ op: 'set', path: ['modelParamsJson'], value: JSON.stringify(next) }])
          .then((accepted) => {
            if (cancelled || accepted === false) return
            setNotice(t('已在线更新 {updated} / {total} 个未收录模型', {
              updated: entries.length,
              total: pendingIds.length,
            }))
          })
      })
      .catch(() => { /* Keep auto-fetch silent; user can still retry manually. */ })
      .finally(() => {
        if (!cancelled) {
          setLookingUp(false)
          setLookingUpId(undefined)
        }
      })
    return () => { cancelled = true }
  }, [editable, undocumentedIds, form])

  const toggle = (model: string): void => {
    setError(undefined)
    setNotice(undefined)
    const current = enabled.length === 0 ? rows.map((row) => row.id) : [...enabled]
    const next = current.includes(model) ? current.filter((id) => id !== model) : [...current, model]
    const allOn = next.length === rows.length
    setPending(next)
    void form.mutate([{ op: 'set', path: ['enabledModelsJson'], value: allOn ? '' : JSON.stringify(next) }])
      .then((accepted) => {
        setPending(undefined)
        if (accepted === false) {
          setError(t('宿主拒绝了这次修改'))
          return
        }
        setNotice(next.includes(model) ? t('已启用 {model}', { model }) : t('已停用 {model}', { model }))
      })
      .catch((reason: unknown) => {
        setPending(undefined)
        setError(String(reason))
      })
  }

  const startEdit = (model: string): void => {
    const base = MODEL_DEFAULTS[model] ?? GENERIC_DEFAULTS
    const override = overrides[model]
    setDraftContext(String(override?.contextWindow ?? base.contextWindow))
    setDraftMax(String(override?.maxTokens ?? base.maxTokens))
    setError(undefined)
    setNotice(undefined)
    setEditing(model)
  }

  const cancelEdit = (): void => { setEditing(undefined) }

  const lookup = (model: string): void => {
    setError(undefined)
    setNotice(undefined)
    setModelFeedback(model, undefined)
    setLookingUp(true)
    setLookingUpId(model)
    void fetchOnlineModelSpecs(model)
      .then((result) => {
        if (result === undefined) {
          const message = t('未在 models.dev 或 OpenRouter 找到 {model} 的规格', { model })
          setError(message)
          setModelFeedback(model, { tone: 'error', text: message })
          return
        }
        // When invoked inside the open editor, populate draft fields so the user can review.
        if (editing === model) {
          setDraftContext(String(result.contextWindow))
          if (result.maxTokens !== undefined) setDraftMax(String(result.maxTokens))
          const message = t('已从 {source}（{matched}）获取规格，核对后点「保存」', {
            source: result.source,
            matched: result.matchedId,
          })
          setNotice(message)
          setModelFeedback(model, { tone: 'ok', text: message })
          return
        }
        // 1-click mode directly from the row: save immediately so the warning clears right away.
        const entry: ModelParamOverride = {
          contextWindow: result.contextWindow,
          ...(result.maxTokens !== undefined ? { maxTokens: result.maxTokens } : {}),
        }
        const next = { ...latestOverridesRef.current, [model]: entry }
        latestOverridesRef.current = next
        return form.mutate([{ op: 'set', path: ['modelParamsJson'], value: JSON.stringify(next) }])
          .then((accepted) => {
            if (accepted === false) {
              const message = t('宿主拒绝了这次修改')
              setError(message)
              setModelFeedback(model, { tone: 'error', text: message })
              return
            }
            const message = t('已从 {source}（{matched}）更新 {model}', {
              source: result.source,
              matched: result.matchedId,
              model,
            })
            setNotice(message)
            setModelFeedback(model, { tone: 'ok', text: message })
          })
      })
      .catch((reason: unknown) => {
        const message = String(reason)
        setError(message)
        setModelFeedback(model, { tone: 'error', text: message })
      })
      .finally(() => {
        setLookingUp(false)
        setLookingUpId(undefined)
      })
  }

  const lookupAllUndocumented = (): void => {
    if (undocumentedIds.length === 0) return
    setError(undefined)
    setNotice(undefined)
    setLookingUp(true)
    setLookingUpId('__all__')
    void fetchAllOnlineModelSpecs(undocumentedIds)
      .then((found) => {
        const entries = Object.entries(found)
        if (entries.length === 0) {
          setError(t('未在 models.dev 或 OpenRouter 找到未收录模型的规格'))
          return
        }
        const next: Record<string, ModelParamOverride> = { ...latestOverridesRef.current }
        for (const [id, spec] of entries) {
          next[id] = {
            contextWindow: spec.contextWindow,
            ...(spec.maxTokens !== undefined ? { maxTokens: spec.maxTokens } : {}),
          }
        }
        latestOverridesRef.current = next
        return form.mutate([{ op: 'set', path: ['modelParamsJson'], value: JSON.stringify(next) }])
          .then((accepted) => {
            if (accepted === false) {
              setError(t('宿主拒绝了这次修改'))
              return
            }
            setNotice(t('已在线更新 {updated} / {total} 个未收录模型', {
              updated: entries.length,
              total: undocumentedIds.length,
            }))
          })
      })
      .catch((reason: unknown) => { setError(String(reason)) })
      .finally(() => {
        setLookingUp(false)
        setLookingUpId(undefined)
      })
  }

  const save = (model: string): void => {
    setError(undefined)
    setNotice(undefined)
    const context = draftContext.trim()
    const max = draftMax.trim()
    const entry: { contextWindow?: number, maxTokens?: number } = {}
    if (context.length > 0) {
      const parsed = Number(context)
      if (!Number.isInteger(parsed) || parsed < MIN_CONTEXT_WINDOW || parsed > MAX_CONTEXT_WINDOW) {
        setError(t('上下文窗口需为 {min}–{max} 之间的整数', { min: MIN_CONTEXT_WINDOW, max: MAX_CONTEXT_WINDOW }))
        return
      }
      entry.contextWindow = parsed
    }
    if (max.length > 0) {
      const parsed = Number(max)
      if (!Number.isInteger(parsed) || parsed < MIN_MAX_TOKENS || parsed > MAX_MAX_TOKENS) {
        setError(t('输出上限需为 {min}–{max} 之间的整数', { min: MIN_MAX_TOKENS, max: MAX_MAX_TOKENS }))
        return
      }
      entry.maxTokens = parsed
    }
    const next = { ...latestOverridesRef.current }
    if (entry.contextWindow === undefined && entry.maxTokens === undefined) delete next[model]
    else next[model] = entry
    latestOverridesRef.current = next
    void form.mutate([{ op: 'set', path: ['modelParamsJson'], value: JSON.stringify(next) }])
      .then((accepted) => {
        if (accepted === false) {
          setError(t('宿主拒绝了这次修改'))
          return
        }
        setEditing(undefined)
        setNotice(entry.contextWindow === undefined && entry.maxTokens === undefined
          ? t('已恢复 {model} 的官方参数', { model })
          : t('已保存 {model} 的参数', { model }))
      })
      .catch((reason: unknown) => { setError(String(reason)) })
  }

  return (
    <Card
      title={t('可用模型')}
      actions={(
        <span className={styles.headerActions}>
          {undocumentedIds.length > 0 && editable && (
            <Button size="sm" disabled={lookingUp} onClick={lookupAllUndocumented}>
              {lookingUpId === '__all__'
                ? t('查询中…')
                : t('自动补全 ({count})', { count: undocumentedIds.length })}
            </Button>
          )}
          <span className={styles.cap}>{rows.length === 1 ? t('1 个') : t('{count} 个', { count: rows.length })}</span>
        </span>
      )}
      description={(
        <>
          <span>{t('关闭后该模型不再出现在会话的模型选择器里，但仍可用 API 直接调用。参数默认值取自各厂商公布的模型规格，留空即沿用。')}</span>
          <span>{t('可用输入 = 上下文 − min(输出上限, 上下文/4)。网关按「输入 + max_tokens ≤ 上下文」判超限，而会话界面只量输入，把这个差额算进去才不会在长对话里突然被拒。')}</span>
        </>
      )}
    >
      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <Input
            type="search"
            value={search}
            onChange={setSearch}
            placeholder={t('搜索模型名称或 ID…')}
          />
        </div>
        <div className={styles.vendorChips} role="tablist" aria-label={t('按厂商筛选')}>
          <button
            type="button"
            role="tab"
            aria-selected={vendor === '__all__'}
            className={vendor === '__all__' ? styles.vendorChipActive : styles.vendorChip}
            onClick={() => { setVendor('__all__') }}
          >
            {t('全部')} <span className={styles.vendorCount}>{rows.length}</span>
          </button>
          {vendorCounts.map(([name, count]) => {
            const label = name === 'Other' ? t('其他') : name
            const active = vendor === name
            return (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={active}
                className={active ? styles.vendorChipActive : styles.vendorChip}
                onClick={() => { setVendor(active ? '__all__' : name) }}
              >
                {label} <span className={styles.vendorCount}>{count}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className={styles.list}>
        {filteredRows.length === 0 ? (
          <div className={styles.empty}>
            <span>{t('没有匹配的模型')}</span>
            <Button size="sm" variant="outline" onClick={() => { setSearch(''); setVendor('__all__') }}>
              {t('清除筛选')}
            </Button>
          </div>
        ) : (
          filteredRows.map((model) => (
            <ModelRow
              key={model.id}
              model={model}
              on={isModelEnabled(model.id, enabled)}
              override={overrides[model.id]}
              isEditing={editing === model.id}
              editable={editable}
              draftContext={editing === model.id ? draftContext : ''}
              draftMax={editing === model.id ? draftMax : ''}
              lookingUp={lookingUp && (lookingUpId === model.id || lookingUpId === '__all__')}
              rowFeedback={rowFeedback[model.id]}
              onToggle={toggle}
              onEditStart={startEdit}
              onCancelEdit={cancelEdit}
              onDraftContext={setDraftContext}
              onDraftMax={setDraftMax}
              onLookup={lookup}
              onSave={save}
            />
          ))
        )}
      </div>

      {error !== undefined && <p className={styles.error} role="alert">{error}</p>}
      {notice !== undefined && <p className={styles.notice} role="status">{notice}</p>}
    </Card>
  )
}
