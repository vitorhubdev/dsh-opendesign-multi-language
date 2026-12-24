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
export type UiLocale = 'zh' | 'en' | 'pt'

/** Placeholder interpolation: `{name}` is replaced from `params`. */
function interpolate(template: string, params?: Record<string, string | number>): string {
  if (params === undefined) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    (Object.hasOwn(params, name) ? String(params[name]) : match))
}

/** English dictionary. Keys are the Chinese source strings. */
export const en: Record<string, string> = {
  '已启用': 'Enabled',
  '已停用': 'Disabled',
  '1 次请求 · 估算 {cost}': '1 request · estimated {cost}',
  '本次有 1 次请求未计入金额。': '1 request was excluded from the cost estimate.',
  'API 密钥': 'API key',
  '已就绪': 'ready',
  '连接中': 'connecting',
  '服务方法不可用': 'service methods unavailable',
  '1 个': '1 model',
  '声明模型 1 个': '1 model advertised',
  '1 天': '1 day',
  '1 小时': '1 hour',
  '1 分钟': '1 minute',
  '1 天前': '1 day ago',
  '1 小时前': '1 hour ago',
  '1 分钟前': '1 minute ago',
  // ── Section ────────────────────────────────────────────────────────────
  '选择会话中显示的 OpenDesign Go 模型，并调整其设置。':
    'Choose which OpenDesign Go models appear in conversations, and adjust their settings.',
  '常规': 'General',
  '账号与模型': 'Accounts & models',
  '用量与额度': 'Usage & quota',
  '诊断': 'Diagnostics',
  '本机 {version}': 'Local {version}',
  '未知': 'unknown',
  '有新版本': 'Update available',
  '已是最新': 'Up to date',
  '无法检查更新': 'Unable to check for updates',
  '更新中…': 'Updating…',
  '一键更新': 'Update now',
  '安装中…': 'Installing…',
  '从 GitHub 装': 'Install from GitHub',
  '快照由 {by} 写入，远端数字暂不可用':
    'Snapshot written by {by}; remote figures are unavailable right now',
  '上次检查：{ago}': 'Last checked: {ago}',
  '更新通道：{state}': 'Update channel: {state}',
  '正在读取配置…': 'Loading configuration…',
  '重新加载': 'Reload',
  '⚠ 宿主没有注册本插件的配置项':
    "⚠ The host has not registered this plugin's configuration entry",
  '最可能是': 'Most likely ',
  '插件没有激活': 'the plugin is not active',
  '：配置值与已装版本不匹配时，宿主会拒绝加载整条配置，并在日志留下 ':
    ": when the configuration does not match the installed version, the host refuses to load the whole entry and leaves ",
  '本版本支持的协议值是 ': 'The protocol values this version supports are ',
  '，可与 profile 里的 ': ', which you can compare with ',
  ' 比对。': ' in the profile.',
  '插件刚装完还没重启桌面端——刷新界面不生效。':
    "The plugin was just installed and the desktop app hasn't been restarted — refreshing the page won't help.",
  'profile 的': "The profile's",
  '缺少': 'is missing',
  '。': '. ',
  '，或该条目被禁用。': ', or that entry is disabled.',
  '确认方法：在宿主日志（': 'To confirm, search the host log (',
  '）里搜': ') for ',
  '与': ' and ',
  '。诊断：': '. Diagnostics: ',
  '最新状态见页面下方的「路由状态」。':
    'See “Route status” at the bottom of this page for the latest state.',
  '启用 OpenDesign Go': 'Enable OpenDesign Go',
  '关闭后，本插件提供的模型会从会话选择器中移除。':
    'When off, the models provided by this plugin are removed from the conversation model picker.',
  '在输入框旁显示额度': 'Show quota next to the input box',
  '始终显示 5 小时与 7 天的剩余额度，点开可看每条窗口的明细与钱包余额。':
    "Always show the remaining 5-hour and 7-day quota; click to see each window's details and the wallet balance.",
  '接口协议': 'Interface protocol',
  '三条协议由同一网关提供、计费相同。Chat Completions 与 Anthropic 都返回模型自己的完整思维链；Responses 只返回被改写的摘要，且预算紧张时空回答略多。':
    "All three protocols are served by the same gateway and billed the same. Chat Completions and Anthropic both return the model's full chain of thought; Responses returns only a rewritten summary, and with a tight budget it tends to give empty answers more often.",
  '额度来源': 'Quota source',
  '决定 5 小时 / 7 天额度从哪里读取。':
    'Choose where the 5-hour / 7-day quota is read from.',
  '本机登录': 'Local login',
  '会话凭据': 'Session credentials',
  '使用本机 OpenDesign 的登录凭证': 'Use the local OpenDesign login credentials',
  '装过并登录过 OpenDesign 桌面端时，勾选即可读到真实额度，无需再填凭据。只用 API Key 就保持关闭。':
    'If you have installed and signed in to the OpenDesign desktop app, turn this on to read the real quota without entering credentials. Leave it off if you only use an API key.',
  '读取方式：调用 OpenDesign 桌面端自带的 vela 命令行。该命令是官方私有接口，若 OpenDesign 升级后格式变化，这里会显示失败原因而不是给出错误数字。':
    'How it reads: it calls the vela command-line tool bundled with the OpenDesign desktop app. That command is a private official interface; if its format changes after an OpenDesign update, this page shows the failure reason instead of wrong numbers.',
  '路由状态': 'Route status',
  '本插件在宿主里的注册结果，与额度无关。':
    'How this plugin registered in the host; unrelated to quota.',
  '已注册': 'Registered',
  '未注册': 'Not registered',
  '宿主尚未上报路由状态。重启后若仍为空，说明插件未完成激活。':
    'The host has not reported the route status yet. If it is still empty after a restart, the plugin did not finish activating.',
  '凭据={state}（{ref}）': 'Credentials={state} ({ref})',
  '已解析': 'resolved',
  '未解析': 'not resolved',
  '无': 'none',
  '声明模型 {count} 个': '{count} models advertised',
  '失败：{error}': 'Failure: {error}',
  '宿主缓存的是 {cached} 个，与本版本的 {live} 个不一致。缓存只在写回成功时刷新，而写回要抢 profile 的写锁；上面的数字以本版本目录为准。':
    "The host cached {cached}, which differs from the {live} in this build. The cache refreshes only when a write succeeds, and writing needs the profile lock; the number above follows this build's catalog.",
  'GitHub 仓库 · 欢迎 Star ★': 'GitHub repository · Stars welcome ★',
  '文档': 'Docs',
  '反馈问题': 'Report an issue',

  // ── AccountsCard ───────────────────────────────────────────────────────
  '宿主拒绝了这次修改，请检查填写内容':
    'The host rejected this change; check what you entered',
  '未能确认写入结果：通道可能未就绪，请刷新后核对账号列表':
    'Could not confirm the write: the channel may not be ready; refresh and check the account list',
  '{message}（通道状态：{state}）': '{message} (channel state: {state})',
  '请输入账号名称': 'Enter an account name',
  '请输入 API Key': 'Enter an API key',
  '已添加账号，请确认已保存': 'Account added; please confirm it was saved',
  '请输入新的 API Key': 'Enter the new API key',
  '已更新 Key': 'Key updated',
  '重命名': 'Rename',
  '新名称': 'New name',
  '保存名称': 'Save name',
  '已更新名称': 'Name updated',
  '暂无用量记录（近 30 天）': 'No usage recorded (last 30 days)',
  '额度配置': 'Quota settings',
  '工作空间 ID（用于读取该账号 5h/7d 额度）': 'Workspace ID (to read 5h/7d quota for this account)',
  '控制台会话 Token（留空保持不变）': 'Console session token (leave blank to keep current)',
  '已保存独立会话凭据（引用：{ref}）。Token 仅存放在宿主凭据服务中。': 'Saved per-account session credential (ref: {ref}). Token stays in the host credential store.',
  '未配置独立会话凭据；填写后会保存到宿主凭据服务并自动查询该账号的 5h/7d 额度。': 'No per-account session credential configured; entering one stores it in the host credential store and polls 5h/7d quota for this account.',
  '保存额度配置': 'Save quota settings',
  '已保存额度配置': 'Quota settings saved',
  '在线获取': 'Fetch online',
  '查询中…': 'Looking up…',
  '未在 models.dev 或 OpenRouter 找到 {model} 的规格': 'No specs found for {model} on models.dev or OpenRouter',
  '已从 {source}（{matched}）获取规格，核对后点「保存」': 'Fetched from {source} ({matched}); review and click Save',
  '检查额度': 'Check quota',
  '查询额度中…': 'Checking quota…',
  '正在查询各账号的 5h/7d 额度…': 'Checking 5h/7d quota for configured accounts…',
  '先点账号上的「额度配置」填写 workspaceId 和会话 Token，或开启本机 OpenDesign 登录凭证。': 'Click "Quota settings" on an account to enter workspaceId and session token, or enable local OpenDesign desktop login.',
  '已从 {source}（{matched}）更新 {model}': 'Updated {model} from {source} ({matched})',
  '未在 models.dev 或 OpenRouter 找到未收录模型的规格': 'No specs found on models.dev or OpenRouter for the uncataloged models',
  '已在线更新 {updated} / {total} 个未收录模型': 'Updated {updated} / {total} uncataloged models online',
  '自动补全 ({count})': 'Auto-fill ({count})',
  '搜索模型名称或 ID…': 'Search model name or ID…',
  '按厂商筛选': 'Filter by vendor',
  '全部': 'All',
  '其他': 'Other',
  '没有匹配的模型': 'No matching models',
  '清除筛选': 'Clear filters',
  '账号': 'Accounts',
  '每个账号是一份独立的 OpenDesign 订阅。同一工作空间内的多个 Key 共享同一份额度，因此多账号的意义是「多买几份 Go」，而不是「一个订阅拆成几把钥匙」。':
    'Each account is a separate OpenDesign subscription. Multiple keys in the same workspace share one quota, so multiple accounts mean “buying more Go plans”, not “splitting one subscription into several keys”.',
  '{count} 个 · 当前 {name}': '{count} total · current: {name}',
  '未配置': 'not configured',
  '当前': 'Current',
  '设为当前': 'Make current',
  '取消': 'Cancel',
  '更换 Key': 'Replace key',
  '移除': 'Remove',
  '新的 API Key': 'New API key',
  '保存 Key': 'Save key',
  '账号名称': 'Account name',
  '例如：主账号': 'e.g. Main account',
  '工作空间 ID（可选，仅用于以后读取额度）':
    'Workspace ID (optional, only used to read quota later)',
  'Key 由宿主凭据服务保存，页面不会回显已保存的密钥；引用名由插件自动分配。':
    'The key is stored by the host credentials service; this page never shows saved keys. The reference name is assigned automatically by the plugin.',
  '保存中…': 'Saving…',
  '确认': 'Confirm',
  '添加账号': 'Add account',
  '已达 {max} 个账号上限': 'Reached the limit of {max} accounts',

  // ── ModelsCard ─────────────────────────────────────────────────────────
  '宿主拒绝了这次修改': 'The host rejected this change',
  '已启用 {model}': 'Enabled {model}',
  '已停用 {model}': 'Disabled {model}',
  '上下文窗口需为 {min}–{max} 之间的整数':
    'Context window must be an integer between {min} and {max}',
  '输出上限需为 {min}–{max} 之间的整数':
    'Output limit must be an integer between {min} and {max}',
  '已恢复 {model} 的官方参数': 'Restored the official parameters for {model}',
  '已保存 {model} 的参数': 'Saved parameters for {model}',
  '可用模型': 'Available models',
  '{count} 个': '{count} models',
  '关闭后该模型不再出现在会话的模型选择器里，但仍可用 API 直接调用。参数默认值取自各厂商公布的模型规格，留空即沿用。':
    "When off, the model no longer appears in the conversation model picker, but it can still be called directly through the API. Default parameters come from each vendor's published model specs; leave a field blank to use them.",
  '可用输入 = 上下文 − min(输出上限, 上下文/4)。网关按「输入 + max_tokens ≤ 上下文」判超限，而会话界面只量输入，把这个差额算进去才不会在长对话里突然被拒。':
    'Usable input = context − min(output limit, context/4). The gateway rejects when “input + max_tokens > context”, while the chat UI only measures input; accounting for this difference prevents sudden rejections in long conversations.',
  '在模型列表中停用 {model}': 'Disable {model} in the model list',
  '在模型列表中启用 {model}': 'Enable {model} in the model list',
  '上下文 {value}': 'Context {value}',
  '（可用输入 {value}）': ' (usable input {value})',
  '输出 {value}': 'output {value}',
  '（已改）': '(edited)',
  '参数未收录': 'parameters not catalogued',
  '改参数': 'Edit parameters',
  '插件未收录该模型的官方规格，上面是通用默认值（上下文 1M、输出 128K、全部思考档位）。请按厂商文档核对后点「改参数」修改；改过的值不再显示此提示。':
    'This plugin has no official specs for this model; the values above are generic defaults (context 1M, output 128K, all reasoning levels). Check the vendor documentation and click “Edit parameters” to adjust; edited values no longer show this note.',
  '上下文窗口': 'Context window',
  '输出上限 max_tokens': 'Output limit (max_tokens)',
  '保存': 'Save',
  '两项都留空 = 恢复官方值': 'Leave both blank = restore official values',

  // ── QuotaCard ──────────────────────────────────────────────────────────
  '{label}额度': '{label} quota',
  '此窗口未返回可用限额（已用 {used} / 限额 {limit}）':
    'This window returned no usable limit (used {used} / limit {limit})',
  '{label}额度剩余百分比': '{label} quota remaining percentage',
  '剩余 {percent}%': '{percent}% remaining',
  '剩余 {left} / {limit}': '{left} remaining / {limit}',
  '（已用 {used}）': ' (used {used})',
  '· 照此速率约 {days} 天用完':
    '· runs out in about {days} days at this rate',
  '不足 1': 'less than 1',
  '订阅额度': 'Subscription quota',
  '正在读取额度…': 'Reading quota…',
  '勾选下方「使用本机 OpenDesign 的登录凭证」后即可显示真实的 5 小时 / 7 天额度。':
    'Turn on “Use the local OpenDesign login credentials” below to show the real 5-hour / 7-day quota.',
  '尚未读取。': 'Not read yet.',
  '读取失败': 'Read failed',
  ' · 额度用尽后按量付费': ' · pay-as-you-go after the quota runs out',
  ' · 周期至 {date}': ' · period ends {date}',
  '部分数据缺失：{error}': 'Some data missing: {error}',
  '读取于 {time}': 'Read at {time}',
  '立即读取一次额度（约需 2 秒）':
    'Read the quota now (takes about 2 seconds)',
  '读取中…': 'Reading…',
  '刷新': 'Refresh',
  '钱包余额': 'Wallet balance',
  '并发 10（按 2026-10-19 官方口径）':
    'Concurrency 10 (official figure as of 2026-10-19)',
  '本周期已扣 {usd} 美元（按 {rate} credits = $1 折算）':
    'Charged this period: ${usd} (converted at {rate} credits = $1)',
  '经本插件 {usd} 美元（按厂商单价估算，不含官方客户端与其他工具）':
    '${usd} through this plugin (estimated at vendor rates, excluding the official clients and other tools)',

  // ── BillingCard ────────────────────────────────────────────────────────
  '套餐对账': 'Plan reconciliation',
  '尚未读取额度，无法对账。': 'Quota has not been read yet; nothing to reconcile.',
  '官方宣传额度与插件实测成本分开列，二者口径不同。':
    "The officially advertised allowance and the plugin's measured cost are listed separately; they measure different things.",
  '月总额度 {spent} / {cap}': 'Monthly total {spent} / {cap}',
  '（{percent}%）': ' ({percent}%)',
  '按当前速率外推，整月约 {usd}':
    'At the current rate, the full month projects to about {usd}',
  '（相当于月额度的 {percent}%）': ' ({percent}% of the monthly allowance)',
  '— 外推值，仅作参考': '— projection, for reference only',
  '月总额度取官方页的宣传值；窗口读数按 10,000 credits/美元折算，两者相差约 3.7 倍，口径以窗口为准（见 docs/quota.md）':
    'The monthly allowance uses the advertised value from the official page; window readings are converted at 10,000 credits per USD, about 3.7× apart — trust the windows (see docs/quota.md)',
  '对齐当前周期': 'Align current period',
  '等价 API 成本（仅供参考）': 'Equivalent API cost (for reference only)',
  '实测 {value}': 'Measured {value}',
  '暂无数据': 'No data yet',
  '按各厂商公开单价估算；套餐按 credits 计费且缓存输入占比不同，此值仅供参考，不代表账单。':
    "Estimated from each vendor's public prices; the plan is billed in credits and the cached-input share differs, so this value is for reference only and is not a bill.",
  '自 {at} 起的增量': 'Increase since {at}',
  '套餐 {plan} · 实测 {measured}': 'Plan {plan} · measured {measured}',
  ' · 比值 {ratio}': ' · ratio {ratio}',
  '{month}月{day}日 {hour}:{minute}': '{month}/{day} {hour}:{minute}',

  // ── UsageCard ──────────────────────────────────────────────────────────
  '本地用量': 'Local usage',
  '还没有通过本插件发出的请求。这里只统计经本插件路由的调用，其他 provider 与 OpenDesign 官方客户端的用量不计入。':
    'No requests through this plugin yet. Only calls routed through this plugin are counted; usage from other providers and the official OpenDesign client is excluded.',
  '本地用量 · 近 30 天': 'Local usage · last 30 days',
  '本次有 {count} 次请求未计入金额。':
    '{count} requests in this report were not priced.',
  '{count} 次请求 · 估算 {cost}': '{count} requests · estimated {cost}',
  '另有 {count} 次历史调用（{cost}）未经过本插件，从会话日志补算。':
    'Plus {count} earlier calls ({cost}) that did not go through this plugin, recovered from session logs.',
  '这些是插件做出来之前，用 DSH 自定义模型直连 OpenDesign 的消耗；缓存读 {k}k token 已计入。':
    'These are from before the plugin existed, using a DSH custom model pointed directly at OpenDesign; {k}k cache-read tokens are included.',
  '模型': 'Model',
  '输入 / 输出': 'Input / Output',
  '请求': 'Requests',
  '估算': 'Estimate',
  '未定价': 'Not priced',
  '金额按官方公开价目表的': "Amounts are estimated from the official public price list's ",
  '基础档': 'base tier',
  '估算：超出阶梯阈值的请求会被低估；标「未定价」的模型只计 token，不计金额。这不是账单，实际扣费以 OpenDesign 控制台为准。':
    ': requests above a tier threshold are underestimated; models marked “Not priced” count tokens but no money. This is not a bill; actual charges follow the OpenDesign console.',

  // ── UsagePill ──────────────────────────────────────────────────────────
  '{name} 额度': '{name} quota',
  '更新于 {time}': 'Updated at {time}',
  '上次读取失败，显示的是更早的读数':
    'The last read failed; showing an earlier reading',
  '每 5 分钟自动读取': 'Read automatically every 5 minutes',
  '刷新额度': 'Refresh quota',

  // ── route-explanation ──────────────────────────────────────────────────
  '「启用 OpenDesign Go」开关是关的，打开它即可':
    'The “Enable OpenDesign Go” switch is off; turn it on',
  '凭据 {ref} 没有解析到，检查 API Key 是否已保存':
    'Credentials {ref} did not resolve; check that the API key was saved',
  '（未配置）': '(not configured)',
  '插件条目可能没有完整注册：profile 的 dsh.profile.bundles 缺少 dsh-opendesign-multi-language，卸载后重装一次':
    "The plugin entry may not be fully registered: the profile's dsh.profile.bundles is missing dsh-opendesign-multi-language; uninstall and reinstall once",
  '宿主报告：{error}': 'Host reports: {error}',
  '模型没有注册，会话的模型选择器里看不到它们':
    "Models are not registered, so they don't appear in the conversation model picker",

  // ── update-controller ──────────────────────────────────────────────────
  '该版本要求的 DSH 版本高于当前运行版本':
    'This version requires a newer DSH than the one running',
  '宿主不允许本页面管理这个包':
    'The host does not allow this page to manage this package',
  '宿主认为这个包不能移除': 'The host considers this package non-removable',
  '这个版本刚发布，尚未通过 pnpm 的最短发布时长检查；等几小时后再试':
    "This version was just published and has not passed pnpm's minimum release age check; try again in a few hours",
  '宿主拒绝：{code}': 'Host refused: {code}',
  '宿主未说明原因': 'The host gave no reason',
  '已装好 {version}，重启 DSH 后生效':
    'Installed {version}; restart DSH to apply',
  '已更新到 {version}': 'Updated to {version}',
  '装不上 {to}：{reason}': 'Could not install {to}: {reason}',
  '卸载 {from} 失败，未做改动：{reason}':
    'Failed to remove {from}; nothing was changed: {reason}',
  '更新到 {to} 失败，已恢复 {from}：{reason}':
    'Update to {to} failed; restored {from}: {reason}',
  '宿主未提供插件管理器（remote.pluginManager）':
    'The host does not provide the plugin manager (remote.pluginManager)',
  '读不到可用版本（{problem}）：{reason}':
    'Cannot read available versions ({problem}): {reason}',
  'registry 上没有比 {installed} 更新的 {version}':
    'The registry has no {version} newer than {installed}',
  '{version} 要求的 DSH 版本高于当前运行版本':
    '{version} requires a newer DSH than the one running',
  '更新失败：{error}': 'Update failed: {error}',
  '卸载当前版本失败，未做改动：{reason}':
    'Failed to remove the current version; nothing was changed: {reason}',
  '从 GitHub 安装失败：{reason}': 'GitHub install failed: {reason}',
  '从 GitHub 安装失败，已恢复 {removed}：{reason}':
    'GitHub install failed; restored {removed}: {reason}',
  '从 GitHub 安装失败，且恢复 {removed} 也失败（{restore}）——请在插件管理里重装':
    'GitHub install failed, and restoring {removed} also failed ({restore}) — reinstall from the plugin manager',
  '从 GitHub 安装失败（{reason}），且无法恢复 {removed}（{detail}）——请在插件管理里重装':
    'GitHub install failed ({reason}), and {removed} could not be restored ({detail}) — reinstall from the plugin manager',

  // ── usage-format ───────────────────────────────────────────────────────
  '{days} 天': '{days} days',
  '{hours} 小时': '{hours} hours',
  '{minutes} 分钟': '{minutes} minutes',
  '重置时间未知': 'Reset time unknown',
  '即将重置': 'Resets soon',
  '{days}天 {hours}小时后重置': 'Resets in {days}d {hours}h',
  '{hours}小时 {rest}分后重置': 'Resets in {hours}h {rest}m',
  '{rest}分钟后重置': 'Resets in {rest}m',
  '刚刚': 'just now',
  '{minutes} 分钟前': '{minutes} minutes ago',
  '{hours} 小时前': '{hours} hours ago',
  '{days} 天前': '{days} days ago',
}

