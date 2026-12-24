/**
 * Account management card.
 *
 * Accounts are ordered and the first one is what every request uses, so
 * "select" is expressed as "move to front" rather than a separate field — there
 * is no second place for the selection to disagree with the list.
 *
 * Keys are entered here but never shown again: the field sends a command to the
 * host, which stores the value in the credentials service and keeps only a
 * reference in the config. Nothing in this card can read a stored key back.
 *
 * @module dsh-opendesign-go/client/AccountsCard
 */
import { useState } from 'react'
import type { ReactElement } from 'react'
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client'
import { MAX_ACCOUNTS, accountsOf } from '../accounts.ts'
import type { OpenDesignAccount } from '../config-contract.ts'
import type { OpenDesignConfig } from '../config-contract.ts'
import type { AccountTotals, UsageReport } from '../usage-ledger.ts'
import type { UsageSnapshot } from '../usage-contract.ts'
import { barColor, compactWindowLabel, resetCountdown } from './usage-format.ts'
import type { ChannelState, ExecuteAccountCommand } from './accounts-controller.ts'
import { Badge, Button, Card, Field, Input, cx } from './ui/primitives.tsx'
import styles from './AccountsCard.module.css'
import { channelLabel, t, useUiLocale } from './i18n.ts'

/** Format a token count compactly. */
function formatTokens(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}k`
  return String(count)
}

/** Format a dollar amount with extra precision below a cent. */
function formatMoney(usd: number): string {
  return usd >= 0.01 ? `$${usd.toFixed(2)}` : `$${usd.toFixed(4)}`
}

/** Turn one command outcome into what the card says. */
function outcomeMessage(result: 'applied' | 'rejected' | 'unknown'): string | undefined {
  if (result === 'applied') return undefined
  if (result === 'rejected') return t('宿主拒绝了这次修改，请检查填写内容')
  return t('未能确认写入结果：通道可能未就绪，请刷新后核对账号列表')
}

/**
 * Render the account card.
 * @param props - config form, current accounts, command executor, and optional usage report.
 * @returns the card.
 */
export function AccountsCard({ form, config, editable, execute, channelState, report, activeQuota, accountQuotas, onRefreshQuota, refreshingQuota }: {
  readonly form: ConfigForm<OpenDesignConfig>
  readonly config: OpenDesignConfig | undefined
  readonly editable: boolean
  /** Sends an account command to the host, which owns credential storage. */
  readonly execute: ExecuteAccountCommand
  /** Reads which step the command channel reached, for diagnostics. */
  readonly channelState: ChannelState
  /** Trailing-window usage report, used to show per-key consumption inline. */
  readonly report?: UsageReport | undefined
  /** Active account's quota reading (from `vela` or global console session). */
  readonly activeQuota?: UsageSnapshot | undefined
  /** Per-account quota readings keyed by `apiKeyEnv`. */
  readonly accountQuotas?: Readonly<Record<string, UsageSnapshot>> | undefined
  /** Trigger an immediate quota refresh for active and per-account sources. */
  readonly onRefreshQuota?: (() => void) | undefined
  /** Whether a quota refresh is currently in flight. */
  readonly refreshingQuota?: boolean
}): ReactElement {
  useUiLocale()
  const [adding, setAdding] = useState(false)
  const [replacing, setReplacing] = useState<string | undefined>(undefined)
  const [renaming, setRenaming] = useState<string | undefined>(undefined)
  const [configuringQuota, setConfiguringQuota] = useState<string | undefined>(undefined)
  const [draftName, setDraftName] = useState('')
  const [draftRename, setDraftRename] = useState('')
  const [draftKey, setDraftKey] = useState('')
  const [draftWorkspace, setDraftWorkspace] = useState('')
  const [draftQuotaWorkspace, setDraftQuotaWorkspace] = useState('')
  const [draftQuotaSession, setDraftQuotaSession] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | undefined>(undefined)
  const [notice, setNotice] = useState<string | undefined>(undefined)

  const accounts = accountsOf({
    apiKeyEnv: config?.apiKeyEnv ?? '',
    accounts: config?.accounts ?? null,
  })
  const atCap = accounts.length >= MAX_ACCOUNTS
  const usageByRef = new Map<string, AccountTotals>(
    (report?.accounts ?? []).map((row) => [row.accountRef, row]),
  )

  /**
   * Run one command and surface its outcome.
   * @param command - the command to send.
   * @param onApplied - runs only when the host confirmed the write.
   */
  const run = (command: Parameters<ExecuteAccountCommand>[0], onApplied?: () => void): void => {
    setError(undefined)
    setNotice(undefined)
    setBusy(true)
    void execute(command)
      .then((result) => {
        const message = outcomeMessage(result)
        if (message === undefined) {
          onApplied?.()
          return
        }
        // Name the stage the channel reached: "未就绪" alone cannot distinguish a
        // failed mount from a namespace that never appeared.
        setError(result === 'unknown' ? t('{message}（通道状态：{state}）', { message, state: channelLabel(channelState()) }) : message)
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : String(reason))
      })
      .finally(() => { setBusy(false) })
  }

  /**
   * Add an account and store its key.
   *
   * The host derives the credential reference, so the user never types an
   * environment-variable name.
   */
  const add = (): void => {
    const name = draftName.trim()
    const key = draftKey.trim()
    if (name.length === 0) {
      setError(t('请输入账号名称'))
      return
    }
    if (key.length === 0) {
      setError(t('请输入 API Key'))
      return
    }
    const workspace = draftWorkspace.trim()
    run({
      kind: 'add',
      // A stable id makes a retried submission idempotent on the host.
      id: crypto.randomUUID(),
      name,
      key,
      ...(workspace.length === 0 ? {} : { workspaceId: workspace }),
    }, () => {
      setDraftName('')
      setDraftKey('')
      setDraftWorkspace('')
      setAdding(false)
      setNotice(t('已添加账号，请确认已保存'))
    })
  }

  /**
   * Rename one existing account.
   * @param ref - the account's credential reference.
   */
  const rename = (ref: string): void => {
    const name = draftRename.trim()
    if (name.length === 0) {
      setError(t('请输入账号名称'))
      return
    }
    run({ kind: 'rename', ref, name }, () => {
      setDraftRename('')
      setRenaming(undefined)
      setNotice(t('已更新名称'))
    })
  }

  /**
   * Store a new key for one existing account.
   * @param ref - the account's credential reference.
   */
  const replaceKey = (ref: string): void => {
    const key = draftKey.trim()
    if (key.length === 0) {
      setError(t('请输入新的 API Key'))
      return
    }
    run({ kind: 'replace-key', ref, key }, () => {
      setDraftKey('')
      setReplacing(undefined)
      setNotice(t('已更新 Key'))
    })
  }

  /**
   * Save optional console quota credentials for one account.
   * @param ref - the account's credential reference.
   */
  const saveQuota = (ref: string): void => {
    const workspaceId = draftQuotaWorkspace.trim()
    const session = draftQuotaSession.trim()
    run({
      kind: 'set-quota',
      ref,
      workspaceId,
      ...(session.length === 0 ? {} : { session }),
    }, () => {
      setDraftQuotaSession('')
      setConfiguringQuota(undefined)
      setNotice(t('已保存额度配置'))
    })
  }

  const checkQuota = (): void => {
    setError(undefined)
    setNotice(undefined)
    if (onRefreshQuota === undefined) return
    const hasGlobal = config?.useVelaCredential === true
      || ((config?.sessionRef?.length ?? 0) > 0 && (config?.workspaceId?.length ?? 0) > 0)
    const hasPerAccount = accounts.some(
      (account) => (account.workspaceId?.length ?? 0) > 0
        && ((account.sessionRef?.length ?? 0) > 0 || (config?.sessionRef?.length ?? 0) > 0),
    )
    if (!hasGlobal && !hasPerAccount) {
      setNotice(t('先点账号上的「额度配置」填写 workspaceId 和会话 Token，或开启本机 OpenDesign 登录凭证。'))
      return
    }
    onRefreshQuota()
    setNotice(t('正在查询各账号的 5h/7d 额度…'))
  }

  /**
   * Drop one account. The last account cannot be removed, because the plugin
   * would then have no credential to resolve at all.
   * @param ref - credential reference of the account to remove.
   */
  const remove = (ref: string): void => {
    run({ kind: 'remove', ref })
  }

  /**
   * Make one account active. Reordering is the selection.
   * @param ref - credential reference to promote.
   */
  const select = (ref: string): void => {
    run({ kind: 'select', ref })
  }

  return (
    <Card
      title={t('账号')}
      description={t('每个账号是一份独立的 OpenDesign 订阅。同一工作空间内的多个 Key 共享同一份额度，因此多账号的意义是「多买几份 Go」，而不是「一个订阅拆成几把钥匙」。')}
      actions={(
        <span className={styles.accountEnv}>
          {t('{count} 个 · 当前 {name}', { count: accounts.length, name: accounts[0]?.name || accounts[0]?.apiKeyEnv || t('未配置') })}
        </span>
      )}
    >
      <div className={styles.accounts}>
        {accounts.map((account: OpenDesignAccount, index: number) => {
          const accountUsage = usageByRef.get(account.apiKeyEnv)
          const quota = accountQuotas?.[account.apiKeyEnv] ?? (index === 0 ? activeQuota : undefined)
          const isRenaming = renaming === account.apiKeyEnv
          const isReplacing = replacing === account.apiKeyEnv
          const isConfiguringQuota = configuringQuota === account.apiKeyEnv
          return (
            <div key={account.id} className={cx(styles.account, index === 0 && styles.accountActive)}>
              <div className={styles.accountTop}>
                <div className={styles.accountMain}>
                  <div className={styles.accountText}>
                    <span className={styles.accountName}>{account.name || account.apiKeyEnv}</span>
                    <span className={styles.accountEnv}>{account.apiKeyEnv}</span>
                  </div>
                  {index === 0 && <Badge tone="ok">{t('当前')}</Badge>}
                </div>
                <div className={styles.accountActions}>
                  {index !== 0 && (
                    <Button disabled={!editable || busy} onClick={() => { select(account.apiKeyEnv) }}>
                      {t('设为当前')}
                    </Button>
                  )}
                  <Button
                    disabled={!editable || busy}
                    onClick={() => {
                      if (isRenaming) {
                        setRenaming(undefined)
                        setDraftRename('')
                      } else {
                        setRenaming(account.apiKeyEnv)
                        setDraftRename(account.name || account.apiKeyEnv)
                        setReplacing(undefined)
                        setConfiguringQuota(undefined)
                        setDraftKey('')
                        setDraftQuotaSession('')
                      }
                      setError(undefined)
                    }}
                  >
                    {isRenaming ? t('取消') : t('重命名')}
                  </Button>
                  <Button
                    disabled={!editable || busy}
                    onClick={() => {
                      if (isReplacing) {
                        setReplacing(undefined)
                      } else {
                        setReplacing(account.apiKeyEnv)
                        setRenaming(undefined)
                        setConfiguringQuota(undefined)
                        setDraftRename('')
                        setDraftQuotaSession('')
                      }
                      setDraftKey('')
                      setError(undefined)
                    }}
                  >
                    {isReplacing ? t('取消') : t('更换 Key')}
                  </Button>
                  <Button
                    disabled={!editable || busy}
                    onClick={() => {
                      if (isConfiguringQuota) {
                        setConfiguringQuota(undefined)
                      } else {
                        setConfiguringQuota(account.apiKeyEnv)
                        setDraftQuotaWorkspace(account.workspaceId ?? '')
                        setRenaming(undefined)
                        setReplacing(undefined)
                        setDraftRename('')
                        setDraftKey('')
                      }
                      setDraftQuotaSession('')
                      setError(undefined)
                    }}
                  >
                    {isConfiguringQuota ? t('取消') : t('额度配置')}
                  </Button>
                  <Button variant="danger" disabled={!editable || busy} onClick={() => { remove(account.apiKeyEnv) }}>
                    {t('移除')}
                  </Button>
                </div>
              </div>
              {quota !== undefined && quota.windows.length > 0 && (
                <div className={styles.quotaBars}>
                  {quota.windows.map((window) => {
                    if (window.percentUsed === null) return null
                    const remaining = Math.max(0, Math.min(100, Math.round(100 - window.percentUsed)))
                    return (
                      <div key={window.durationSeconds} className={styles.quotaRow}>
                        <span className={styles.quotaLabel}>{compactWindowLabel(window.durationSeconds)}</span>
                        <div className={styles.quotaTrack}>
                          <div
                            className={styles.quotaFill}
                            style={{ width: `${remaining}%`, background: barColor(remaining) }}
                          />
                        </div>
                        <span className={styles.quotaPct}>{remaining}%</span>
                        <span className={styles.quotaReset}>{resetCountdown(window.resetsAt)}</span>
                      </div>
                    )
                  })}
                </div>
              )}
              {quota !== undefined && quota.windows.length === 0 && quota.error !== undefined && (account.sessionRef !== undefined || account.workspaceId !== undefined) && (
                <div className={styles.quotaError}>{quota.error}</div>
              )}
              <div className={styles.accountUsage}>
                {accountUsage !== undefined && accountUsage.calls > 0 ? (
                  <>
                    <span>
                      {accountUsage.calls === 1
                        ? t('1 次请求 · 估算 {cost}', { cost: formatMoney(accountUsage.costUsd) })
                        : t('{count} 次请求 · 估算 {cost}', { count: accountUsage.calls, cost: formatMoney(accountUsage.costUsd) })}
                    </span>
                    <span className={styles.usageSep}>·</span>
                    <span>{formatTokens(accountUsage.inputTokens)} / {formatTokens(accountUsage.outputTokens)}</span>
                    {accountUsage.unpricedCalls === accountUsage.calls && (
                      <>
                        <span className={styles.usageSep}>·</span>
                        <span>{t('未定价')}</span>
                      </>
                    )}
                  </>
                ) : (
                  <span>{t('暂无用量记录（近 30 天）')}</span>
                )}
              </div>
              {isRenaming && (
                <div className={styles.form}>
                  <Field label={t('新名称')}>
                    <Input value={draftRename} onChange={setDraftRename} placeholder={t('例如：主账号')} />
                  </Field>
                  <div className={styles.formActions}>
                    <Button variant="primary" disabled={busy} onClick={() => { rename(account.apiKeyEnv) }}>
                      {t('保存名称')}
                    </Button>
                  </div>
                </div>
              )}
              {isReplacing && (
                <div className={styles.form}>
                  <Field label={t('新的 API Key')}>
                    <Input type="password" value={draftKey} onChange={setDraftKey} placeholder="sk-..." />
                  </Field>
                  <div className={styles.formActions}>
                    <Button variant="primary" disabled={busy} onClick={() => { replaceKey(account.apiKeyEnv) }}>
                      {t('保存 Key')}
                    </Button>
                  </div>
                </div>
              )}
              {isConfiguringQuota && (
                <div className={styles.form}>
                  <Field label={t('工作空间 ID（用于读取该账号 5h/7d 额度）')}>
                    <Input value={draftQuotaWorkspace} onChange={setDraftQuotaWorkspace} placeholder="workspaceId" />
                  </Field>
                  <Field label={t('控制台会话 Token（留空保持不变）')}>
                    <Input type="password" value={draftQuotaSession} onChange={setDraftQuotaSession} placeholder="OPENDESIGN_SESSION" />
                  </Field>
                  <p className={styles.cap}>
                    {account.sessionRef !== undefined && account.sessionRef.length > 0
                      ? t('已保存独立会话凭据（引用：{ref}）。Token 仅存放在宿主凭据服务中。', { ref: account.sessionRef })
                      : t('未配置独立会话凭据；填写后会保存到宿主凭据服务并自动查询该账号的 5h/7d 额度。')}
                  </p>
                  <div className={styles.formActions}>
                    <Button variant="primary" disabled={busy} onClick={() => { saveQuota(account.apiKeyEnv) }}>
                      {t('保存额度配置')}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {adding ? (
        <div className={styles.form}>
          <Field label={t('账号名称')}>
            <Input value={draftName} onChange={setDraftName} placeholder={t('例如：主账号')} />
          </Field>
          <Field label={t('API 密钥')}>
            <Input type="password" value={draftKey} onChange={setDraftKey} placeholder="sk-..." />
          </Field>
          <Field label={t('工作空间 ID（可选，仅用于以后读取额度）')}>
            <Input value={draftWorkspace} onChange={setDraftWorkspace} placeholder="workspaceId" />
          </Field>
          <p className={styles.cap}>{t('Key 由宿主凭据服务保存，页面不会回显已保存的密钥；引用名由插件自动分配。')}</p>
          <div className={styles.formActions}>
            <Button variant="primary" disabled={busy} onClick={add}>
              {busy ? t('保存中…') : t('确认')}
            </Button>
            <Button onClick={() => { setAdding(false); setDraftKey(''); setError(undefined) }}>
              {t('取消')}
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <div className={styles.footerActions}>
            <Button variant="outline" disabled={!editable || atCap} onClick={() => { setAdding(true); setNotice(undefined) }}>
              {t('添加账号')}
            </Button>
            {onRefreshQuota !== undefined && (
              <Button variant="outline" disabled={!editable || refreshingQuota === true} onClick={checkQuota}>
                {refreshingQuota === true ? t('查询额度中…') : t('检查额度')}
              </Button>
            )}
          </div>
          {atCap && <p className={styles.cap}>{t('已达 {max} 个账号上限', { max: MAX_ACCOUNTS })}</p>}
        </div>
      )}

      {error !== undefined && <p className={styles.error}>{error}</p>}
      {notice !== undefined && <p className={styles.notice}>{notice}</p>}
    </Card>
  )
}
