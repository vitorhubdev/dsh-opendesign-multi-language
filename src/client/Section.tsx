/**
 * The "OpenDesign Go" settings page body.
 *
 * One page covers the whole route: the enable switch and interface protocol,
 * the accounts that bill inference, the model list the Go plan grants, the quota
 * windows and their reconciliation, local usage, and the update card.
 *
 * Every reading arrives through the same config document — quota, ledger,
 * diagnostics, update notice — because the host already publishes them there.
 * Only mutations reach for a Remote namespace, and only two of them: account
 * writes (`remote.settings` / `remote.credentials`) and plugin updates
 * (`remote.pluginManager`).
 *
 * @module dsh-opendesign-multi-language/client/Section
 */
import { useMemo, useState, useEffect, useSyncExternalStore } from 'react'
import type { ReactElement } from 'react'
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client'
import { PROFILE_ENTRY_ID, PROTOCOL_IDS, PROTOCOL_LABELS } from '../config-contract.ts'
import type { OpenDesignConfig, ProtocolId } from '../config-contract.ts'
import type { UsageSnapshot } from '../usage-contract.ts'
import { parseReport, parseUsage } from '../usage-contract.ts'
import { parseRouteDiagnostics } from '../diagnostics.ts'
import { GO_DESIGN_PLAN_MODELS } from '../catalog.ts'
import { QuotaCard } from './QuotaCard.tsx'
import { BillingCard } from './BillingCard.tsx'
import { parseBaseline, parsePlanOverrides, planOf } from '../plans.ts'
import { GITHUB_OWNER, PACKAGE_NAME, parseVersionLine, versionStateOf } from '../update-check.ts'
import { relativeTime } from './usage-format.ts'
import { explainRouteProblem, modelCountOf } from './route-explanation.ts'
import { UsageCard } from './UsageCard.tsx'
import { AccountsCard } from './AccountsCard.tsx'
import { ModelsCard } from './ModelsCard.tsx'
import type { ChannelState, ExecuteAccountCommand } from './accounts-controller.ts'
import type { RunUpdate, UpdateChannelState, UpdateOutcome } from './update-controller.ts'
import { Badge, Button, Card, Row, Switch, cx } from './ui/primitives.tsx'
import tokens from './ui/tokens.module.css'
import styles from './Section.module.css'
import { channelLabel, t, useUiLocale } from './i18n.ts'

/** Props injected into the section by the registering plugin. */
export interface OpenDesignSectionInjected {
  /** Live config form bound to this plugin's profile entry. */
  readonly form: ConfigForm<OpenDesignConfig>
  /** Sends account mutations to the host, which owns credential storage. */
  readonly execute: ExecuteAccountCommand
  /** Reads which step the command channel reached, for diagnostics. */
  readonly channelState: ChannelState
  /** Updates this plugin through the npm registry. */
  readonly updateFromNpm: RunUpdate
  /** Reinstalls this plugin from its repository tag, as the fallback route. */
  readonly installFromGithub: RunUpdate
  /** Reads which step the update channel reached, for diagnostics. */
  readonly updateState: UpdateChannelState
}

/**
 * Render the settings page.
 * @param props - injected config form and optional quota reader.
 * @returns the page body.
 */