/** Brazilian Portuguese dictionary. Keys are the Chinese source strings. */
export const pt: Record<string, string> = {
  '已启用': 'Ativado',
  '已停用': 'Desativado',
  '1 次请求 · 估算 {cost}': '1 requisição · estimativa de {cost}',
  '本次有 1 次请求未计入金额。': 'Uma requisição ficou fora da estimativa de custo.',
  'API 密钥': 'Chave de API',
  '已就绪': 'pronto',
  '连接中': 'conectando',
  '服务方法不可用': 'métodos do serviço indisponíveis',
  '1 个': '1 modelo',
  '声明模型 1 个': '1 modelo declarado',
  '1 天': '1 dia',
  '1 小时': '1 hora',
  '1 分钟': '1 minuto',
  '1 天前': 'há 1 dia',
  '1 小时前': 'há 1 hora',
  '1 分钟前': 'há 1 minuto',
  // ── Section ────────────────────────────────────────────────────────────
  '选择会话中显示的 OpenDesign Go 模型，并调整其设置。':
    'Escolha os modelos OpenDesign Go exibidos nas conversas e ajuste suas configurações.',
  '常规': 'Geral',
  '账号与模型': 'Contas e modelos',
  '用量与额度': 'Consumo',
  '诊断': 'Diagnóstico',
  '本机 {version}': 'Local {version}',
  '未知': 'desconhecido',
  '有新版本': 'Nova versão disponível',
  '已是最新': 'Já está atualizado',
  '无法检查更新': 'Não foi possível verificar atualizações',
  '更新中…': 'Atualizando…',
  '一键更新': 'Atualizar agora',
  '安装中…': 'Instalando…',
  '从 GitHub 装': 'Instalar do GitHub',
  '快照由 {by} 写入，远端数字暂不可用':
    'Instantâneo gravado por {by}; os números remotos estão indisponíveis no momento',
  '上次检查：{ago}': 'Última verificação: {ago}',
  '更新通道：{state}': 'Canal de atualização: {state}',
  '正在读取配置…': 'Carregando configuração…',
  '重新加载': 'Recarregar',
  '⚠ 宿主没有注册本插件的配置项':
    '⚠ O DSH não registrou a entrada de configuração deste plugin',
  '最可能是': 'Provavelmente ',
  '插件没有激活': 'o plugin não está ativo',
  '：配置值与已装版本不匹配时，宿主会拒绝加载整条配置，并在日志留下 ':
    ': quando a configuração não corresponde à versão instalada, o DSH recusa carregar toda a entrada e registra no log ',
  '本版本支持的协议值是 ': 'Os valores de protocolo aceitos por esta versão são ',
  '，可与 profile 里的 ': ', que podem ser comparados com ',
  ' 比对。': ' no perfil.',
  '插件刚装完还没重启桌面端——刷新界面不生效。':
    'O plugin acabou de ser instalado e o app desktop ainda não foi reiniciado — atualizar a interface não resolve.',
  'profile 的': 'O',
  '缺少': 'do perfil não contém',
  '。': '. ',
  '，或该条目被禁用。': ', ou essa entrada está desativada.',
  '确认方法：在宿主日志（': 'Para confirmar, procure no log do DSH (',
  '）里搜': ') por ',
  '与': ' e ',
  '。诊断：': '. Diagnóstico: ',
  '最新状态见页面下方的「路由状态」。':
    'Veja “Status da rota” no final desta página para o estado mais recente.',
  '启用 OpenDesign Go': 'Ativar OpenDesign Go',
  '关闭后，本插件提供的模型会从会话选择器中移除。':
    'Quando desativado, os modelos fornecidos por este plugin são removidos do seletor de modelos das conversas.',
  '在输入框旁显示额度': 'Mostrar cota ao lado da caixa de entrada',
  '始终显示 5 小时与 7 天的剩余额度，点开可看每条窗口的明细与钱包余额。':
    'Mostra sempre a cota restante de 5 horas e 7 dias; clique para ver os detalhes de cada janela e o saldo da carteira.',
  '接口协议': 'Protocolo da interface',
  '三条协议由同一网关提供、计费相同。Chat Completions 与 Anthropic 都返回模型自己的完整思维链；Responses 只返回被改写的摘要，且预算紧张时空回答略多。':
    'Os três protocolos são fornecidos pelo mesmo gateway e cobrados da mesma forma. Chat Completions e Anthropic retornam a cadeia de raciocínio completa do modelo; Responses retorna apenas um resumo reescrito e, com orçamento apertado, costuma dar mais respostas vazias.',
  '额度来源': 'Origem da cota',
  '决定 5 小时 / 7 天额度从哪里读取。':
    'Define de onde a cota de 5 horas / 7 dias é lida.',
  '本机登录': 'Login local',
  '会话凭据': 'Credenciais da sessão',
  '使用本机 OpenDesign 的登录凭证':
    'Usar as credenciais de login do OpenDesign local',
  '装过并登录过 OpenDesign 桌面端时，勾选即可读到真实额度，无需再填凭据。只用 API Key 就保持关闭。':
    'Se você instalou e fez login no app desktop do OpenDesign, ative para ler a cota real sem preencher credenciais. Deixe desligado se usa apenas a chave de API.',
  '读取方式：调用 OpenDesign 桌面端自带的 vela 命令行。该命令是官方私有接口，若 OpenDesign 升级后格式变化，这里会显示失败原因而不是给出错误数字。':
    'Como lê: chama a ferramenta de linha de comando vela incluída no app desktop do OpenDesign. Esse comando é uma interface oficial privada; se o formato mudar após uma atualização do OpenDesign, esta página mostra o motivo da falha em vez de números errados.',
  '路由状态': 'Status da rota',
  '本插件在宿主里的注册结果，与额度无关。':
    'Resultado do registro deste plugin no DSH; não tem relação com a cota.',
  '已注册': 'Registrado',
  '未注册': 'Não registrado',
  '宿主尚未上报路由状态。重启后若仍为空，说明插件未完成激活。':
    'O DSH ainda não informou o status da rota. Se continuar vazio após reiniciar, o plugin não concluiu a ativação.',
  '凭据={state}（{ref}）': 'Credenciais={state} ({ref})',
  '已解析': 'resolvida',
  '未解析': 'não resolvida',
  '无': 'nenhuma',
  '声明模型 {count} 个': '{count} modelos declarados',
  '失败：{error}': 'Falha: {error}',
  '宿主缓存的是 {cached} 个，与本版本的 {live} 个不一致。缓存只在写回成功时刷新，而写回要抢 profile 的写锁；上面的数字以本版本目录为准。':
    'O DSH tem {cached} em cache, diferente dos {live} desta versão. O cache só é atualizado quando a gravação funciona, e gravar exige acesso exclusivo ao perfil; o número acima segue o catálogo desta versão.',
  'GitHub 仓库 · 欢迎 Star ★': 'Repositório no GitHub · Stars são bem-vindas ★',
  '文档': 'Documentação',
  '反馈问题': 'Relatar um problema',

  // ── AccountsCard ───────────────────────────────────────────────────────
  '宿主拒绝了这次修改，请检查填写内容':
    'O DSH rejeitou esta alteração; verifique os dados preenchidos',
  '未能确认写入结果：通道可能未就绪，请刷新后核对账号列表':
    'Não foi possível confirmar a gravação: o canal pode não estar pronto; atualize e confira a lista de contas',
  '{message}（通道状态：{state}）': '{message} (estado do canal: {state})',
  '请输入账号名称': 'Digite um nome para a conta',
  '请输入 API Key': 'Digite uma chave de API',
  '已添加账号，请确认已保存': 'Conta adicionada; confirme se foi salva',
  '请输入新的 API Key': 'Digite a nova chave de API',
  '已更新 Key': 'Chave atualizada',
  '重命名': 'Renomear',
  '新名称': 'Novo nome',
  '保存名称': 'Salvar nome',
  '已更新名称': 'Nome atualizado',
  '暂无用量记录（近 30 天）': 'Sem uso registrado (últimos 30 dias)',
  '额度配置': 'Configurar cota',
  '工作空间 ID（用于读取该账号 5h/7d 额度）': 'ID do espaço de trabalho (para ler cota 5h/7d desta conta)',
  '控制台会话 Token（留空保持不变）': 'Token de sessão do console (deixe em branco para manter)',
  '已保存独立会话凭据（引用：{ref}）。Token 仅存放在宿主凭据服务中。': 'Credencial de sessão salva para esta conta (ref: {ref}). O token fica apenas no cofre do host.',
  '未配置独立会话凭据；填写后会保存到宿主凭据服务并自动查询该账号的 5h/7d 额度。': 'Sem credencial de sessão configurada; ao preencher, ela é salva no cofre do host e consulta automaticamente a cota 5h/7d desta conta.',
  '保存额度配置': 'Salvar cota',
  '已保存额度配置': 'Configuração de cota salva',
  '在线获取': 'Buscar online',
  '查询中…': 'Buscando…',
  '未在 models.dev 或 OpenRouter 找到 {model} 的规格': 'Não foram encontradas especificações para {model} no models.dev ou OpenRouter',
  '已从 {source}（{matched}）获取规格，核对后点「保存」': 'Obtido de {source} ({matched}); revise e clique em Salvar',
  '检查额度': 'Verificar cota',
  '查询额度中…': 'Verificando…',
  '正在查询各账号的 5h/7d 额度…': 'Verificando cota 5h/7d das contas configuradas…',
  '先点账号上的「额度配置」填写 workspaceId 和会话 Token，或开启本机 OpenDesign 登录凭证。': 'Clique em "Configurar cota" em uma conta para informar o workspaceId e o token de sessão, ou ative o login local do OpenDesign.',
  '已从 {source}（{matched}）更新 {model}': '{model} atualizado via {source} ({matched})',
  '未在 models.dev 或 OpenRouter 找到未收录模型的规格': 'Nenhuma especificação encontrada no models.dev ou OpenRouter para os modelos não catalogados',
  '已在线更新 {updated} / {total} 个未收录模型': '{updated} / {total} modelos não catalogados atualizados online',
  '自动补全 ({count})': 'Preencher online ({count})',
  '搜索模型名称或 ID…': 'Buscar modelo por nome ou ID…',
  '按厂商筛选': 'Filtrar por empresa',
  '全部': 'Todos',
  '其他': 'Outros',
  '没有匹配的模型': 'Nenhum modelo encontrado',
  '清除筛选': 'Limpar filtros',
  '账号': 'Contas',
  '每个账号是一份独立的 OpenDesign 订阅。同一工作空间内的多个 Key 共享同一份额度，因此多账号的意义是「多买几份 Go」，而不是「一个订阅拆成几把钥匙」。':
    'Cada conta é uma assinatura OpenDesign independente. As chaves do mesmo espaço de trabalho compartilham a cota. Para ampliar a cota, use contas com assinaturas separadas.',
  '{count} 个 · 当前 {name}': '{count} no total · atual: {name}',
  '未配置': 'não configurado',
  '当前': 'Atual',
  '设为当前': 'Definir como atual',
  '取消': 'Cancelar',
  '更换 Key': 'Trocar chave',
  '移除': 'Remover',
  '新的 API Key': 'Nova chave de API',
  '保存 Key': 'Salvar chave',
  '账号名称': 'Nome da conta',
  '例如：主账号': 'Ex.: Conta principal',
  '工作空间 ID（可选，仅用于以后读取额度）':
    'ID do espaço de trabalho (opcional, usado apenas para ler a cota depois)',
  'Key 由宿主凭据服务保存，页面不会回显已保存的密钥；引用名由插件自动分配。':
    'O DSH guarda a chave e o plugin gera o nome de referência. Esta página não exibe as chaves salvas.',
  '保存中…': 'Salvando…',
  '确认': 'Confirmar',
  '添加账号': 'Adicionar conta',
  '已达 {max} 个账号上限': 'Limite de {max} contas atingido',

  // ── ModelsCard ─────────────────────────────────────────────────────────
  '宿主拒绝了这次修改': 'O DSH rejeitou esta alteração',
  '已启用 {model}': '{model} ativado',
  '已停用 {model}': '{model} desativado',
  '上下文窗口需为 {min}–{max} 之间的整数':
    'A janela de contexto deve ser um inteiro entre {min} e {max}',
  '输出上限需为 {min}–{max} 之间的整数':
    'O limite de saída deve ser um inteiro entre {min} e {max}',
  '已恢复 {model} 的官方参数': 'Parâmetros oficiais de {model} restaurados',
  '已保存 {model} 的参数': 'Parâmetros de {model} salvos',
  '可用模型': 'Modelos disponíveis',
  '{count} 个': '{count} modelos',
  '关闭后该模型不再出现在会话的模型选择器里，但仍可用 API 直接调用。参数默认值取自各厂商公布的模型规格，留空即沿用。':
    'Desative um modelo para ocultá-lo nas conversas. Ele continua disponível pela API. Campos em branco usam os valores do fabricante.',
  '可用输入 = 上下文 − min(输出上限, 上下文/4)。网关按「输入 + max_tokens ≤ 上下文」判超限，而会话界面只量输入，把这个差额算进去才不会在长对话里突然被拒。':
    'A entrada disponível é o contexto menos o menor valor entre o limite de saída e ¼ do contexto. O gateway recusa pedidos quando a entrada somada a max_tokens ultrapassa o contexto.',
  '在模型列表中停用 {model}': 'Desativar {model} na lista de modelos',
  '在模型列表中启用 {model}': 'Ativar {model} na lista de modelos',
  '上下文 {value}': 'Contexto {value}',
  '（可用输入 {value}）': ' (entrada disponível {value})',
  '输出 {value}': 'saída {value}',
  '（已改）': '(alterado)',
  '参数未收录': 'parâmetros não catalogados',
  '改参数': 'Editar parâmetros',
  '插件未收录该模型的官方规格，上面是通用默认值（上下文 1M、输出 128K、全部思考档位）。请按厂商文档核对后点「改参数」修改；改过的值不再显示此提示。':
    'Este plugin não tem as especificações oficiais deste modelo; os valores acima são padrões genéricos (contexto 1M, saída 128K, todos os níveis de raciocínio). Confira a documentação do fabricante e clique em “Editar parâmetros”; valores alterados não exibem mais este aviso.',
  '上下文窗口': 'Janela de contexto',
  '输出上限 max_tokens': 'Limite de saída (max_tokens)',
  '保存': 'Salvar',
  '两项都留空 = 恢复官方值':
    'Deixe os dois campos em branco para restaurar os valores oficiais.',

  // ── QuotaCard ──────────────────────────────────────────────────────────
  '{label}额度': 'Cota de {label}',
  '此窗口未返回可用限额（已用 {used} / 限额 {limit}）':
    'Esta janela não retornou limite disponível (usado {used} / limite {limit})',
  '{label}额度剩余百分比': 'Percentual restante da cota de {label}',
  '剩余 {percent}%': '{percent}% restante',
  '剩余 {left} / {limit}': 'Restante {left} / {limit}',
  '（已用 {used}）': ' (usado {used})',
  '· 照此速率约 {days} 天用完':
    '· acaba em cerca de {days} dias neste ritmo',
  '不足 1': 'menos de 1',
  '订阅额度': 'Cota da assinatura',
  '正在读取额度…': 'Lendo a cota…',
  '勾选下方「使用本机 OpenDesign 的登录凭证」后即可显示真实的 5 小时 / 7 天额度。':
    'Ative “Usar as credenciais de login do OpenDesign local” abaixo para exibir a cota real de 5 horas / 7 dias.',
  '尚未读取。': 'Ainda não lido.',
  '读取失败': 'Falha na leitura',
  ' · 额度用尽后按量付费': ' · pagamento por uso após esgotar a cota',
  ' · 周期至 {date}': ' · período até {date}',
  '部分数据缺失：{error}': 'Alguns dados estão faltando: {error}',
  '读取于 {time}': 'Lido às {time}',
  '立即读取一次额度（约需 2 秒）':
    'Ler a cota agora (leva cerca de 2 segundos)',
  '读取中…': 'Lendo…',
  '刷新': 'Atualizar',
  '钱包余额': 'Saldo da carteira',
  '并发 10（按 2026-10-19 官方口径）':
    'Concorrência 10 (critério oficial de 2026-10-19)',
  '本周期已扣 {usd} 美元（按 {rate} credits = $1 折算）':
    'Cobrado neste período: ${usd} (convertido a {rate} créditos = $1)',
  '经本插件 {usd} 美元（按厂商单价估算，不含官方客户端与其他工具）':
    '${usd} por este plugin (estimado pelos preços do fabricante, sem o cliente oficial e outras ferramentas)',

  // ── BillingCard ────────────────────────────────────────────────────────
  '套餐对账': 'Conciliação do plano',
  '尚未读取额度，无法对账。':
    'A cota ainda não foi lida; não há o que conciliar.',
  '官方宣传额度与插件实测成本分开列，二者口径不同。':
    'A franquia anunciada oficialmente e o custo medido pelo plugin aparecem separados; são critérios diferentes.',
  '月总额度 {spent} / {cap}': 'Total mensal {spent} / {cap}',
  '（{percent}%）': ' ({percent}%)',
  '按当前速率外推，整月约 {usd}':
    'No ritmo atual, a projeção do mês é cerca de {usd}',
  '（相当于月额度的 {percent}%）': ' ({percent}% da franquia mensal)',
  '— 外推值，仅作参考': '— projeção, apenas para referência',
  '月总额度取官方页的宣传值；窗口读数按 10,000 credits/美元折算，两者相差约 3.7 倍，口径以窗口为准（见 docs/quota.md）':
    'A franquia mensal usa o valor anunciado na página oficial; as leituras das janelas são convertidas a 10.000 créditos por dólar, cerca de 3,7× de diferença — vale o que a janela mostra (veja docs/quota.md)',
  '对齐当前周期': 'Alinhar período atual',
  '等价 API 成本（仅供参考）': 'Custo equivalente de API (apenas referência)',
  '实测 {value}': 'Medido {value}',
  '暂无数据': 'Sem dados',
  '按各厂商公开单价估算；套餐按 credits 计费且缓存输入占比不同，此值仅供参考，不代表账单。':
    'Estimado pelos preços públicos de cada fabricante; o plano é cobrado em créditos e a proporção de entrada em cache varia, então este valor é apenas referência e não representa a fatura.',
  '自 {at} 起的增量': 'Aumento desde {at}',
  '套餐 {plan} · 实测 {measured}': 'Plano {plan} · medido {measured}',
  ' · 比值 {ratio}': ' · proporção {ratio}',
  '{month}月{day}日 {hour}:{minute}': '{day}/{month} {hour}:{minute}',

  // ── UsageCard ──────────────────────────────────────────────────────────
  '本地用量': 'Uso local',
  '还没有通过本插件发出的请求。这里只统计经本插件路由的调用，其他 provider 与 OpenDesign 官方客户端的用量不计入。':
    'Ainda não há requisições feitas por este plugin. Aqui só contam as chamadas roteadas por este plugin; o uso de outros provedores e do cliente oficial do OpenDesign não entra.',
  '本地用量 · 近 30 天': 'Uso local · últimos 30 dias',
  '本次有 {count} 次请求未计入金额。':
    '{count} requisições ficaram fora da estimativa de custo.',
  '{count} 次请求 · 估算 {cost}': '{count} requisições · estimativa de {cost}',
  '另有 {count} 次历史调用（{cost}）未经过本插件，从会话日志补算。':
    'Além disso, {count} chamadas anteriores ({cost}) que não passaram por este plugin, recuperadas dos logs de sessão.',
  '这些是插件做出来之前，用 DSH 自定义模型直连 OpenDesign 的消耗；缓存读 {k}k token 已计入。':
    'São de antes da existência do plugin, usando um modelo personalizado do DSH ligado direto ao OpenDesign; {k}k tokens de leitura de cache já estão incluídos.',
  '模型': 'Modelo',
  '输入 / 输出': 'Entrada / Saída',
  '请求': 'Requisições',
  '估算': 'Estimativa',
  '未定价': 'Sem preço',
  '金额按官方公开价目表的': 'Os valores são estimados com base na ',
  '基础档': 'faixa básica',
  '估算：超出阶梯阈值的请求会被低估；标「未定价」的模型只计 token，不计金额。这不是账单，实际扣费以 OpenDesign 控制台为准。':
    ' da tabela pública oficial de preços: requisições acima do limite de cada faixa são subestimadas; modelos marcados como “Sem preço” contam tokens, mas não dinheiro. Isto não é uma fatura; a cobrança real é a do console do OpenDesign.',

  // ── UsagePill ──────────────────────────────────────────────────────────
  '{name} 额度': 'Cota do {name}',
  '更新于 {time}': 'Atualizado às {time}',
  '上次读取失败，显示的是更早的读数':
    'A última leitura falhou; exibindo uma leitura anterior',
  '每 5 分钟自动读取': 'Lido automaticamente a cada 5 minutos',
  '刷新额度': 'Atualizar cota',

  // ── route-explanation ──────────────────────────────────────────────────
  '「启用 OpenDesign Go」开关是关的，打开它即可':
    'A chave “Ativar OpenDesign Go” está desligada; basta ligá-la',
  '凭据 {ref} 没有解析到，检查 API Key 是否已保存':
    'As credenciais {ref} não foram resolvidas; verifique se a chave de API foi salva',
  '（未配置）': '(não configurado)',
  '插件条目可能没有完整注册：profile 的 dsh.profile.bundles 缺少 dsh-opendesign-multi-language，卸载后重装一次':
    'A entrada do plugin pode não estar totalmente registrada: o dsh.profile.bundles do perfil não tem dsh-opendesign-multi-language; desinstale e reinstale uma vez',
  '宿主报告：{error}': 'O DSH informa: {error}',
  '模型没有注册，会话的模型选择器里看不到它们':
    'Os modelos não estão registrados e não aparecem no seletor de modelos das conversas',

  // ── update-controller ──────────────────────────────────────────────────
  '该版本要求的 DSH 版本高于当前运行版本':
    'Esta versão exige um DSH mais novo que o atual',
  '宿主不允许本页面管理这个包':
    'O DSH não permite que esta página gerencie este pacote',
  '宿主认为这个包不能移除': 'O DSH considera este pacote não removível',
  '这个版本刚发布，尚未通过 pnpm 的最短发布时长检查；等几小时后再试':
    'Esta versão acabou de ser publicada e ainda não passou da verificação de idade mínima do pnpm; tente novamente em algumas horas',
  '宿主拒绝：{code}': 'Host recusou: {code}',
  '宿主未说明原因': 'O DSH não informou o motivo',
  '已装好 {version}，重启 DSH 后生效':
    'Instalado {version}; reinicie o DSH para aplicar',
  '已更新到 {version}': 'Atualizado para {version}',
  '装不上 {to}：{reason}': 'Não foi possível instalar {to}: {reason}',
  '卸载 {from} 失败，未做改动：{reason}':
    'Falha ao remover {from}; nada foi alterado: {reason}',
  '更新到 {to} 失败，已恢复 {from}：{reason}':
    'Falha ao atualizar para {to}; {from} foi restaurado: {reason}',
  '宿主未提供插件管理器（remote.pluginManager）':
    'O DSH não forneceu o gerenciador de plugins (remote.pluginManager)',
  '读不到可用版本（{problem}）：{reason}':
    'Não foi possível ler as versões disponíveis ({problem}): {reason}',
  'registry 上没有比 {installed} 更新的 {version}':
    'O registry não tem a versão {version} mais nova que {installed}',
  '{version} 要求的 DSH 版本高于当前运行版本':
    'A versão {version} exige um DSH mais novo que o atual',
  '更新失败：{error}': 'Falha na atualização: {error}',
  '卸载当前版本失败，未做改动：{reason}':
    'Falha ao remover a versão atual; nada foi alterado: {reason}',
  '从 GitHub 安装失败：{reason}': 'Falha na instalação pelo GitHub: {reason}',
  '从 GitHub 安装失败，已恢复 {removed}：{reason}':
    'Falha na instalação pelo GitHub; {removed} foi restaurado: {reason}',
  '从 GitHub 安装失败，且恢复 {removed} 也失败（{restore}）——请在插件管理里重装':
    'Falha na instalação pelo GitHub e também ao restaurar {removed} ({restore}) — reinstale pelo gerenciador de plugins',
  '从 GitHub 安装失败（{reason}），且无法恢复 {removed}（{detail}）——请在插件管理里重装':
    'Falha na instalação pelo GitHub ({reason}) e não foi possível restaurar {removed} ({detail}) — reinstale pelo gerenciador de plugins',

  // ── usage-format ───────────────────────────────────────────────────────
  '{days} 天': '{days} dias',
  '{hours} 小时': '{hours} horas',
  '{minutes} 分钟': '{minutes} minutos',
  '重置时间未知': 'Horário de renovação desconhecido',
  '即将重置': 'Renova em breve',
  '{days}天 {hours}小时后重置': 'Renova em {days}d {hours}h',
  '{hours}小时 {rest}分后重置': 'Renova em {hours}h {rest}min',
  '{rest}分钟后重置': 'Renova em {rest} min',
  '刚刚': 'agora mesmo',
  '{minutes} 分钟前': 'há {minutes} minutos',
  '{hours} 小时前': 'há {hours} horas',
  '{days} 天前': 'há {days} dias',
}