export function OpenDesignSection({
  form,
  execute,
  channelState,
  updateFromNpm,
  installFromGithub,
  updateState,
}: OpenDesignSectionInjected): ReactElement {
  useUiLocale()
  const snapshot = useSyncExternalStore(
    (listener) => form.subscribe(listener),
    () => form.getSnapshot(),
    // The same reading for a render that has no client store, so the page can
    // still be rendered to markup outside the app (tests, snapshots).
    () => form.getSnapshot(),
  )
  const value = snapshot.value
  const enabled = value?.enabled ?? true
  const editable = snapshot.status === 'ready' && snapshot.writable
  const useVela = value?.useVelaCredential ?? false
  // The host publishes each quota reading into the config document, which this
  // page already receives; parsing it here needs no second transport and keeps
  // one source of truth.
  const usage = useMemo(() => parseUsage(value?.usageJson), [value?.usageJson])
  const accountQuotas = useMemo(() => {
    const raw = value?.accountUsageJson
    if (raw === undefined || raw.length === 0) return undefined
    try {
      const parsed: unknown = JSON.parse(raw)
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined
      const out: Record<string, UsageSnapshot> = {}
      for (const [ref, entry] of Object.entries(parsed as Record<string, unknown>)) {
        const snapshot = parseUsage(JSON.stringify(entry))
        if (snapshot !== undefined) out[ref] = snapshot
      }
      return out
    } catch {
      return undefined
    }
  }, [value?.accountUsageJson])
  // Local accounting: produced by this plugin's own adapter, so it needs no
  // console session and is the primary usage surface.
  const report = useMemo(() => parseReport(value?.reportJson), [value?.reportJson])
  const routeState = useMemo(() => parseRouteDiagnostics(value?.diagnosticsJson), [value?.diagnosticsJson])
  // Plan row: the advertised allowance is a default, so an operator override
  // wins. `plan` stays undefined for a tier this build does not know, and the
  // billing card then omits that row rather than inventing a cap.
  const plan = useMemo(
    () => (usage === undefined ? undefined : planOf(usage.tier, parsePlanOverrides(value?.planOverrides))),
    [usage?.tier, value?.planOverrides],
  )
  const baseline = useMemo(() => parseBaseline(value?.alignBaselineJson), [value?.alignBaselineJson])
  // Version snapshot written by the startup check. An empty field means the
  // check has not run or its write was refused, and that reads as "unknown" —
  // never as "up to date". Telling those apart is the point of this line.
  const versionLine = useMemo(() => parseVersionLine(value?.updateJson), [value?.updateJson])
  const versionState = versionStateOf(versionLine)
  const checkedAt = versionLine.checkedAt === undefined ? undefined : Date.parse(versionLine.checkedAt)
  const checkedAgo = relativeTime(versionLine.checkedAt)
  // The check runs on every start, so a snapshot older than a day means the
  // write has not landed since: the numbers describe an earlier start, and the
  // line says so in a colour rather than leaving the reader to do the date math.
  const checkedStale = checkedAt !== undefined
    && Number.isFinite(checkedAt)
    && Date.now() - checkedAt > 86_400_000
  // Explains an empty model picker where the status line alone was not enough:
  // "未注册" states the symptom, not the cause or the fix.
  const routeProblem = explainRouteProblem(routeState)
  const modelCount = useMemo(
    () => modelCountOf(routeState, GO_DESIGN_PLAN_MODELS.length),
    [routeState],
  )

  /**
   * Ask the host for a reading now.
   *
   * The page has no direct line to the quota reader, but the host already watches
   * this configuration for changes, so writing a fresh nonce both expresses the
   * request and carries it. `refreshing` is cleared when the host reports that a
   * read finished — not on the write resolving, because the write succeeds long
   * before the CLI answers.
   */
  const [refreshingSince, setRefreshingSince] = useState<number | undefined>(undefined)
  const refreshQuota = (): void => {
    const at = Date.now()
    setRefreshingSince(at)
    void form.mutate([{ op: 'set', path: ['refreshNonce'], value: String(at) }])
      .catch((error: unknown) => {
        setRefreshingSince(undefined)
        console.error('llm-opendesign-go: could not request a quota refresh', error)
      })
  }
  // `attemptedAt` moves on every finished read; `asOf` only moves when the read
  // produced numbers, and a failure now keeps the previous ones, so the reading's
  // own timestamp would leave this button spinning after a failed refresh.
  const usageAt = usage === undefined ? undefined : Date.parse(usage.attemptedAt ?? usage.asOf)
  const refreshing = refreshingSince !== undefined
    && (usageAt === undefined || usageAt < refreshingSince)
  useEffect(() => {
    // A read that never lands would leave the button stuck on "读取中…", so the
    // wait is bounded: the request is one CLI call, not a state to hold forever.
    if (!refreshing) return undefined
    const timer = setTimeout(() => { setRefreshingSince(undefined) }, 15_000)
    return () => { clearTimeout(timer) }
  }, [refreshing])

  /**
   * Record the current credits reading as the zero point.
   *
   * Plan credits accumulate over the window and include traffic this plugin
   * never saw, so only an increment measured from a shared instant is
   * comparable with the plugin's own total.
   */
  const align = (): void => {
    if (usage === undefined) return
    const widest = usage.windows.reduce<typeof usage.windows[number] | undefined>(
      (best, window) => (best === undefined || window.durationSeconds > best.durationSeconds ? window : best),
      undefined,
    )
    if (widest === undefined) return
    const credits = Number(widest.usedCredits)
    if (!Number.isFinite(credits)) return
    const payload = {
      at: Date.now(),
      credits,
      measuredUsd: report?.costUsd ?? 0,
    }
    void form.mutate([{ op: 'set', path: ['alignBaselineJson'], value: JSON.stringify(payload) }])
      .catch((error: unknown) => { console.error('llm-opendesign-go: could not save the baseline', error) })
  }

  /**
   * Flip the route switch. A refusal is surfaced instead of swallowed: the
   * Host validates the write, so silence would read as success.
   * @param next - the value the user selected.
   */
  const [busyField, setBusyField] = useState<string | undefined>(undefined)
  const [writeError, setWriteError] = useState<string | undefined>(undefined)
  const writeField = (field: 'enabled' | 'composerUsage' | 'useVelaCredential' | 'protocol', next: boolean | string): void => {
    if (busyField !== undefined) return
    setWriteError(undefined)
    setBusyField(field)
    void form.set(field, next)
      .then((accepted) => {
        if (accepted === false) setWriteError(t('宿主拒绝了这次修改'))
      })
      .catch((error: unknown) => {
        setWriteError(error instanceof Error ? error.message : String(error))
      })
      .finally(() => { setBusyField(undefined) })
  }

  const toggle = (next: boolean): void => {
    writeField('enabled', next)
  }

  /**
   * Switch this route's inference surface.
   *
   * Written through the same form as every other field, so the Host validates
   * it; a refused write is logged rather than silently reverted, because the
   * switch would otherwise snap back with no explanation.
   * @param next - the surface the user picked.
   */
  const pickProtocol = (next: ProtocolId): void => {
    writeField('protocol', next)
  }

  /**
   * Force the settings mirror to reload. The mirror is populated on its own
   * schedule; a page opened before the first describe lands would otherwise sit
   * on `loading` with no way out, so the user gets an explicit retry.
   */
  const retry = (): void => {
    form.getSnapshot()
    window.location.reload()
  }

  /** Which update route is running, so its button can show it and the other waits. */
  const [updating, setUpdating] = useState<'npm' | 'github' | undefined>(undefined)
  /** The last outcome, which replaces the buttons until the page is reloaded. */
  const [outcome, setOutcome] = useState<UpdateOutcome | undefined>(undefined)

  /**
   * Run one update route and keep its answer.
   *
   * Nothing here reloads automatically: a landed update needs the Host to
   * restart before it is live, and a reload in the middle of that would read as
   * "nothing happened". The outcome stays on screen instead.
   * @param kind - which route to run.
   * @param run - that route's executor.
   * @param version - the version to install.
   */
  const runUpdate = (kind: 'npm' | 'github', run: RunUpdate, version: string): void => {
    setUpdating(kind)
    setOutcome(undefined)
    void run(version).then((answer) => {
      setUpdating(undefined)
      setOutcome(answer)
    }).catch((error: unknown) => {
      // The executors already turn failures into messages; reaching here means a
      // programming error, which still must not leave the button spinning.
      setUpdating(undefined)
      setOutcome({ ok: false, message: String(error) })
    })
  }

  return (
    <div className={cx(tokens.scope, styles.page)}>
      <header className={styles.header}>
        <div className={styles.heroText}>
          <h1 className={styles.title}>OpenDesign Go</h1>
          <p className={styles.subtitle}>{t('选择会话中显示的 OpenDesign Go 模型，并调整其设置。')}</p>
        </div>
        <div className={styles.heroChips}>
          <Badge tone={routeState === undefined ? 'neutral' : routeState.registered ? 'ok' : 'warn'}>
            {routeState === undefined ? t('未知') : routeState.registered ? t('已注册') : t('未注册')}
          </Badge>
          <Badge tone="neutral">{modelCount.count === 1 ? t('1 个') : t('{count} 个', { count: modelCount.count })}</Badge>
        </div>
      </header>

      <div className={cx(
        styles.versionBar,
        versionState === 'outdated' && styles.versionBarAlert,
        versionState === 'unknown' && styles.versionBarQuiet,
      )}>
        <span className={styles.versionNumber}>{t('本机 {version}', { version: versionLine.current })}</span>
        <span className={styles.footerSep}>·</span>
        <span>GitHub {versionLine.github === undefined ? t('未知') : `v${versionLine.github}`}</span>
        <span className={styles.footerSep}>·</span>
        <span>npm {versionLine.npm ?? t('未知')}</span>
        <span className={styles.footerSep}>·</span>
        <span className={styles.versionState}>
          {versionState === 'outdated'
            ? t('有新版本')
            : versionState === 'current' ? t('已是最新') : t('无法检查更新')}
        </span>
        {versionState === 'outdated' && (
          <span className={styles.versionActions}>
            {versionLine.aheadOf.includes('npm') && (
              <Button
                variant="primary"
                disabled={updating !== undefined}
                onClick={() => { runUpdate('npm', updateFromNpm, versionLine.npm ?? versionLine.current) }}
              >
                {updating === 'npm' ? t('更新中…') : t('一键更新')}
              </Button>
            )}
            {versionLine.aheadOf.includes('github') && (
              <Button
                variant={versionLine.aheadOf.includes('npm') ? 'ghost' : 'primary'}
                disabled={updating !== undefined}
                onClick={() => { runUpdate('github', installFromGithub, versionLine.github ?? versionLine.current) }}
              >
                {updating === 'github' ? t('安装中…') : t('从 GitHub 装')}
              </Button>
            )}
          </span>
        )}
        <div className={styles.versionMeta}>
          {outcome !== undefined && <span className={styles.versionFoot}>{outcome.message}</span>}
          {versionLine.stale && versionLine.writtenBy !== undefined && (
            <span className={styles.versionFoot}>
              {t('快照由 {by} 写入，远端数字暂不可用', { by: versionLine.writtenBy })}
            </span>
          )}
          {checkedAgo !== undefined && (
            <span className={checkedStale ? styles.versionFootWarn : styles.versionFoot}>
              {t('上次检查：{ago}', { ago: checkedAgo })}
            </span>
          )}
          <span className={styles.versionFoot}>{t('更新通道：{state}', { state: channelLabel(updateState()) })}</span>
        </div>
      </div>

      {snapshot.status === 'loading' && (
        <div className={styles.inlineActions}>
          <span className={styles.subtitle}>{t('正在读取配置…')}</span>
          <Button onClick={retry}>{t('重新加载')}</Button>
        </div>
      )}

      {snapshot.status === 'unavailable' && (
        <div className={cx(styles.notice, styles.noticeWarn)}>
          <div className={styles.noticeTitle}>{t('⚠ 宿主没有注册本插件的配置项')}</div>
          <ul className={styles.noticeList}>
            <li>
              {t('最可能是')}<b>{t('插件没有激活')}</b>{t('：配置值与已装版本不匹配时，宿主会拒绝加载整条配置，并在日志留下 ')}
              <code>ValidationError: invalid config</code>{t('。')}
              {t('本版本支持的协议值是 ')}<code>{PROTOCOL_IDS.join(' / ')}</code>{t('，可与 profile 里的 ')}
              <code>protocol</code>{t(' 比对。')}
            </li>
            <li>{t('插件刚装完还没重启桌面端——刷新界面不生效。')}</li>
            <li>{t('profile 的')} <code>dsh.profile.bundles</code> {t('缺少')} <code>{PACKAGE_NAME}</code>{t('，或该条目被禁用。')}</li>
          </ul>
          <span className={styles.noticeFoot}>
            {t('确认方法：在宿主日志（')}<code>~/.dsh/logs/desktop-next.log</code>{t('）里搜')}
            <code>opendesign-go</code> {t('与')} <code>invalid config</code>{t('。诊断：')}{snapshot.status} / namespace={PROFILE_ENTRY_ID} / revision={String(snapshot.revision)} / writable={String(snapshot.writable)}
          </span>
          <div className={styles.inlineActions}><Button onClick={retry}>{t('重新加载')}</Button></div>
        </div>
      )}

      {writeError !== undefined && (
        <div className={cx(styles.notice, styles.noticeWarn)} role="alert">
          <div className={styles.noticeTitle}>{writeError}</div>
        </div>
      )}

      {routeProblem !== undefined && (
        <div className={cx(styles.notice, styles.noticeWarn)}>
          <div className={styles.noticeTitle}>⚠ {routeProblem.title}</div>
          <ul className={styles.noticeList}>
            {routeProblem.causes.map((cause) => <li key={cause.text}>{cause.text}</li>)}
          </ul>
          <div className={styles.noticeFoot}>{t('最新状态见页面下方的「路由状态」。')}</div>
        </div>
      )}

      <section className={styles.group} aria-labelledby="odg-group-general">
        <h2 className={styles.groupTitle} id="odg-group-general">{t('常规')}</h2>
        <Card
          title={t('启用 OpenDesign Go')}
          description={t('关闭后，本插件提供的模型会从会话选择器中移除。')}
          actions={(
            <Switch
              checked={enabled}
              disabled={!editable}
              label={t('启用 OpenDesign Go')}
              onChange={toggle}
            />
          )}
        >
          <Row
            label={t('在输入框旁显示额度')}
            hint={t('始终显示 5 小时与 7 天的剩余额度，点开可看每条窗口的明细与钱包余额。')}
          >
            <Switch
              checked={value?.composerUsage ?? true}
              disabled={!editable}
              label={t('在输入框旁显示额度')}
              onChange={(next) => { void form.set('composerUsage', next) }}
            />
          </Row>
          <Row
            label={t('接口协议')}
            hint={t('三条协议由同一网关提供、计费相同。Chat Completions 与 Anthropic 都返回模型自己的完整思维链；Responses 只返回被改写的摘要，且预算紧张时空回答略多。')}
          >
            <div className={styles.protocolPicker}>
              {PROTOCOL_IDS.map((id) => (
                <Button
                  key={id}
                  variant={(value?.protocol ?? 'chat') === id ? 'primary' : 'outline'}
                  disabled={!editable}
                  onClick={() => { pickProtocol(id) }}
                >
                  {PROTOCOL_LABELS[id]}
                </Button>
              ))}
            </div>
          </Row>
        </Card>
      </section>

      <section className={styles.group} aria-labelledby="odg-group-accounts">
        <h2 className={styles.groupTitle} id="odg-group-accounts">{t('账号与模型')}</h2>
        <div className={styles.stack}>
          <AccountsCard
            form={form}
            config={value}
            editable={editable}
            execute={execute}
            channelState={channelState}
            report={report}
            activeQuota={usage}
            accountQuotas={accountQuotas}
            onRefreshQuota={editable ? refreshQuota : undefined}
            refreshingQuota={refreshing}
          />

          <ModelsCard form={form} config={value} editable={editable} />
        </div>
      </section>

      <section className={styles.group} aria-labelledby="odg-group-usage">
        <h2 className={styles.groupTitle} id="odg-group-usage">{t('用量与额度')}</h2>
        <div className={styles.grid}>
          <QuotaCard
            snapshot={usage}
            loading={false}
            ledgerCostUsd={report?.costUsd}
            onRefresh={editable ? refreshQuota : undefined}
            refreshing={refreshing}
          />
          <BillingCard
            snapshot={usage}
            plan={plan}
            measuredUsd={report?.costUsd}
            baseline={baseline}
            onAlign={usage === undefined ? undefined : align}
            editable={editable}
          />
        </div>
        <UsageCard report={report} />
      </section>

      <section className={styles.group} aria-labelledby="odg-group-diagnostics">
        <h2 className={styles.groupTitle} id="odg-group-diagnostics">{t('诊断')}</h2>
        <div className={styles.grid}>
          <Card
            title={t('额度来源')}
            description={t('决定 5 小时 / 7 天额度从哪里读取。')}
            badge={useVela ? <Badge tone="ok">{t('本机登录')}</Badge> : <Badge>{t('会话凭据')}</Badge>}
          >
            <Row
              label={t('使用本机 OpenDesign 的登录凭证')}
              hint={t('装过并登录过 OpenDesign 桌面端时，勾选即可读到真实额度，无需再填凭据。只用 API Key 就保持关闭。')}
            >
              <Switch
                checked={useVela}
                disabled={!editable}
                label={t('使用本机 OpenDesign 的登录凭证')}
                onChange={(next) => { void form.set('useVelaCredential', next) }}
              />
            </Row>
            {useVela && (
              <p className={styles.routeLine}>
                {t('读取方式：调用 OpenDesign 桌面端自带的 vela 命令行。该命令是官方私有接口，若 OpenDesign 升级后格式变化，这里会显示失败原因而不是给出错误数字。')}
              </p>
            )}
          </Card>
          <Card
            title={t('路由状态')}
            description={t('本插件在宿主里的注册结果，与额度无关。')}
            badge={routeState === undefined
              ? <Badge>{t('未知')}</Badge>
              : routeState.registered ? <Badge tone="ok">{t('已注册')}</Badge> : <Badge tone="warn">{t('未注册')}</Badge>}
          >
            {routeState === undefined ? (
              <p className={styles.routeLine}>{t('宿主尚未上报路由状态。重启后若仍为空，说明插件未完成激活。')}</p>
            ) : (
              <>
                <p className={styles.routeLine}>
                  <span>{routeState.enabled ? t('已启用') : t('已停用')}</span>
                  <span className={styles.footerSep}>·</span>
                  <span>{t('凭据={state}（{ref}）', { state: routeState.credentialResolved ? t('已解析') : t('未解析'), ref: routeState.triedRef || t('无') })}</span>
                  <span className={styles.footerSep}>·</span>
                  <span>{modelCount.count === 1 ? t('声明模型 1 个') : t('声明模型 {count} 个', { count: modelCount.count })}</span>
                  {routeState.lastError !== undefined && (
                    <>
                      <span className={styles.footerSep}>·</span>
                      <span>{t('失败：{error}', { error: routeState.lastError })}</span>
                    </>
                  )}
                </p>
                {modelCount.stale && (
                  <p className={styles.routeLine}>
                    {t('宿主缓存的是 {cached} 个，与本版本的 {live} 个不一致。缓存只在写回成功时刷新，而写回要抢 profile 的写锁；上面的数字以本版本目录为准。', { cached: routeState.modelCount, live: modelCount.count })}
                  </p>
                )}
              </>
            )}
          </Card>
        </div>
      </section>

      <div className={styles.footer}>
        <a className={styles.link} href={`https://github.com/${GITHUB_OWNER}/${PACKAGE_NAME}`} target="_blank" rel="noreferrer noopener">
          {t('GitHub 仓库 · 欢迎 Star ★')}
        </a>
        <span className={styles.footerSep}>|</span>
        <a className={styles.link} href={`https://github.com/${GITHUB_OWNER}/${PACKAGE_NAME}#readme`} target="_blank" rel="noreferrer noopener">
          {t('文档')}
        </a>
        <span className={styles.footerSep}>|</span>
        <a className={styles.link} href={`https://github.com/${GITHUB_OWNER}/${PACKAGE_NAME}/issues`} target="_blank" rel="noreferrer noopener">
          {t('反馈问题')}
        </a>
      </div>
    </div>
  )
}