/** Chinese renders the source keys unchanged (with placeholders filled). */
export const zh: Record<string, string> = Object.fromEntries(
  Object.keys(en).map((key) => [key, key]),
)

let active: UiLocale = 'zh'
const listeners = new Set<() => void>()

/**
 * Map a DSH locale tag (or browser language) to the shipped copy.
 * @param tag - BCP 47-style language tag, e.g. `pt`, `pt-BR`, `zh-CN`, `en`.
 * @returns the matching dictionary id; anything unsupported falls back to English.
 */
export function mapLocale(tag: string | undefined): UiLocale {
  const lower = (tag ?? '').toLowerCase()
  if (lower.startsWith('zh')) return 'zh'
  if (lower.startsWith('pt')) return 'pt'
  return 'en'
}

/** Current UI language of this plugin. */
export function getUiLocale(): UiLocale {
  return active
}

/** Switch the UI language and notify mounted components. */
export function setUiLocale(locale: UiLocale): void {
  if (locale === active) return
  active = locale
  for (const listener of listeners) listener()
}

/** Subscribe to UI language changes (for `useSyncExternalStore`). */
export function subscribeUiLocale(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/**
 * Translate a source string (the Chinese copy) into the active language.
 * @param key - Chinese source string, with `{name}` placeholders where dynamic.
 * @param params - values for the placeholders.
 * @returns the translated text, falling back to the key itself.
 */
export function t(key: string, params?: Record<string, string | number>): string {
  const table = active === 'en' ? en : active === 'pt' ? pt : undefined
  return interpolate(table?.[key] ?? key, params)
}
