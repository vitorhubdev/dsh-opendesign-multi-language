window.__ModuleLoader__.load({ id: "dsh-opendesign-multi-language", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.ts
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// src/config-contract.ts
var PROVIDER_ID = "dsh-opendesign-go";
var DISPLAY_NAME = "OpenDesign Go";
var PLUGIN_VERSION = "0.2.10";
var PROFILE_ENTRY_ID = "opendesign-go";
var DEFAULT_API_KEY_ENV = "OPENDESIGN_API_KEY";
var PROTOCOL_IDS = ["chat", "responses", "anthropic"];
var PROTOCOL_LABELS = {
  chat: "Chat Completions",
  responses: "Responses",
  anthropic: "Anthropic"
};

// src/client/accounts-controller.ts
var REQUIRED_REMOTES = ["remote.credentials", "remote.settings"];
function unwrap(result) {
  if (result.ok) return result.value;
  const detail = result.error instanceof Error ? result.error.message : String(result.error);
  throw new Error(detail);
}
function accountCommands(ctx) {
  let stage = "mounting";
  let credentials;
  let settings;
  const ready = ctx.inject(REQUIRED_REMOTES, (remoteCtx) => {
    const remote = remoteCtx.remote;
    credentials = remote.credentials;
    settings = remote.settings;
    stage = credentials === void 0 || settings === void 0 ? "namespaces present but methods missing" : "ready";
  });
  const readEntry = async () => {
    if (settings === void 0) return void 0;
    const described = unwrap(await settings.describe());
    return described.namespaces.find((row) => row.ns === PROFILE_ENTRY_ID);
  };
  const writeEntry = async (patch) => {
    if (settings === void 0) return "unknown";
    try {
      const current = await readEntry();
      if (current === void 0) return "rejected";
      unwrap(await settings.update(PROFILE_ENTRY_ID, patch, current.revision));
      return "applied";
    } catch (error) {
      ctx.logger.warn?.(`llm-opendesign-go: settings write failed (${String(error)})`);
      return "unknown";
    }
  };
  const execute = async (command) => {
    if (credentials === void 0 || settings === void 0) return "unknown";
    let accounts = [];
    let selected = "";
    try {
      const row = await readEntry();
      accounts = row?.value?.accounts ?? [];
      selected = row?.value?.apiKeyEnv ?? "";
      if (row === void 0) {
        stage = `entry "${PROFILE_ENTRY_ID}" absent from describe()`;
        return "unknown";
      }
    } catch (error) {
      stage = `describe failed: ${String(error)}`;
      ctx.logger.warn?.(`llm-opendesign-go: could not read settings (${String(error)})`);
      return "unknown";
    }
    try {
      if (command.kind === "add") {
        if (accounts.some((account2) => account2.id === command.id)) return "applied";
        const used = new Set(accounts.map((account2) => account2.apiKeyEnv));
        let index = 0;
        while (used.has(`OPENDESIGN_ACCOUNT_${index + 1}`)) index += 1;
        const ref = `OPENDESIGN_ACCOUNT_${index + 1}`;
        unwrap(await credentials.set(ref, command.key));
        const account = {
          id: command.id,
          name: command.name,
          apiKeyEnv: ref,
          ...command.workspaceId === void 0 ? {} : { workspaceId: command.workspaceId }
        };
        return await writeEntry({
          accounts: [...accounts, account],
          apiKeyEnv: selected.length === 0 ? ref : selected
        });
      }
      if (command.kind === "remove") {
        const removed = accounts.find((account) => account.apiKeyEnv === command.ref);
        const next = accounts.filter((account) => account.apiKeyEnv !== command.ref);
        if (next.length === 0) return "rejected";
        const first = next[0];
        if (first === void 0) return "rejected";
        const keep = next.some((account) => account.apiKeyEnv === selected) ? selected : first.apiKeyEnv;
        const result = await writeEntry({ accounts: next, apiKeyEnv: keep });
        if (result === "applied") {
          try {
            unwrap(await credentials.unset(command.ref));
          } catch {
          }
          if (removed?.sessionRef !== void 0 && removed.sessionRef.length > 0) {
            try {
              unwrap(await credentials.unset(removed.sessionRef));
            } catch {
            }
          }
        }
        return result;
      }
      if (command.kind === "select") {
        if (!accounts.some((account) => account.apiKeyEnv === command.ref)) return "rejected";
        return await writeEntry({ apiKeyEnv: command.ref });
      }
      if (command.kind === "rename") {
        const existing = accounts.find((account) => account.apiKeyEnv === command.ref);
        if (existing !== void 0) {
          return await writeEntry({
            accounts: accounts.map((account) => account.apiKeyEnv === command.ref ? { ...account, name: command.name } : account)
          });
        }
        if (command.ref === selected && accounts.length === 0) {
          return await writeEntry({
            accounts: [{ id: `legacy:${command.ref}`, name: command.name, apiKeyEnv: command.ref }]
          });
        }
        return "rejected";
      }
      if (command.kind === "replace-key") {
        unwrap(await credentials.set(command.ref, command.key));
        return "applied";
      }
      if (command.kind === "set-quota") {
        const derivedSessionRef = `${command.ref}_SESSION`;
        let nextSessionRef;
        if (command.session !== void 0 && command.session.length > 0) {
          unwrap(await credentials.set(derivedSessionRef, command.session));
          nextSessionRef = derivedSessionRef;
        }
        const applyPatch = (account) => {
          const { workspaceId: _oldWs, sessionRef: _oldSr, ...rest } = account;
          const ws = command.workspaceId !== void 0 ? command.workspaceId.trim() : account.workspaceId;
          const sr = nextSessionRef ?? account.sessionRef;
          return {
            ...rest,
            ...ws !== void 0 && ws.length > 0 ? { workspaceId: ws } : {},
            ...sr !== void 0 && sr.length > 0 ? { sessionRef: sr } : {}
          };
        };
        if (accounts.some((account) => account.apiKeyEnv === command.ref)) {
          return await writeEntry({
            accounts: accounts.map((account) => account.apiKeyEnv === command.ref ? applyPatch(account) : account)
          });
        }
        if (command.ref === selected && accounts.length === 0) {
          return await writeEntry({
            accounts: [applyPatch({ id: `legacy:${command.ref}`, name: "", apiKeyEnv: command.ref })]
          });
        }
        return "rejected";
      }
      return await writeEntry({ autoSwitch: command.value });
    } catch (error) {
      ctx.logger.warn?.(`llm-opendesign-go: account command failed (${String(error)})`);
      return "unknown";
    }
  };
  return { execute, state: () => stage, ready };
}

// src/update-check.ts
var PACKAGE_NAME = "dsh-opendesign-multi-language";
var GITHUB_OWNER = "vitorhubdev";
var REGISTRY_LATEST_URL = `https://registry.npmjs.org/${PACKAGE_NAME}/latest`;
var GITHUB_TAGS_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${PACKAGE_NAME}/tags?per_page=30`;
function compareVersions(left, right) {
  const parse = (value) => (value.split("-")[0] ?? "").split(".").map((part) => {
    const parsed = Number.parseInt(part, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  });
  const a = parse(left);
  const b = parse(right);
  const length = Math.max(a.length, b.length);
  for (let index = 0; index < length; index += 1) {
    const diff = (a[index] ?? 0) - (b[index] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}
function textOf(value) {
  return typeof value === "string" && value.length > 0 ? value : void 0;
}
function parseVersionLine(raw, current = PLUGIN_VERSION) {
  const empty = {
    current,
    npm: void 0,
    github: void 0,
    checkedAt: void 0,
    aheadOf: [],
    stale: false,
    writtenBy: void 0
  };
  if (raw === void 0 || raw.length === 0) return empty;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return empty;
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return empty;
  const row = parsed;
  const written = textOf(row.current);
  if (written === void 0) return empty;
  const npm = textOf(row.npm) ?? textOf(row.latest);
  const github = textOf(row.github) ?? textOf(row.githubLatest);
  const checkedAt = textOf(row.checkedAt);
  if (written !== current) {
    return { ...empty, stale: true, writtenBy: written };
  }
  const aheadOf = [];
  if (npm !== void 0 && compareVersions(npm, current) > 0) aheadOf.push("npm");
  if (github !== void 0 && compareVersions(github, current) > 0) aheadOf.push("github");
  return { current, npm, github, checkedAt, aheadOf, stale: false, writtenBy: void 0 };
}
function versionStateOf(line) {
  if (line.aheadOf.length > 0) return "outdated";
  if (line.npm !== void 0 && line.github !== void 0) return "current";
  return "unknown";
}

// src/client/i18n.ts
var import_react = require("react");

// src/client/i18n-core.ts
function interpolate(template, params) {
  if (params === void 0) return template;
  return template.replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(params, name) ? String(params[name]) : match);
}
var en = {
  "\u5DF2\u542F\u7528": "Enabled",
  "\u5DF2\u505C\u7528": "Disabled",
  "1 \u6B21\u8BF7\u6C42 \xB7 \u4F30\u7B97 {cost}": "1 request \xB7 estimated {cost}",
  "\u672C\u6B21\u6709 1 \u6B21\u8BF7\u6C42\u672A\u8BA1\u5165\u91D1\u989D\u3002": "1 request was excluded from the cost estimate.",
  "API \u5BC6\u94A5": "API key",
  "\u5DF2\u5C31\u7EEA": "ready",
  "\u8FDE\u63A5\u4E2D": "connecting",
  "\u670D\u52A1\u65B9\u6CD5\u4E0D\u53EF\u7528": "service methods unavailable",
  "1 \u4E2A": "1 model",
  "\u58F0\u660E\u6A21\u578B 1 \u4E2A": "1 model advertised",
  "1 \u5929": "1 day",
  "1 \u5C0F\u65F6": "1 hour",
  "1 \u5206\u949F": "1 minute",
  "1 \u5929\u524D": "1 day ago",
  "1 \u5C0F\u65F6\u524D": "1 hour ago",
  "1 \u5206\u949F\u524D": "1 minute ago",
  // ── Section ────────────────────────────────────────────────────────────
  "\u9009\u62E9\u4F1A\u8BDD\u4E2D\u663E\u793A\u7684 OpenDesign Go \u6A21\u578B\uFF0C\u5E76\u8C03\u6574\u5176\u8BBE\u7F6E\u3002": "Choose which OpenDesign Go models appear in conversations, and adjust their settings.",
  "\u5E38\u89C4": "General",
  "\u8D26\u53F7\u4E0E\u6A21\u578B": "Accounts & models",
  "\u7528\u91CF\u4E0E\u989D\u5EA6": "Usage & quota",
  "\u8BCA\u65AD": "Diagnostics",
  "\u672C\u673A {version}": "Local {version}",
  "\u672A\u77E5": "unknown",
  "\u6709\u65B0\u7248\u672C": "Update available",
  "\u5DF2\u662F\u6700\u65B0": "Up to date",
  "\u65E0\u6CD5\u68C0\u67E5\u66F4\u65B0": "Unable to check for updates",
  "\u66F4\u65B0\u4E2D\u2026": "Updating\u2026",
  "\u4E00\u952E\u66F4\u65B0": "Update now",
  "\u5B89\u88C5\u4E2D\u2026": "Installing\u2026",
  "\u4ECE GitHub \u88C5": "Install from GitHub",
  "\u5FEB\u7167\u7531 {by} \u5199\u5165\uFF0C\u8FDC\u7AEF\u6570\u5B57\u6682\u4E0D\u53EF\u7528": "Snapshot written by {by}; remote figures are unavailable right now",
  "\u4E0A\u6B21\u68C0\u67E5\uFF1A{ago}": "Last checked: {ago}",
  "\u66F4\u65B0\u901A\u9053\uFF1A{state}": "Update channel: {state}",
  "\u6B63\u5728\u8BFB\u53D6\u914D\u7F6E\u2026": "Loading configuration\u2026",
  "\u91CD\u65B0\u52A0\u8F7D": "Reload",
  "\u26A0 \u5BBF\u4E3B\u6CA1\u6709\u6CE8\u518C\u672C\u63D2\u4EF6\u7684\u914D\u7F6E\u9879": "\u26A0 The host has not registered this plugin's configuration entry",
  "\u6700\u53EF\u80FD\u662F": "Most likely ",
  "\u63D2\u4EF6\u6CA1\u6709\u6FC0\u6D3B": "the plugin is not active",
  "\uFF1A\u914D\u7F6E\u503C\u4E0E\u5DF2\u88C5\u7248\u672C\u4E0D\u5339\u914D\u65F6\uFF0C\u5BBF\u4E3B\u4F1A\u62D2\u7EDD\u52A0\u8F7D\u6574\u6761\u914D\u7F6E\uFF0C\u5E76\u5728\u65E5\u5FD7\u7559\u4E0B ": ": when the configuration does not match the installed version, the host refuses to load the whole entry and leaves ",
  "\u672C\u7248\u672C\u652F\u6301\u7684\u534F\u8BAE\u503C\u662F ": "The protocol values this version supports are ",
  "\uFF0C\u53EF\u4E0E profile \u91CC\u7684 ": ", which you can compare with ",
  " \u6BD4\u5BF9\u3002": " in the profile.",
  "\u63D2\u4EF6\u521A\u88C5\u5B8C\u8FD8\u6CA1\u91CD\u542F\u684C\u9762\u7AEF\u2014\u2014\u5237\u65B0\u754C\u9762\u4E0D\u751F\u6548\u3002": "The plugin was just installed and the desktop app hasn't been restarted \u2014 refreshing the page won't help.",
  "profile \u7684": "The profile's",
  "\u7F3A\u5C11": "is missing",
  "\u3002": ". ",
  "\uFF0C\u6216\u8BE5\u6761\u76EE\u88AB\u7981\u7528\u3002": ", or that entry is disabled.",
  "\u786E\u8BA4\u65B9\u6CD5\uFF1A\u5728\u5BBF\u4E3B\u65E5\u5FD7\uFF08": "To confirm, search the host log (",
  "\uFF09\u91CC\u641C": ") for ",
  "\u4E0E": " and ",
  "\u3002\u8BCA\u65AD\uFF1A": ". Diagnostics: ",
  "\u6700\u65B0\u72B6\u6001\u89C1\u9875\u9762\u4E0B\u65B9\u7684\u300C\u8DEF\u7531\u72B6\u6001\u300D\u3002": "See \u201CRoute status\u201D at the bottom of this page for the latest state.",
  "\u542F\u7528 OpenDesign Go": "Enable OpenDesign Go",
  "\u5173\u95ED\u540E\uFF0C\u672C\u63D2\u4EF6\u63D0\u4F9B\u7684\u6A21\u578B\u4F1A\u4ECE\u4F1A\u8BDD\u9009\u62E9\u5668\u4E2D\u79FB\u9664\u3002": "When off, the models provided by this plugin are removed from the conversation model picker.",
  "\u5728\u8F93\u5165\u6846\u65C1\u663E\u793A\u989D\u5EA6": "Show quota next to the input box",
  "\u59CB\u7EC8\u663E\u793A 5 \u5C0F\u65F6\u4E0E 7 \u5929\u7684\u5269\u4F59\u989D\u5EA6\uFF0C\u70B9\u5F00\u53EF\u770B\u6BCF\u6761\u7A97\u53E3\u7684\u660E\u7EC6\u4E0E\u94B1\u5305\u4F59\u989D\u3002": "Always show the remaining 5-hour and 7-day quota; click to see each window's details and the wallet balance.",
  "\u63A5\u53E3\u534F\u8BAE": "Interface protocol",
  "\u4E09\u6761\u534F\u8BAE\u7531\u540C\u4E00\u7F51\u5173\u63D0\u4F9B\u3001\u8BA1\u8D39\u76F8\u540C\u3002Chat Completions \u4E0E Anthropic \u90FD\u8FD4\u56DE\u6A21\u578B\u81EA\u5DF1\u7684\u5B8C\u6574\u601D\u7EF4\u94FE\uFF1BResponses \u53EA\u8FD4\u56DE\u88AB\u6539\u5199\u7684\u6458\u8981\uFF0C\u4E14\u9884\u7B97\u7D27\u5F20\u65F6\u7A7A\u56DE\u7B54\u7565\u591A\u3002": "All three protocols are served by the same gateway and billed the same. Chat Completions and Anthropic both return the model's full chain of thought; Responses returns only a rewritten summary, and with a tight budget it tends to give empty answers more often.",
  "\u989D\u5EA6\u6765\u6E90": "Quota source",
  "\u51B3\u5B9A 5 \u5C0F\u65F6 / 7 \u5929\u989D\u5EA6\u4ECE\u54EA\u91CC\u8BFB\u53D6\u3002": "Choose where the 5-hour / 7-day quota is read from.",
  "\u672C\u673A\u767B\u5F55": "Local login",
  "\u4F1A\u8BDD\u51ED\u636E": "Session credentials",
  "\u4F7F\u7528\u672C\u673A OpenDesign \u7684\u767B\u5F55\u51ED\u8BC1": "Use the local OpenDesign login credentials",
  "\u88C5\u8FC7\u5E76\u767B\u5F55\u8FC7 OpenDesign \u684C\u9762\u7AEF\u65F6\uFF0C\u52FE\u9009\u5373\u53EF\u8BFB\u5230\u771F\u5B9E\u989D\u5EA6\uFF0C\u65E0\u9700\u518D\u586B\u51ED\u636E\u3002\u53EA\u7528 API Key \u5C31\u4FDD\u6301\u5173\u95ED\u3002": "If you have installed and signed in to the OpenDesign desktop app, turn this on to read the real quota without entering credentials. Leave it off if you only use an API key.",
  "\u8BFB\u53D6\u65B9\u5F0F\uFF1A\u8C03\u7528 OpenDesign \u684C\u9762\u7AEF\u81EA\u5E26\u7684 vela \u547D\u4EE4\u884C\u3002\u8BE5\u547D\u4EE4\u662F\u5B98\u65B9\u79C1\u6709\u63A5\u53E3\uFF0C\u82E5 OpenDesign \u5347\u7EA7\u540E\u683C\u5F0F\u53D8\u5316\uFF0C\u8FD9\u91CC\u4F1A\u663E\u793A\u5931\u8D25\u539F\u56E0\u800C\u4E0D\u662F\u7ED9\u51FA\u9519\u8BEF\u6570\u5B57\u3002": "How it reads: it calls the vela command-line tool bundled with the OpenDesign desktop app. That command is a private official interface; if its format changes after an OpenDesign update, this page shows the failure reason instead of wrong numbers.",
  "\u8DEF\u7531\u72B6\u6001": "Route status",
  "\u672C\u63D2\u4EF6\u5728\u5BBF\u4E3B\u91CC\u7684\u6CE8\u518C\u7ED3\u679C\uFF0C\u4E0E\u989D\u5EA6\u65E0\u5173\u3002": "How this plugin registered in the host; unrelated to quota.",
  "\u5DF2\u6CE8\u518C": "Registered",
  "\u672A\u6CE8\u518C": "Not registered",
  "\u5BBF\u4E3B\u5C1A\u672A\u4E0A\u62A5\u8DEF\u7531\u72B6\u6001\u3002\u91CD\u542F\u540E\u82E5\u4ECD\u4E3A\u7A7A\uFF0C\u8BF4\u660E\u63D2\u4EF6\u672A\u5B8C\u6210\u6FC0\u6D3B\u3002": "The host has not reported the route status yet. If it is still empty after a restart, the plugin did not finish activating.",
  "\u51ED\u636E={state}\uFF08{ref}\uFF09": "Credentials={state} ({ref})",
  "\u5DF2\u89E3\u6790": "resolved",
  "\u672A\u89E3\u6790": "not resolved",
  "\u65E0": "none",
  "\u58F0\u660E\u6A21\u578B {count} \u4E2A": "{count} models advertised",
  "\u5931\u8D25\uFF1A{error}": "Failure: {error}",
  "\u5BBF\u4E3B\u7F13\u5B58\u7684\u662F {cached} \u4E2A\uFF0C\u4E0E\u672C\u7248\u672C\u7684 {live} \u4E2A\u4E0D\u4E00\u81F4\u3002\u7F13\u5B58\u53EA\u5728\u5199\u56DE\u6210\u529F\u65F6\u5237\u65B0\uFF0C\u800C\u5199\u56DE\u8981\u62A2 profile \u7684\u5199\u9501\uFF1B\u4E0A\u9762\u7684\u6570\u5B57\u4EE5\u672C\u7248\u672C\u76EE\u5F55\u4E3A\u51C6\u3002": "The host cached {cached}, which differs from the {live} in this build. The cache refreshes only when a write succeeds, and writing needs the profile lock; the number above follows this build's catalog.",
  "GitHub \u4ED3\u5E93 \xB7 \u6B22\u8FCE Star \u2605": "GitHub repository \xB7 Stars welcome \u2605",
  "\u6587\u6863": "Docs",
  "\u53CD\u9988\u95EE\u9898": "Report an issue",
  // ── AccountsCard ───────────────────────────────────────────────────────
  "\u5BBF\u4E3B\u62D2\u7EDD\u4E86\u8FD9\u6B21\u4FEE\u6539\uFF0C\u8BF7\u68C0\u67E5\u586B\u5199\u5185\u5BB9": "The host rejected this change; check what you entered",
  "\u672A\u80FD\u786E\u8BA4\u5199\u5165\u7ED3\u679C\uFF1A\u901A\u9053\u53EF\u80FD\u672A\u5C31\u7EEA\uFF0C\u8BF7\u5237\u65B0\u540E\u6838\u5BF9\u8D26\u53F7\u5217\u8868": "Could not confirm the write: the channel may not be ready; refresh and check the account list",
  "{message}\uFF08\u901A\u9053\u72B6\u6001\uFF1A{state}\uFF09": "{message} (channel state: {state})",
  "\u8BF7\u8F93\u5165\u8D26\u53F7\u540D\u79F0": "Enter an account name",
  "\u8BF7\u8F93\u5165 API Key": "Enter an API key",
  "\u5DF2\u6DFB\u52A0\u8D26\u53F7\uFF0C\u8BF7\u786E\u8BA4\u5DF2\u4FDD\u5B58": "Account added; please confirm it was saved",
  "\u8BF7\u8F93\u5165\u65B0\u7684 API Key": "Enter the new API key",
  "\u5DF2\u66F4\u65B0 Key": "Key updated",
  "\u91CD\u547D\u540D": "Rename",
  "\u65B0\u540D\u79F0": "New name",
  "\u4FDD\u5B58\u540D\u79F0": "Save name",
  "\u5DF2\u66F4\u65B0\u540D\u79F0": "Name updated",
  "\u6682\u65E0\u7528\u91CF\u8BB0\u5F55\uFF08\u8FD1 30 \u5929\uFF09": "No usage recorded (last 30 days)",
  "\u989D\u5EA6\u914D\u7F6E": "Quota settings",
  "\u5DE5\u4F5C\u7A7A\u95F4 ID\uFF08\u7528\u4E8E\u8BFB\u53D6\u8BE5\u8D26\u53F7 5h/7d \u989D\u5EA6\uFF09": "Workspace ID (to read 5h/7d quota for this account)",
  "\u63A7\u5236\u53F0\u4F1A\u8BDD Token\uFF08\u7559\u7A7A\u4FDD\u6301\u4E0D\u53D8\uFF09": "Console session token (leave blank to keep current)",
  "\u5DF2\u4FDD\u5B58\u72EC\u7ACB\u4F1A\u8BDD\u51ED\u636E\uFF08\u5F15\u7528\uFF1A{ref}\uFF09\u3002Token \u4EC5\u5B58\u653E\u5728\u5BBF\u4E3B\u51ED\u636E\u670D\u52A1\u4E2D\u3002": "Saved per-account session credential (ref: {ref}). Token stays in the host credential store.",
  "\u672A\u914D\u7F6E\u72EC\u7ACB\u4F1A\u8BDD\u51ED\u636E\uFF1B\u586B\u5199\u540E\u4F1A\u4FDD\u5B58\u5230\u5BBF\u4E3B\u51ED\u636E\u670D\u52A1\u5E76\u81EA\u52A8\u67E5\u8BE2\u8BE5\u8D26\u53F7\u7684 5h/7d \u989D\u5EA6\u3002": "No per-account session credential configured; entering one stores it in the host credential store and polls 5h/7d quota for this account.",
  "\u4FDD\u5B58\u989D\u5EA6\u914D\u7F6E": "Save quota settings",
  "\u5DF2\u4FDD\u5B58\u989D\u5EA6\u914D\u7F6E": "Quota settings saved",
  "\u5728\u7EBF\u83B7\u53D6": "Fetch online",
  "\u67E5\u8BE2\u4E2D\u2026": "Looking up\u2026",
  "\u672A\u5728 models.dev \u6216 OpenRouter \u627E\u5230 {model} \u7684\u89C4\u683C": "No specs found for {model} on models.dev or OpenRouter",
  "\u5DF2\u4ECE {source}\uFF08{matched}\uFF09\u83B7\u53D6\u89C4\u683C\uFF0C\u6838\u5BF9\u540E\u70B9\u300C\u4FDD\u5B58\u300D": "Fetched from {source} ({matched}); review and click Save",
  "\u68C0\u67E5\u989D\u5EA6": "Check quota",
  "\u67E5\u8BE2\u989D\u5EA6\u4E2D\u2026": "Checking quota\u2026",
  "\u6B63\u5728\u67E5\u8BE2\u5404\u8D26\u53F7\u7684 5h/7d \u989D\u5EA6\u2026": "Checking 5h/7d quota for configured accounts\u2026",
  "\u5148\u70B9\u8D26\u53F7\u4E0A\u7684\u300C\u989D\u5EA6\u914D\u7F6E\u300D\u586B\u5199 workspaceId \u548C\u4F1A\u8BDD Token\uFF0C\u6216\u5F00\u542F\u672C\u673A OpenDesign \u767B\u5F55\u51ED\u8BC1\u3002": 'Click "Quota settings" on an account to enter workspaceId and session token, or enable local OpenDesign desktop login.',
  "\u5DF2\u4ECE {source}\uFF08{matched}\uFF09\u66F4\u65B0 {model}": "Updated {model} from {source} ({matched})",
  "\u672A\u5728 models.dev \u6216 OpenRouter \u627E\u5230\u672A\u6536\u5F55\u6A21\u578B\u7684\u89C4\u683C": "No specs found on models.dev or OpenRouter for the uncataloged models",
  "\u5DF2\u5728\u7EBF\u66F4\u65B0 {updated} / {total} \u4E2A\u672A\u6536\u5F55\u6A21\u578B": "Updated {updated} / {total} uncataloged models online",
  "\u81EA\u52A8\u8865\u5168 ({count})": "Auto-fill ({count})",
  "\u641C\u7D22\u6A21\u578B\u540D\u79F0\u6216 ID\u2026": "Search model name or ID\u2026",
  "\u6309\u5382\u5546\u7B5B\u9009": "Filter by vendor",
  "\u5168\u90E8": "All",
  "\u5176\u4ED6": "Other",
  "\u6CA1\u6709\u5339\u914D\u7684\u6A21\u578B": "No matching models",
  "\u6E05\u9664\u7B5B\u9009": "Clear filters",
  "\u8D26\u53F7": "Accounts",
  "\u6BCF\u4E2A\u8D26\u53F7\u662F\u4E00\u4EFD\u72EC\u7ACB\u7684 OpenDesign \u8BA2\u9605\u3002\u540C\u4E00\u5DE5\u4F5C\u7A7A\u95F4\u5185\u7684\u591A\u4E2A Key \u5171\u4EAB\u540C\u4E00\u4EFD\u989D\u5EA6\uFF0C\u56E0\u6B64\u591A\u8D26\u53F7\u7684\u610F\u4E49\u662F\u300C\u591A\u4E70\u51E0\u4EFD Go\u300D\uFF0C\u800C\u4E0D\u662F\u300C\u4E00\u4E2A\u8BA2\u9605\u62C6\u6210\u51E0\u628A\u94A5\u5319\u300D\u3002": "Each account is a separate OpenDesign subscription. Multiple keys in the same workspace share one quota, so multiple accounts mean \u201Cbuying more Go plans\u201D, not \u201Csplitting one subscription into several keys\u201D.",
  "{count} \u4E2A \xB7 \u5F53\u524D {name}": "{count} total \xB7 current: {name}",
  "\u672A\u914D\u7F6E": "not configured",
  "\u5F53\u524D": "Current",
  "\u8BBE\u4E3A\u5F53\u524D": "Make current",
  "\u53D6\u6D88": "Cancel",
  "\u66F4\u6362 Key": "Replace key",
  "\u79FB\u9664": "Remove",
  "\u65B0\u7684 API Key": "New API key",
  "\u4FDD\u5B58 Key": "Save key",
  "\u8D26\u53F7\u540D\u79F0": "Account name",
  "\u4F8B\u5982\uFF1A\u4E3B\u8D26\u53F7": "e.g. Main account",
  "\u5DE5\u4F5C\u7A7A\u95F4 ID\uFF08\u53EF\u9009\uFF0C\u4EC5\u7528\u4E8E\u4EE5\u540E\u8BFB\u53D6\u989D\u5EA6\uFF09": "Workspace ID (optional, only used to read quota later)",
  "Key \u7531\u5BBF\u4E3B\u51ED\u636E\u670D\u52A1\u4FDD\u5B58\uFF0C\u9875\u9762\u4E0D\u4F1A\u56DE\u663E\u5DF2\u4FDD\u5B58\u7684\u5BC6\u94A5\uFF1B\u5F15\u7528\u540D\u7531\u63D2\u4EF6\u81EA\u52A8\u5206\u914D\u3002": "The key is stored by the host credentials service; this page never shows saved keys. The reference name is assigned automatically by the plugin.",
  "\u4FDD\u5B58\u4E2D\u2026": "Saving\u2026",
  "\u786E\u8BA4": "Confirm",
  "\u6DFB\u52A0\u8D26\u53F7": "Add account",
  "\u5DF2\u8FBE {max} \u4E2A\u8D26\u53F7\u4E0A\u9650": "Reached the limit of {max} accounts",
  // ── ModelsCard ─────────────────────────────────────────────────────────
  "\u5BBF\u4E3B\u62D2\u7EDD\u4E86\u8FD9\u6B21\u4FEE\u6539": "The host rejected this change",
  "\u5DF2\u542F\u7528 {model}": "Enabled {model}",
  "\u5DF2\u505C\u7528 {model}": "Disabled {model}",
  "\u4E0A\u4E0B\u6587\u7A97\u53E3\u9700\u4E3A {min}\u2013{max} \u4E4B\u95F4\u7684\u6574\u6570": "Context window must be an integer between {min} and {max}",
  "\u8F93\u51FA\u4E0A\u9650\u9700\u4E3A {min}\u2013{max} \u4E4B\u95F4\u7684\u6574\u6570": "Output limit must be an integer between {min} and {max}",
  "\u5DF2\u6062\u590D {model} \u7684\u5B98\u65B9\u53C2\u6570": "Restored the official parameters for {model}",
  "\u5DF2\u4FDD\u5B58 {model} \u7684\u53C2\u6570": "Saved parameters for {model}",
  "\u53EF\u7528\u6A21\u578B": "Available models",
  "{count} \u4E2A": "{count} models",
  "\u5173\u95ED\u540E\u8BE5\u6A21\u578B\u4E0D\u518D\u51FA\u73B0\u5728\u4F1A\u8BDD\u7684\u6A21\u578B\u9009\u62E9\u5668\u91CC\uFF0C\u4F46\u4ECD\u53EF\u7528 API \u76F4\u63A5\u8C03\u7528\u3002\u53C2\u6570\u9ED8\u8BA4\u503C\u53D6\u81EA\u5404\u5382\u5546\u516C\u5E03\u7684\u6A21\u578B\u89C4\u683C\uFF0C\u7559\u7A7A\u5373\u6CBF\u7528\u3002": "When off, the model no longer appears in the conversation model picker, but it can still be called directly through the API. Default parameters come from each vendor's published model specs; leave a field blank to use them.",
  "\u53EF\u7528\u8F93\u5165 = \u4E0A\u4E0B\u6587 \u2212 min(\u8F93\u51FA\u4E0A\u9650, \u4E0A\u4E0B\u6587/4)\u3002\u7F51\u5173\u6309\u300C\u8F93\u5165 + max_tokens \u2264 \u4E0A\u4E0B\u6587\u300D\u5224\u8D85\u9650\uFF0C\u800C\u4F1A\u8BDD\u754C\u9762\u53EA\u91CF\u8F93\u5165\uFF0C\u628A\u8FD9\u4E2A\u5DEE\u989D\u7B97\u8FDB\u53BB\u624D\u4E0D\u4F1A\u5728\u957F\u5BF9\u8BDD\u91CC\u7A81\u7136\u88AB\u62D2\u3002": "Usable input = context \u2212 min(output limit, context/4). The gateway rejects when \u201Cinput + max_tokens > context\u201D, while the chat UI only measures input; accounting for this difference prevents sudden rejections in long conversations.",
  "\u5728\u6A21\u578B\u5217\u8868\u4E2D\u505C\u7528 {model}": "Disable {model} in the model list",
  "\u5728\u6A21\u578B\u5217\u8868\u4E2D\u542F\u7528 {model}": "Enable {model} in the model list",
  "\u4E0A\u4E0B\u6587 {value}": "Context {value}",
  "\uFF08\u53EF\u7528\u8F93\u5165 {value}\uFF09": " (usable input {value})",
  "\u8F93\u51FA {value}": "output {value}",
  "\uFF08\u5DF2\u6539\uFF09": "(edited)",
  "\u53C2\u6570\u672A\u6536\u5F55": "parameters not catalogued",
  "\u6539\u53C2\u6570": "Edit parameters",
  "\u63D2\u4EF6\u672A\u6536\u5F55\u8BE5\u6A21\u578B\u7684\u5B98\u65B9\u89C4\u683C\uFF0C\u4E0A\u9762\u662F\u901A\u7528\u9ED8\u8BA4\u503C\uFF08\u4E0A\u4E0B\u6587 1M\u3001\u8F93\u51FA 128K\u3001\u5168\u90E8\u601D\u8003\u6863\u4F4D\uFF09\u3002\u8BF7\u6309\u5382\u5546\u6587\u6863\u6838\u5BF9\u540E\u70B9\u300C\u6539\u53C2\u6570\u300D\u4FEE\u6539\uFF1B\u6539\u8FC7\u7684\u503C\u4E0D\u518D\u663E\u793A\u6B64\u63D0\u793A\u3002": "This plugin has no official specs for this model; the values above are generic defaults (context 1M, output 128K, all reasoning levels). Check the vendor documentation and click \u201CEdit parameters\u201D to adjust; edited values no longer show this note.",
  "\u4E0A\u4E0B\u6587\u7A97\u53E3": "Context window",
  "\u8F93\u51FA\u4E0A\u9650 max_tokens": "Output limit (max_tokens)",
  "\u4FDD\u5B58": "Save",
  "\u4E24\u9879\u90FD\u7559\u7A7A = \u6062\u590D\u5B98\u65B9\u503C": "Leave both blank = restore official values",
  // ── QuotaCard ──────────────────────────────────────────────────────────
  "{label}\u989D\u5EA6": "{label} quota",
  "\u6B64\u7A97\u53E3\u672A\u8FD4\u56DE\u53EF\u7528\u9650\u989D\uFF08\u5DF2\u7528 {used} / \u9650\u989D {limit}\uFF09": "This window returned no usable limit (used {used} / limit {limit})",
  "{label}\u989D\u5EA6\u5269\u4F59\u767E\u5206\u6BD4": "{label} quota remaining percentage",
  "\u5269\u4F59 {percent}%": "{percent}% remaining",
  "\u5269\u4F59 {left} / {limit}": "{left} remaining / {limit}",
  "\uFF08\u5DF2\u7528 {used}\uFF09": " (used {used})",
  "\xB7 \u7167\u6B64\u901F\u7387\u7EA6 {days} \u5929\u7528\u5B8C": "\xB7 runs out in about {days} days at this rate",
  "\u4E0D\u8DB3 1": "less than 1",
  "\u8BA2\u9605\u989D\u5EA6": "Subscription quota",
  "\u6B63\u5728\u8BFB\u53D6\u989D\u5EA6\u2026": "Reading quota\u2026",
  "\u52FE\u9009\u4E0B\u65B9\u300C\u4F7F\u7528\u672C\u673A OpenDesign \u7684\u767B\u5F55\u51ED\u8BC1\u300D\u540E\u5373\u53EF\u663E\u793A\u771F\u5B9E\u7684 5 \u5C0F\u65F6 / 7 \u5929\u989D\u5EA6\u3002": "Turn on \u201CUse the local OpenDesign login credentials\u201D below to show the real 5-hour / 7-day quota.",
  "\u5C1A\u672A\u8BFB\u53D6\u3002": "Not read yet.",
  "\u8BFB\u53D6\u5931\u8D25": "Read failed",
  " \xB7 \u989D\u5EA6\u7528\u5C3D\u540E\u6309\u91CF\u4ED8\u8D39": " \xB7 pay-as-you-go after the quota runs out",
  " \xB7 \u5468\u671F\u81F3 {date}": " \xB7 period ends {date}",
  "\u90E8\u5206\u6570\u636E\u7F3A\u5931\uFF1A{error}": "Some data missing: {error}",
  "\u8BFB\u53D6\u4E8E {time}": "Read at {time}",
  "\u7ACB\u5373\u8BFB\u53D6\u4E00\u6B21\u989D\u5EA6\uFF08\u7EA6\u9700 2 \u79D2\uFF09": "Read the quota now (takes about 2 seconds)",
  "\u8BFB\u53D6\u4E2D\u2026": "Reading\u2026",
  "\u5237\u65B0": "Refresh",
  "\u94B1\u5305\u4F59\u989D": "Wallet balance",
  "\u5E76\u53D1 10\uFF08\u6309 2026-10-19 \u5B98\u65B9\u53E3\u5F84\uFF09": "Concurrency 10 (official figure as of 2026-10-19)",
  "\u672C\u5468\u671F\u5DF2\u6263 {usd} \u7F8E\u5143\uFF08\u6309 {rate} credits = $1 \u6298\u7B97\uFF09": "Charged this period: ${usd} (converted at {rate} credits = $1)",
  "\u7ECF\u672C\u63D2\u4EF6 {usd} \u7F8E\u5143\uFF08\u6309\u5382\u5546\u5355\u4EF7\u4F30\u7B97\uFF0C\u4E0D\u542B\u5B98\u65B9\u5BA2\u6237\u7AEF\u4E0E\u5176\u4ED6\u5DE5\u5177\uFF09": "${usd} through this plugin (estimated at vendor rates, excluding the official clients and other tools)",
  // ── BillingCard ────────────────────────────────────────────────────────
  "\u5957\u9910\u5BF9\u8D26": "Plan reconciliation",
  "\u5C1A\u672A\u8BFB\u53D6\u989D\u5EA6\uFF0C\u65E0\u6CD5\u5BF9\u8D26\u3002": "Quota has not been read yet; nothing to reconcile.",
  "\u5B98\u65B9\u5BA3\u4F20\u989D\u5EA6\u4E0E\u63D2\u4EF6\u5B9E\u6D4B\u6210\u672C\u5206\u5F00\u5217\uFF0C\u4E8C\u8005\u53E3\u5F84\u4E0D\u540C\u3002": "The officially advertised allowance and the plugin's measured cost are listed separately; they measure different things.",
  "\u6708\u603B\u989D\u5EA6 {spent} / {cap}": "Monthly total {spent} / {cap}",
  "\uFF08{percent}%\uFF09": " ({percent}%)",
  "\u6309\u5F53\u524D\u901F\u7387\u5916\u63A8\uFF0C\u6574\u6708\u7EA6 {usd}": "At the current rate, the full month projects to about {usd}",
  "\uFF08\u76F8\u5F53\u4E8E\u6708\u989D\u5EA6\u7684 {percent}%\uFF09": " ({percent}% of the monthly allowance)",
  "\u2014 \u5916\u63A8\u503C\uFF0C\u4EC5\u4F5C\u53C2\u8003": "\u2014 projection, for reference only",
  "\u6708\u603B\u989D\u5EA6\u53D6\u5B98\u65B9\u9875\u7684\u5BA3\u4F20\u503C\uFF1B\u7A97\u53E3\u8BFB\u6570\u6309 10,000 credits/\u7F8E\u5143\u6298\u7B97\uFF0C\u4E24\u8005\u76F8\u5DEE\u7EA6 3.7 \u500D\uFF0C\u53E3\u5F84\u4EE5\u7A97\u53E3\u4E3A\u51C6\uFF08\u89C1 docs/quota.md\uFF09": "The monthly allowance uses the advertised value from the official page; window readings are converted at 10,000 credits per USD, about 3.7\xD7 apart \u2014 trust the windows (see docs/quota.md)",
  "\u5BF9\u9F50\u5F53\u524D\u5468\u671F": "Align current period",
  "\u7B49\u4EF7 API \u6210\u672C\uFF08\u4EC5\u4F9B\u53C2\u8003\uFF09": "Equivalent API cost (for reference only)",
  "\u5B9E\u6D4B {value}": "Measured {value}",
  "\u6682\u65E0\u6570\u636E": "No data yet",
  "\u6309\u5404\u5382\u5546\u516C\u5F00\u5355\u4EF7\u4F30\u7B97\uFF1B\u5957\u9910\u6309 credits \u8BA1\u8D39\u4E14\u7F13\u5B58\u8F93\u5165\u5360\u6BD4\u4E0D\u540C\uFF0C\u6B64\u503C\u4EC5\u4F9B\u53C2\u8003\uFF0C\u4E0D\u4EE3\u8868\u8D26\u5355\u3002": "Estimated from each vendor's public prices; the plan is billed in credits and the cached-input share differs, so this value is for reference only and is not a bill.",
  "\u81EA {at} \u8D77\u7684\u589E\u91CF": "Increase since {at}",
  "\u5957\u9910 {plan} \xB7 \u5B9E\u6D4B {measured}": "Plan {plan} \xB7 measured {measured}",
  " \xB7 \u6BD4\u503C {ratio}": " \xB7 ratio {ratio}",
  "{month}\u6708{day}\u65E5 {hour}:{minute}": "{month}/{day} {hour}:{minute}",
  // ── UsageCard ──────────────────────────────────────────────────────────
  "\u672C\u5730\u7528\u91CF": "Local usage",
  "\u8FD8\u6CA1\u6709\u901A\u8FC7\u672C\u63D2\u4EF6\u53D1\u51FA\u7684\u8BF7\u6C42\u3002\u8FD9\u91CC\u53EA\u7EDF\u8BA1\u7ECF\u672C\u63D2\u4EF6\u8DEF\u7531\u7684\u8C03\u7528\uFF0C\u5176\u4ED6 provider \u4E0E OpenDesign \u5B98\u65B9\u5BA2\u6237\u7AEF\u7684\u7528\u91CF\u4E0D\u8BA1\u5165\u3002": "No requests through this plugin yet. Only calls routed through this plugin are counted; usage from other providers and the official OpenDesign client is excluded.",
  "\u672C\u5730\u7528\u91CF \xB7 \u8FD1 30 \u5929": "Local usage \xB7 last 30 days",
  "\u672C\u6B21\u6709 {count} \u6B21\u8BF7\u6C42\u672A\u8BA1\u5165\u91D1\u989D\u3002": "{count} requests in this report were not priced.",
  "{count} \u6B21\u8BF7\u6C42 \xB7 \u4F30\u7B97 {cost}": "{count} requests \xB7 estimated {cost}",
  "\u53E6\u6709 {count} \u6B21\u5386\u53F2\u8C03\u7528\uFF08{cost}\uFF09\u672A\u7ECF\u8FC7\u672C\u63D2\u4EF6\uFF0C\u4ECE\u4F1A\u8BDD\u65E5\u5FD7\u8865\u7B97\u3002": "Plus {count} earlier calls ({cost}) that did not go through this plugin, recovered from session logs.",
  "\u8FD9\u4E9B\u662F\u63D2\u4EF6\u505A\u51FA\u6765\u4E4B\u524D\uFF0C\u7528 DSH \u81EA\u5B9A\u4E49\u6A21\u578B\u76F4\u8FDE OpenDesign \u7684\u6D88\u8017\uFF1B\u7F13\u5B58\u8BFB {k}k token \u5DF2\u8BA1\u5165\u3002": "These are from before the plugin existed, using a DSH custom model pointed directly at OpenDesign; {k}k cache-read tokens are included.",
  "\u6A21\u578B": "Model",
  "\u8F93\u5165 / \u8F93\u51FA": "Input / Output",
  "\u8BF7\u6C42": "Requests",
  "\u4F30\u7B97": "Estimate",
  "\u672A\u5B9A\u4EF7": "Not priced",
  "\u91D1\u989D\u6309\u5B98\u65B9\u516C\u5F00\u4EF7\u76EE\u8868\u7684": "Amounts are estimated from the official public price list's ",
  "\u57FA\u7840\u6863": "base tier",
  "\u4F30\u7B97\uFF1A\u8D85\u51FA\u9636\u68AF\u9608\u503C\u7684\u8BF7\u6C42\u4F1A\u88AB\u4F4E\u4F30\uFF1B\u6807\u300C\u672A\u5B9A\u4EF7\u300D\u7684\u6A21\u578B\u53EA\u8BA1 token\uFF0C\u4E0D\u8BA1\u91D1\u989D\u3002\u8FD9\u4E0D\u662F\u8D26\u5355\uFF0C\u5B9E\u9645\u6263\u8D39\u4EE5 OpenDesign \u63A7\u5236\u53F0\u4E3A\u51C6\u3002": ": requests above a tier threshold are underestimated; models marked \u201CNot priced\u201D count tokens but no money. This is not a bill; actual charges follow the OpenDesign console.",
  // ── UsagePill ──────────────────────────────────────────────────────────
  "{name} \u989D\u5EA6": "{name} quota",
  "\u66F4\u65B0\u4E8E {time}": "Updated at {time}",
  "\u4E0A\u6B21\u8BFB\u53D6\u5931\u8D25\uFF0C\u663E\u793A\u7684\u662F\u66F4\u65E9\u7684\u8BFB\u6570": "The last read failed; showing an earlier reading",
  "\u6BCF 5 \u5206\u949F\u81EA\u52A8\u8BFB\u53D6": "Read automatically every 5 minutes",
  "\u5237\u65B0\u989D\u5EA6": "Refresh quota",
  // ── route-explanation ──────────────────────────────────────────────────
  "\u300C\u542F\u7528 OpenDesign Go\u300D\u5F00\u5173\u662F\u5173\u7684\uFF0C\u6253\u5F00\u5B83\u5373\u53EF": "The \u201CEnable OpenDesign Go\u201D switch is off; turn it on",
  "\u51ED\u636E {ref} \u6CA1\u6709\u89E3\u6790\u5230\uFF0C\u68C0\u67E5 API Key \u662F\u5426\u5DF2\u4FDD\u5B58": "Credentials {ref} did not resolve; check that the API key was saved",
  "\uFF08\u672A\u914D\u7F6E\uFF09": "(not configured)",
  "\u63D2\u4EF6\u6761\u76EE\u53EF\u80FD\u6CA1\u6709\u5B8C\u6574\u6CE8\u518C\uFF1Aprofile \u7684 dsh.profile.bundles \u7F3A\u5C11 dsh-opendesign-multi-language\uFF0C\u5378\u8F7D\u540E\u91CD\u88C5\u4E00\u6B21": "The plugin entry may not be fully registered: the profile's dsh.profile.bundles is missing dsh-opendesign-multi-language; uninstall and reinstall once",
  "\u5BBF\u4E3B\u62A5\u544A\uFF1A{error}": "Host reports: {error}",
  "\u6A21\u578B\u6CA1\u6709\u6CE8\u518C\uFF0C\u4F1A\u8BDD\u7684\u6A21\u578B\u9009\u62E9\u5668\u91CC\u770B\u4E0D\u5230\u5B83\u4EEC": "Models are not registered, so they don't appear in the conversation model picker",
  // ── update-controller ──────────────────────────────────────────────────
  "\u8BE5\u7248\u672C\u8981\u6C42\u7684 DSH \u7248\u672C\u9AD8\u4E8E\u5F53\u524D\u8FD0\u884C\u7248\u672C": "This version requires a newer DSH than the one running",
  "\u5BBF\u4E3B\u4E0D\u5141\u8BB8\u672C\u9875\u9762\u7BA1\u7406\u8FD9\u4E2A\u5305": "The host does not allow this page to manage this package",
  "\u5BBF\u4E3B\u8BA4\u4E3A\u8FD9\u4E2A\u5305\u4E0D\u80FD\u79FB\u9664": "The host considers this package non-removable",
  "\u8FD9\u4E2A\u7248\u672C\u521A\u53D1\u5E03\uFF0C\u5C1A\u672A\u901A\u8FC7 pnpm \u7684\u6700\u77ED\u53D1\u5E03\u65F6\u957F\u68C0\u67E5\uFF1B\u7B49\u51E0\u5C0F\u65F6\u540E\u518D\u8BD5": "This version was just published and has not passed pnpm's minimum release age check; try again in a few hours",
  "\u5BBF\u4E3B\u62D2\u7EDD\uFF1A{code}": "Host refused: {code}",
  "\u5BBF\u4E3B\u672A\u8BF4\u660E\u539F\u56E0": "The host gave no reason",
  "\u5DF2\u88C5\u597D {version}\uFF0C\u91CD\u542F DSH \u540E\u751F\u6548": "Installed {version}; restart DSH to apply",
  "\u5DF2\u66F4\u65B0\u5230 {version}": "Updated to {version}",
  "\u88C5\u4E0D\u4E0A {to}\uFF1A{reason}": "Could not install {to}: {reason}",
  "\u5378\u8F7D {from} \u5931\u8D25\uFF0C\u672A\u505A\u6539\u52A8\uFF1A{reason}": "Failed to remove {from}; nothing was changed: {reason}",
  "\u66F4\u65B0\u5230 {to} \u5931\u8D25\uFF0C\u5DF2\u6062\u590D {from}\uFF1A{reason}": "Update to {to} failed; restored {from}: {reason}",
  "\u5BBF\u4E3B\u672A\u63D0\u4F9B\u63D2\u4EF6\u7BA1\u7406\u5668\uFF08remote.pluginManager\uFF09": "The host does not provide the plugin manager (remote.pluginManager)",
  "\u8BFB\u4E0D\u5230\u53EF\u7528\u7248\u672C\uFF08{problem}\uFF09\uFF1A{reason}": "Cannot read available versions ({problem}): {reason}",
  "registry \u4E0A\u6CA1\u6709\u6BD4 {installed} \u66F4\u65B0\u7684 {version}": "The registry has no {version} newer than {installed}",
  "{version} \u8981\u6C42\u7684 DSH \u7248\u672C\u9AD8\u4E8E\u5F53\u524D\u8FD0\u884C\u7248\u672C": "{version} requires a newer DSH than the one running",
  "\u66F4\u65B0\u5931\u8D25\uFF1A{error}": "Update failed: {error}",
  "\u5378\u8F7D\u5F53\u524D\u7248\u672C\u5931\u8D25\uFF0C\u672A\u505A\u6539\u52A8\uFF1A{reason}": "Failed to remove the current version; nothing was changed: {reason}",
  "\u4ECE GitHub \u5B89\u88C5\u5931\u8D25\uFF1A{reason}": "GitHub install failed: {reason}",
  "\u4ECE GitHub \u5B89\u88C5\u5931\u8D25\uFF0C\u5DF2\u6062\u590D {removed}\uFF1A{reason}": "GitHub install failed; restored {removed}: {reason}",
  "\u4ECE GitHub \u5B89\u88C5\u5931\u8D25\uFF0C\u4E14\u6062\u590D {removed} \u4E5F\u5931\u8D25\uFF08{restore}\uFF09\u2014\u2014\u8BF7\u5728\u63D2\u4EF6\u7BA1\u7406\u91CC\u91CD\u88C5": "GitHub install failed, and restoring {removed} also failed ({restore}) \u2014 reinstall from the plugin manager",
  "\u4ECE GitHub \u5B89\u88C5\u5931\u8D25\uFF08{reason}\uFF09\uFF0C\u4E14\u65E0\u6CD5\u6062\u590D {removed}\uFF08{detail}\uFF09\u2014\u2014\u8BF7\u5728\u63D2\u4EF6\u7BA1\u7406\u91CC\u91CD\u88C5": "GitHub install failed ({reason}), and {removed} could not be restored ({detail}) \u2014 reinstall from the plugin manager",
  // ── usage-format ───────────────────────────────────────────────────────
  "{days} \u5929": "{days} days",
  "{hours} \u5C0F\u65F6": "{hours} hours",
  "{minutes} \u5206\u949F": "{minutes} minutes",
  "\u91CD\u7F6E\u65F6\u95F4\u672A\u77E5": "Reset time unknown",
  "\u5373\u5C06\u91CD\u7F6E": "Resets soon",
  "{days}\u5929 {hours}\u5C0F\u65F6\u540E\u91CD\u7F6E": "Resets in {days}d {hours}h",
  "{hours}\u5C0F\u65F6 {rest}\u5206\u540E\u91CD\u7F6E": "Resets in {hours}h {rest}m",
  "{rest}\u5206\u949F\u540E\u91CD\u7F6E": "Resets in {rest}m",
  "\u521A\u521A": "just now",
  "{minutes} \u5206\u949F\u524D": "{minutes} minutes ago",
  "{hours} \u5C0F\u65F6\u524D": "{hours} hours ago",
  "{days} \u5929\u524D": "{days} days ago"
};
var pt = {
  "\u5DF2\u542F\u7528": "Ativado",
  "\u5DF2\u505C\u7528": "Desativado",
  "1 \u6B21\u8BF7\u6C42 \xB7 \u4F30\u7B97 {cost}": "1 requisi\xE7\xE3o \xB7 estimativa de {cost}",
  "\u672C\u6B21\u6709 1 \u6B21\u8BF7\u6C42\u672A\u8BA1\u5165\u91D1\u989D\u3002": "Uma requisi\xE7\xE3o ficou fora da estimativa de custo.",
  "API \u5BC6\u94A5": "Chave de API",
  "\u5DF2\u5C31\u7EEA": "pronto",
  "\u8FDE\u63A5\u4E2D": "conectando",
  "\u670D\u52A1\u65B9\u6CD5\u4E0D\u53EF\u7528": "m\xE9todos do servi\xE7o indispon\xEDveis",
  "1 \u4E2A": "1 modelo",
  "\u58F0\u660E\u6A21\u578B 1 \u4E2A": "1 modelo declarado",
  "1 \u5929": "1 dia",
  "1 \u5C0F\u65F6": "1 hora",
  "1 \u5206\u949F": "1 minuto",
  "1 \u5929\u524D": "h\xE1 1 dia",
  "1 \u5C0F\u65F6\u524D": "h\xE1 1 hora",
  "1 \u5206\u949F\u524D": "h\xE1 1 minuto",
  // ── Section ────────────────────────────────────────────────────────────
  "\u9009\u62E9\u4F1A\u8BDD\u4E2D\u663E\u793A\u7684 OpenDesign Go \u6A21\u578B\uFF0C\u5E76\u8C03\u6574\u5176\u8BBE\u7F6E\u3002": "Escolha os modelos OpenDesign Go exibidos nas conversas e ajuste suas configura\xE7\xF5es.",
  "\u5E38\u89C4": "Geral",
  "\u8D26\u53F7\u4E0E\u6A21\u578B": "Contas e modelos",
  "\u7528\u91CF\u4E0E\u989D\u5EA6": "Consumo",
  "\u8BCA\u65AD": "Diagn\xF3stico",
  "\u672C\u673A {version}": "Local {version}",
  "\u672A\u77E5": "desconhecido",
  "\u6709\u65B0\u7248\u672C": "Nova vers\xE3o dispon\xEDvel",
  "\u5DF2\u662F\u6700\u65B0": "J\xE1 est\xE1 atualizado",
  "\u65E0\u6CD5\u68C0\u67E5\u66F4\u65B0": "N\xE3o foi poss\xEDvel verificar atualiza\xE7\xF5es",
  "\u66F4\u65B0\u4E2D\u2026": "Atualizando\u2026",
  "\u4E00\u952E\u66F4\u65B0": "Atualizar agora",
  "\u5B89\u88C5\u4E2D\u2026": "Instalando\u2026",
  "\u4ECE GitHub \u88C5": "Instalar do GitHub",
  "\u5FEB\u7167\u7531 {by} \u5199\u5165\uFF0C\u8FDC\u7AEF\u6570\u5B57\u6682\u4E0D\u53EF\u7528": "Instant\xE2neo gravado por {by}; os n\xFAmeros remotos est\xE3o indispon\xEDveis no momento",
  "\u4E0A\u6B21\u68C0\u67E5\uFF1A{ago}": "\xDAltima verifica\xE7\xE3o: {ago}",
  "\u66F4\u65B0\u901A\u9053\uFF1A{state}": "Canal de atualiza\xE7\xE3o: {state}",
  "\u6B63\u5728\u8BFB\u53D6\u914D\u7F6E\u2026": "Carregando configura\xE7\xE3o\u2026",
  "\u91CD\u65B0\u52A0\u8F7D": "Recarregar",
  "\u26A0 \u5BBF\u4E3B\u6CA1\u6709\u6CE8\u518C\u672C\u63D2\u4EF6\u7684\u914D\u7F6E\u9879": "\u26A0 O DSH n\xE3o registrou a entrada de configura\xE7\xE3o deste plugin",
  "\u6700\u53EF\u80FD\u662F": "Provavelmente ",
  "\u63D2\u4EF6\u6CA1\u6709\u6FC0\u6D3B": "o plugin n\xE3o est\xE1 ativo",
  "\uFF1A\u914D\u7F6E\u503C\u4E0E\u5DF2\u88C5\u7248\u672C\u4E0D\u5339\u914D\u65F6\uFF0C\u5BBF\u4E3B\u4F1A\u62D2\u7EDD\u52A0\u8F7D\u6574\u6761\u914D\u7F6E\uFF0C\u5E76\u5728\u65E5\u5FD7\u7559\u4E0B ": ": quando a configura\xE7\xE3o n\xE3o corresponde \xE0 vers\xE3o instalada, o DSH recusa carregar toda a entrada e registra no log ",
  "\u672C\u7248\u672C\u652F\u6301\u7684\u534F\u8BAE\u503C\u662F ": "Os valores de protocolo aceitos por esta vers\xE3o s\xE3o ",
  "\uFF0C\u53EF\u4E0E profile \u91CC\u7684 ": ", que podem ser comparados com ",
  " \u6BD4\u5BF9\u3002": " no perfil.",
  "\u63D2\u4EF6\u521A\u88C5\u5B8C\u8FD8\u6CA1\u91CD\u542F\u684C\u9762\u7AEF\u2014\u2014\u5237\u65B0\u754C\u9762\u4E0D\u751F\u6548\u3002": "O plugin acabou de ser instalado e o app desktop ainda n\xE3o foi reiniciado \u2014 atualizar a interface n\xE3o resolve.",
  "profile \u7684": "O",
  "\u7F3A\u5C11": "do perfil n\xE3o cont\xE9m",
  "\u3002": ". ",
  "\uFF0C\u6216\u8BE5\u6761\u76EE\u88AB\u7981\u7528\u3002": ", ou essa entrada est\xE1 desativada.",
  "\u786E\u8BA4\u65B9\u6CD5\uFF1A\u5728\u5BBF\u4E3B\u65E5\u5FD7\uFF08": "Para confirmar, procure no log do DSH (",
  "\uFF09\u91CC\u641C": ") por ",
  "\u4E0E": " e ",
  "\u3002\u8BCA\u65AD\uFF1A": ". Diagn\xF3stico: ",
  "\u6700\u65B0\u72B6\u6001\u89C1\u9875\u9762\u4E0B\u65B9\u7684\u300C\u8DEF\u7531\u72B6\u6001\u300D\u3002": "Veja \u201CStatus da rota\u201D no final desta p\xE1gina para o estado mais recente.",
  "\u542F\u7528 OpenDesign Go": "Ativar OpenDesign Go",
  "\u5173\u95ED\u540E\uFF0C\u672C\u63D2\u4EF6\u63D0\u4F9B\u7684\u6A21\u578B\u4F1A\u4ECE\u4F1A\u8BDD\u9009\u62E9\u5668\u4E2D\u79FB\u9664\u3002": "Quando desativado, os modelos fornecidos por este plugin s\xE3o removidos do seletor de modelos das conversas.",
  "\u5728\u8F93\u5165\u6846\u65C1\u663E\u793A\u989D\u5EA6": "Mostrar cota ao lado da caixa de entrada",
  "\u59CB\u7EC8\u663E\u793A 5 \u5C0F\u65F6\u4E0E 7 \u5929\u7684\u5269\u4F59\u989D\u5EA6\uFF0C\u70B9\u5F00\u53EF\u770B\u6BCF\u6761\u7A97\u53E3\u7684\u660E\u7EC6\u4E0E\u94B1\u5305\u4F59\u989D\u3002": "Mostra sempre a cota restante de 5 horas e 7 dias; clique para ver os detalhes de cada janela e o saldo da carteira.",
  "\u63A5\u53E3\u534F\u8BAE": "Protocolo da interface",
  "\u4E09\u6761\u534F\u8BAE\u7531\u540C\u4E00\u7F51\u5173\u63D0\u4F9B\u3001\u8BA1\u8D39\u76F8\u540C\u3002Chat Completions \u4E0E Anthropic \u90FD\u8FD4\u56DE\u6A21\u578B\u81EA\u5DF1\u7684\u5B8C\u6574\u601D\u7EF4\u94FE\uFF1BResponses \u53EA\u8FD4\u56DE\u88AB\u6539\u5199\u7684\u6458\u8981\uFF0C\u4E14\u9884\u7B97\u7D27\u5F20\u65F6\u7A7A\u56DE\u7B54\u7565\u591A\u3002": "Os tr\xEAs protocolos s\xE3o fornecidos pelo mesmo gateway e cobrados da mesma forma. Chat Completions e Anthropic retornam a cadeia de racioc\xEDnio completa do modelo; Responses retorna apenas um resumo reescrito e, com or\xE7amento apertado, costuma dar mais respostas vazias.",
  "\u989D\u5EA6\u6765\u6E90": "Origem da cota",
  "\u51B3\u5B9A 5 \u5C0F\u65F6 / 7 \u5929\u989D\u5EA6\u4ECE\u54EA\u91CC\u8BFB\u53D6\u3002": "Define de onde a cota de 5 horas / 7 dias \xE9 lida.",
  "\u672C\u673A\u767B\u5F55": "Login local",
  "\u4F1A\u8BDD\u51ED\u636E": "Credenciais da sess\xE3o",
  "\u4F7F\u7528\u672C\u673A OpenDesign \u7684\u767B\u5F55\u51ED\u8BC1": "Usar as credenciais de login do OpenDesign local",
  "\u88C5\u8FC7\u5E76\u767B\u5F55\u8FC7 OpenDesign \u684C\u9762\u7AEF\u65F6\uFF0C\u52FE\u9009\u5373\u53EF\u8BFB\u5230\u771F\u5B9E\u989D\u5EA6\uFF0C\u65E0\u9700\u518D\u586B\u51ED\u636E\u3002\u53EA\u7528 API Key \u5C31\u4FDD\u6301\u5173\u95ED\u3002": "Se voc\xEA instalou e fez login no app desktop do OpenDesign, ative para ler a cota real sem preencher credenciais. Deixe desligado se usa apenas a chave de API.",
  "\u8BFB\u53D6\u65B9\u5F0F\uFF1A\u8C03\u7528 OpenDesign \u684C\u9762\u7AEF\u81EA\u5E26\u7684 vela \u547D\u4EE4\u884C\u3002\u8BE5\u547D\u4EE4\u662F\u5B98\u65B9\u79C1\u6709\u63A5\u53E3\uFF0C\u82E5 OpenDesign \u5347\u7EA7\u540E\u683C\u5F0F\u53D8\u5316\uFF0C\u8FD9\u91CC\u4F1A\u663E\u793A\u5931\u8D25\u539F\u56E0\u800C\u4E0D\u662F\u7ED9\u51FA\u9519\u8BEF\u6570\u5B57\u3002": "Como l\xEA: chama a ferramenta de linha de comando vela inclu\xEDda no app desktop do OpenDesign. Esse comando \xE9 uma interface oficial privada; se o formato mudar ap\xF3s uma atualiza\xE7\xE3o do OpenDesign, esta p\xE1gina mostra o motivo da falha em vez de n\xFAmeros errados.",
  "\u8DEF\u7531\u72B6\u6001": "Status da rota",
  "\u672C\u63D2\u4EF6\u5728\u5BBF\u4E3B\u91CC\u7684\u6CE8\u518C\u7ED3\u679C\uFF0C\u4E0E\u989D\u5EA6\u65E0\u5173\u3002": "Resultado do registro deste plugin no DSH; n\xE3o tem rela\xE7\xE3o com a cota.",
  "\u5DF2\u6CE8\u518C": "Registrado",
  "\u672A\u6CE8\u518C": "N\xE3o registrado",
  "\u5BBF\u4E3B\u5C1A\u672A\u4E0A\u62A5\u8DEF\u7531\u72B6\u6001\u3002\u91CD\u542F\u540E\u82E5\u4ECD\u4E3A\u7A7A\uFF0C\u8BF4\u660E\u63D2\u4EF6\u672A\u5B8C\u6210\u6FC0\u6D3B\u3002": "O DSH ainda n\xE3o informou o status da rota. Se continuar vazio ap\xF3s reiniciar, o plugin n\xE3o concluiu a ativa\xE7\xE3o.",
  "\u51ED\u636E={state}\uFF08{ref}\uFF09": "Credenciais={state} ({ref})",
  "\u5DF2\u89E3\u6790": "resolvida",
  "\u672A\u89E3\u6790": "n\xE3o resolvida",
  "\u65E0": "nenhuma",
  "\u58F0\u660E\u6A21\u578B {count} \u4E2A": "{count} modelos declarados",
  "\u5931\u8D25\uFF1A{error}": "Falha: {error}",
  "\u5BBF\u4E3B\u7F13\u5B58\u7684\u662F {cached} \u4E2A\uFF0C\u4E0E\u672C\u7248\u672C\u7684 {live} \u4E2A\u4E0D\u4E00\u81F4\u3002\u7F13\u5B58\u53EA\u5728\u5199\u56DE\u6210\u529F\u65F6\u5237\u65B0\uFF0C\u800C\u5199\u56DE\u8981\u62A2 profile \u7684\u5199\u9501\uFF1B\u4E0A\u9762\u7684\u6570\u5B57\u4EE5\u672C\u7248\u672C\u76EE\u5F55\u4E3A\u51C6\u3002": "O DSH tem {cached} em cache, diferente dos {live} desta vers\xE3o. O cache s\xF3 \xE9 atualizado quando a grava\xE7\xE3o funciona, e gravar exige acesso exclusivo ao perfil; o n\xFAmero acima segue o cat\xE1logo desta vers\xE3o.",
  "GitHub \u4ED3\u5E93 \xB7 \u6B22\u8FCE Star \u2605": "Reposit\xF3rio no GitHub \xB7 Stars s\xE3o bem-vindas \u2605",
  "\u6587\u6863": "Documenta\xE7\xE3o",
  "\u53CD\u9988\u95EE\u9898": "Relatar um problema",
  // ── AccountsCard ───────────────────────────────────────────────────────
  "\u5BBF\u4E3B\u62D2\u7EDD\u4E86\u8FD9\u6B21\u4FEE\u6539\uFF0C\u8BF7\u68C0\u67E5\u586B\u5199\u5185\u5BB9": "O DSH rejeitou esta altera\xE7\xE3o; verifique os dados preenchidos",
  "\u672A\u80FD\u786E\u8BA4\u5199\u5165\u7ED3\u679C\uFF1A\u901A\u9053\u53EF\u80FD\u672A\u5C31\u7EEA\uFF0C\u8BF7\u5237\u65B0\u540E\u6838\u5BF9\u8D26\u53F7\u5217\u8868": "N\xE3o foi poss\xEDvel confirmar a grava\xE7\xE3o: o canal pode n\xE3o estar pronto; atualize e confira a lista de contas",
  "{message}\uFF08\u901A\u9053\u72B6\u6001\uFF1A{state}\uFF09": "{message} (estado do canal: {state})",
  "\u8BF7\u8F93\u5165\u8D26\u53F7\u540D\u79F0": "Digite um nome para a conta",
  "\u8BF7\u8F93\u5165 API Key": "Digite uma chave de API",
  "\u5DF2\u6DFB\u52A0\u8D26\u53F7\uFF0C\u8BF7\u786E\u8BA4\u5DF2\u4FDD\u5B58": "Conta adicionada; confirme se foi salva",
  "\u8BF7\u8F93\u5165\u65B0\u7684 API Key": "Digite a nova chave de API",
  "\u5DF2\u66F4\u65B0 Key": "Chave atualizada",
  "\u91CD\u547D\u540D": "Renomear",
  "\u65B0\u540D\u79F0": "Novo nome",
  "\u4FDD\u5B58\u540D\u79F0": "Salvar nome",
  "\u5DF2\u66F4\u65B0\u540D\u79F0": "Nome atualizado",
  "\u6682\u65E0\u7528\u91CF\u8BB0\u5F55\uFF08\u8FD1 30 \u5929\uFF09": "Sem uso registrado (\xFAltimos 30 dias)",
  "\u989D\u5EA6\u914D\u7F6E": "Configurar cota",
  "\u5DE5\u4F5C\u7A7A\u95F4 ID\uFF08\u7528\u4E8E\u8BFB\u53D6\u8BE5\u8D26\u53F7 5h/7d \u989D\u5EA6\uFF09": "ID do espa\xE7o de trabalho (para ler cota 5h/7d desta conta)",
  "\u63A7\u5236\u53F0\u4F1A\u8BDD Token\uFF08\u7559\u7A7A\u4FDD\u6301\u4E0D\u53D8\uFF09": "Token de sess\xE3o do console (deixe em branco para manter)",
  "\u5DF2\u4FDD\u5B58\u72EC\u7ACB\u4F1A\u8BDD\u51ED\u636E\uFF08\u5F15\u7528\uFF1A{ref}\uFF09\u3002Token \u4EC5\u5B58\u653E\u5728\u5BBF\u4E3B\u51ED\u636E\u670D\u52A1\u4E2D\u3002": "Credencial de sess\xE3o salva para esta conta (ref: {ref}). O token fica apenas no cofre do host.",
  "\u672A\u914D\u7F6E\u72EC\u7ACB\u4F1A\u8BDD\u51ED\u636E\uFF1B\u586B\u5199\u540E\u4F1A\u4FDD\u5B58\u5230\u5BBF\u4E3B\u51ED\u636E\u670D\u52A1\u5E76\u81EA\u52A8\u67E5\u8BE2\u8BE5\u8D26\u53F7\u7684 5h/7d \u989D\u5EA6\u3002": "Sem credencial de sess\xE3o configurada; ao preencher, ela \xE9 salva no cofre do host e consulta automaticamente a cota 5h/7d desta conta.",
  "\u4FDD\u5B58\u989D\u5EA6\u914D\u7F6E": "Salvar cota",
  "\u5DF2\u4FDD\u5B58\u989D\u5EA6\u914D\u7F6E": "Configura\xE7\xE3o de cota salva",
  "\u5728\u7EBF\u83B7\u53D6": "Buscar online",
  "\u67E5\u8BE2\u4E2D\u2026": "Buscando\u2026",
  "\u672A\u5728 models.dev \u6216 OpenRouter \u627E\u5230 {model} \u7684\u89C4\u683C": "N\xE3o foram encontradas especifica\xE7\xF5es para {model} no models.dev ou OpenRouter",
  "\u5DF2\u4ECE {source}\uFF08{matched}\uFF09\u83B7\u53D6\u89C4\u683C\uFF0C\u6838\u5BF9\u540E\u70B9\u300C\u4FDD\u5B58\u300D": "Obtido de {source} ({matched}); revise e clique em Salvar",
  "\u68C0\u67E5\u989D\u5EA6": "Verificar cota",
  "\u67E5\u8BE2\u989D\u5EA6\u4E2D\u2026": "Verificando\u2026",
  "\u6B63\u5728\u67E5\u8BE2\u5404\u8D26\u53F7\u7684 5h/7d \u989D\u5EA6\u2026": "Verificando cota 5h/7d das contas configuradas\u2026",
  "\u5148\u70B9\u8D26\u53F7\u4E0A\u7684\u300C\u989D\u5EA6\u914D\u7F6E\u300D\u586B\u5199 workspaceId \u548C\u4F1A\u8BDD Token\uFF0C\u6216\u5F00\u542F\u672C\u673A OpenDesign \u767B\u5F55\u51ED\u8BC1\u3002": 'Clique em "Configurar cota" em uma conta para informar o workspaceId e o token de sess\xE3o, ou ative o login local do OpenDesign.',
  "\u5DF2\u4ECE {source}\uFF08{matched}\uFF09\u66F4\u65B0 {model}": "{model} atualizado via {source} ({matched})",
  "\u672A\u5728 models.dev \u6216 OpenRouter \u627E\u5230\u672A\u6536\u5F55\u6A21\u578B\u7684\u89C4\u683C": "Nenhuma especifica\xE7\xE3o encontrada no models.dev ou OpenRouter para os modelos n\xE3o catalogados",
  "\u5DF2\u5728\u7EBF\u66F4\u65B0 {updated} / {total} \u4E2A\u672A\u6536\u5F55\u6A21\u578B": "{updated} / {total} modelos n\xE3o catalogados atualizados online",
  "\u81EA\u52A8\u8865\u5168 ({count})": "Preencher online ({count})",
  "\u641C\u7D22\u6A21\u578B\u540D\u79F0\u6216 ID\u2026": "Buscar modelo por nome ou ID\u2026",
  "\u6309\u5382\u5546\u7B5B\u9009": "Filtrar por empresa",
  "\u5168\u90E8": "Todos",
  "\u5176\u4ED6": "Outros",
  "\u6CA1\u6709\u5339\u914D\u7684\u6A21\u578B": "Nenhum modelo encontrado",
  "\u6E05\u9664\u7B5B\u9009": "Limpar filtros",
  "\u8D26\u53F7": "Contas",
  "\u6BCF\u4E2A\u8D26\u53F7\u662F\u4E00\u4EFD\u72EC\u7ACB\u7684 OpenDesign \u8BA2\u9605\u3002\u540C\u4E00\u5DE5\u4F5C\u7A7A\u95F4\u5185\u7684\u591A\u4E2A Key \u5171\u4EAB\u540C\u4E00\u4EFD\u989D\u5EA6\uFF0C\u56E0\u6B64\u591A\u8D26\u53F7\u7684\u610F\u4E49\u662F\u300C\u591A\u4E70\u51E0\u4EFD Go\u300D\uFF0C\u800C\u4E0D\u662F\u300C\u4E00\u4E2A\u8BA2\u9605\u62C6\u6210\u51E0\u628A\u94A5\u5319\u300D\u3002": "Cada conta \xE9 uma assinatura OpenDesign independente. As chaves do mesmo espa\xE7o de trabalho compartilham a cota. Para ampliar a cota, use contas com assinaturas separadas.",
  "{count} \u4E2A \xB7 \u5F53\u524D {name}": "{count} no total \xB7 atual: {name}",
  "\u672A\u914D\u7F6E": "n\xE3o configurado",
  "\u5F53\u524D": "Atual",
  "\u8BBE\u4E3A\u5F53\u524D": "Definir como atual",
  "\u53D6\u6D88": "Cancelar",
  "\u66F4\u6362 Key": "Trocar chave",
  "\u79FB\u9664": "Remover",
  "\u65B0\u7684 API Key": "Nova chave de API",
  "\u4FDD\u5B58 Key": "Salvar chave",
  "\u8D26\u53F7\u540D\u79F0": "Nome da conta",
  "\u4F8B\u5982\uFF1A\u4E3B\u8D26\u53F7": "Ex.: Conta principal",
  "\u5DE5\u4F5C\u7A7A\u95F4 ID\uFF08\u53EF\u9009\uFF0C\u4EC5\u7528\u4E8E\u4EE5\u540E\u8BFB\u53D6\u989D\u5EA6\uFF09": "ID do espa\xE7o de trabalho (opcional, usado apenas para ler a cota depois)",
  "Key \u7531\u5BBF\u4E3B\u51ED\u636E\u670D\u52A1\u4FDD\u5B58\uFF0C\u9875\u9762\u4E0D\u4F1A\u56DE\u663E\u5DF2\u4FDD\u5B58\u7684\u5BC6\u94A5\uFF1B\u5F15\u7528\u540D\u7531\u63D2\u4EF6\u81EA\u52A8\u5206\u914D\u3002": "O DSH guarda a chave e o plugin gera o nome de refer\xEAncia. Esta p\xE1gina n\xE3o exibe as chaves salvas.",
  "\u4FDD\u5B58\u4E2D\u2026": "Salvando\u2026",
  "\u786E\u8BA4": "Confirmar",
  "\u6DFB\u52A0\u8D26\u53F7": "Adicionar conta",
  "\u5DF2\u8FBE {max} \u4E2A\u8D26\u53F7\u4E0A\u9650": "Limite de {max} contas atingido",
  // ── ModelsCard ─────────────────────────────────────────────────────────
  "\u5BBF\u4E3B\u62D2\u7EDD\u4E86\u8FD9\u6B21\u4FEE\u6539": "O DSH rejeitou esta altera\xE7\xE3o",
  "\u5DF2\u542F\u7528 {model}": "{model} ativado",
  "\u5DF2\u505C\u7528 {model}": "{model} desativado",
  "\u4E0A\u4E0B\u6587\u7A97\u53E3\u9700\u4E3A {min}\u2013{max} \u4E4B\u95F4\u7684\u6574\u6570": "A janela de contexto deve ser um inteiro entre {min} e {max}",
  "\u8F93\u51FA\u4E0A\u9650\u9700\u4E3A {min}\u2013{max} \u4E4B\u95F4\u7684\u6574\u6570": "O limite de sa\xEDda deve ser um inteiro entre {min} e {max}",
  "\u5DF2\u6062\u590D {model} \u7684\u5B98\u65B9\u53C2\u6570": "Par\xE2metros oficiais de {model} restaurados",
  "\u5DF2\u4FDD\u5B58 {model} \u7684\u53C2\u6570": "Par\xE2metros de {model} salvos",
  "\u53EF\u7528\u6A21\u578B": "Modelos dispon\xEDveis",
  "{count} \u4E2A": "{count} modelos",
  "\u5173\u95ED\u540E\u8BE5\u6A21\u578B\u4E0D\u518D\u51FA\u73B0\u5728\u4F1A\u8BDD\u7684\u6A21\u578B\u9009\u62E9\u5668\u91CC\uFF0C\u4F46\u4ECD\u53EF\u7528 API \u76F4\u63A5\u8C03\u7528\u3002\u53C2\u6570\u9ED8\u8BA4\u503C\u53D6\u81EA\u5404\u5382\u5546\u516C\u5E03\u7684\u6A21\u578B\u89C4\u683C\uFF0C\u7559\u7A7A\u5373\u6CBF\u7528\u3002": "Desative um modelo para ocult\xE1-lo nas conversas. Ele continua dispon\xEDvel pela API. Campos em branco usam os valores do fabricante.",
  "\u53EF\u7528\u8F93\u5165 = \u4E0A\u4E0B\u6587 \u2212 min(\u8F93\u51FA\u4E0A\u9650, \u4E0A\u4E0B\u6587/4)\u3002\u7F51\u5173\u6309\u300C\u8F93\u5165 + max_tokens \u2264 \u4E0A\u4E0B\u6587\u300D\u5224\u8D85\u9650\uFF0C\u800C\u4F1A\u8BDD\u754C\u9762\u53EA\u91CF\u8F93\u5165\uFF0C\u628A\u8FD9\u4E2A\u5DEE\u989D\u7B97\u8FDB\u53BB\u624D\u4E0D\u4F1A\u5728\u957F\u5BF9\u8BDD\u91CC\u7A81\u7136\u88AB\u62D2\u3002": "A entrada dispon\xEDvel \xE9 o contexto menos o menor valor entre o limite de sa\xEDda e \xBC do contexto. O gateway recusa pedidos quando a entrada somada a max_tokens ultrapassa o contexto.",
  "\u5728\u6A21\u578B\u5217\u8868\u4E2D\u505C\u7528 {model}": "Desativar {model} na lista de modelos",
  "\u5728\u6A21\u578B\u5217\u8868\u4E2D\u542F\u7528 {model}": "Ativar {model} na lista de modelos",
  "\u4E0A\u4E0B\u6587 {value}": "Contexto {value}",
  "\uFF08\u53EF\u7528\u8F93\u5165 {value}\uFF09": " (entrada dispon\xEDvel {value})",
  "\u8F93\u51FA {value}": "sa\xEDda {value}",
  "\uFF08\u5DF2\u6539\uFF09": "(alterado)",
  "\u53C2\u6570\u672A\u6536\u5F55": "par\xE2metros n\xE3o catalogados",
  "\u6539\u53C2\u6570": "Editar par\xE2metros",
  "\u63D2\u4EF6\u672A\u6536\u5F55\u8BE5\u6A21\u578B\u7684\u5B98\u65B9\u89C4\u683C\uFF0C\u4E0A\u9762\u662F\u901A\u7528\u9ED8\u8BA4\u503C\uFF08\u4E0A\u4E0B\u6587 1M\u3001\u8F93\u51FA 128K\u3001\u5168\u90E8\u601D\u8003\u6863\u4F4D\uFF09\u3002\u8BF7\u6309\u5382\u5546\u6587\u6863\u6838\u5BF9\u540E\u70B9\u300C\u6539\u53C2\u6570\u300D\u4FEE\u6539\uFF1B\u6539\u8FC7\u7684\u503C\u4E0D\u518D\u663E\u793A\u6B64\u63D0\u793A\u3002": "Este plugin n\xE3o tem as especifica\xE7\xF5es oficiais deste modelo; os valores acima s\xE3o padr\xF5es gen\xE9ricos (contexto 1M, sa\xEDda 128K, todos os n\xEDveis de racioc\xEDnio). Confira a documenta\xE7\xE3o do fabricante e clique em \u201CEditar par\xE2metros\u201D; valores alterados n\xE3o exibem mais este aviso.",
  "\u4E0A\u4E0B\u6587\u7A97\u53E3": "Janela de contexto",
  "\u8F93\u51FA\u4E0A\u9650 max_tokens": "Limite de sa\xEDda (max_tokens)",
  "\u4FDD\u5B58": "Salvar",
  "\u4E24\u9879\u90FD\u7559\u7A7A = \u6062\u590D\u5B98\u65B9\u503C": "Deixe os dois campos em branco para restaurar os valores oficiais.",
  // ── QuotaCard ──────────────────────────────────────────────────────────
  "{label}\u989D\u5EA6": "Cota de {label}",
  "\u6B64\u7A97\u53E3\u672A\u8FD4\u56DE\u53EF\u7528\u9650\u989D\uFF08\u5DF2\u7528 {used} / \u9650\u989D {limit}\uFF09": "Esta janela n\xE3o retornou limite dispon\xEDvel (usado {used} / limite {limit})",
  "{label}\u989D\u5EA6\u5269\u4F59\u767E\u5206\u6BD4": "Percentual restante da cota de {label}",
  "\u5269\u4F59 {percent}%": "{percent}% restante",
  "\u5269\u4F59 {left} / {limit}": "Restante {left} / {limit}",
  "\uFF08\u5DF2\u7528 {used}\uFF09": " (usado {used})",
  "\xB7 \u7167\u6B64\u901F\u7387\u7EA6 {days} \u5929\u7528\u5B8C": "\xB7 acaba em cerca de {days} dias neste ritmo",
  "\u4E0D\u8DB3 1": "menos de 1",
  "\u8BA2\u9605\u989D\u5EA6": "Cota da assinatura",
  "\u6B63\u5728\u8BFB\u53D6\u989D\u5EA6\u2026": "Lendo a cota\u2026",
  "\u52FE\u9009\u4E0B\u65B9\u300C\u4F7F\u7528\u672C\u673A OpenDesign \u7684\u767B\u5F55\u51ED\u8BC1\u300D\u540E\u5373\u53EF\u663E\u793A\u771F\u5B9E\u7684 5 \u5C0F\u65F6 / 7 \u5929\u989D\u5EA6\u3002": "Ative \u201CUsar as credenciais de login do OpenDesign local\u201D abaixo para exibir a cota real de 5 horas / 7 dias.",
  "\u5C1A\u672A\u8BFB\u53D6\u3002": "Ainda n\xE3o lido.",
  "\u8BFB\u53D6\u5931\u8D25": "Falha na leitura",
  " \xB7 \u989D\u5EA6\u7528\u5C3D\u540E\u6309\u91CF\u4ED8\u8D39": " \xB7 pagamento por uso ap\xF3s esgotar a cota",
  " \xB7 \u5468\u671F\u81F3 {date}": " \xB7 per\xEDodo at\xE9 {date}",
  "\u90E8\u5206\u6570\u636E\u7F3A\u5931\uFF1A{error}": "Alguns dados est\xE3o faltando: {error}",
  "\u8BFB\u53D6\u4E8E {time}": "Lido \xE0s {time}",
  "\u7ACB\u5373\u8BFB\u53D6\u4E00\u6B21\u989D\u5EA6\uFF08\u7EA6\u9700 2 \u79D2\uFF09": "Ler a cota agora (leva cerca de 2 segundos)",
  "\u8BFB\u53D6\u4E2D\u2026": "Lendo\u2026",
  "\u5237\u65B0": "Atualizar",
  "\u94B1\u5305\u4F59\u989D": "Saldo da carteira",
  "\u5E76\u53D1 10\uFF08\u6309 2026-10-19 \u5B98\u65B9\u53E3\u5F84\uFF09": "Concorr\xEAncia 10 (crit\xE9rio oficial de 2026-10-19)",
  "\u672C\u5468\u671F\u5DF2\u6263 {usd} \u7F8E\u5143\uFF08\u6309 {rate} credits = $1 \u6298\u7B97\uFF09": "Cobrado neste per\xEDodo: ${usd} (convertido a {rate} cr\xE9ditos = $1)",
  "\u7ECF\u672C\u63D2\u4EF6 {usd} \u7F8E\u5143\uFF08\u6309\u5382\u5546\u5355\u4EF7\u4F30\u7B97\uFF0C\u4E0D\u542B\u5B98\u65B9\u5BA2\u6237\u7AEF\u4E0E\u5176\u4ED6\u5DE5\u5177\uFF09": "${usd} por este plugin (estimado pelos pre\xE7os do fabricante, sem o cliente oficial e outras ferramentas)",
  // ── BillingCard ────────────────────────────────────────────────────────
  "\u5957\u9910\u5BF9\u8D26": "Concilia\xE7\xE3o do plano",
  "\u5C1A\u672A\u8BFB\u53D6\u989D\u5EA6\uFF0C\u65E0\u6CD5\u5BF9\u8D26\u3002": "A cota ainda n\xE3o foi lida; n\xE3o h\xE1 o que conciliar.",
  "\u5B98\u65B9\u5BA3\u4F20\u989D\u5EA6\u4E0E\u63D2\u4EF6\u5B9E\u6D4B\u6210\u672C\u5206\u5F00\u5217\uFF0C\u4E8C\u8005\u53E3\u5F84\u4E0D\u540C\u3002": "A franquia anunciada oficialmente e o custo medido pelo plugin aparecem separados; s\xE3o crit\xE9rios diferentes.",
  "\u6708\u603B\u989D\u5EA6 {spent} / {cap}": "Total mensal {spent} / {cap}",
  "\uFF08{percent}%\uFF09": " ({percent}%)",
  "\u6309\u5F53\u524D\u901F\u7387\u5916\u63A8\uFF0C\u6574\u6708\u7EA6 {usd}": "No ritmo atual, a proje\xE7\xE3o do m\xEAs \xE9 cerca de {usd}",
  "\uFF08\u76F8\u5F53\u4E8E\u6708\u989D\u5EA6\u7684 {percent}%\uFF09": " ({percent}% da franquia mensal)",
  "\u2014 \u5916\u63A8\u503C\uFF0C\u4EC5\u4F5C\u53C2\u8003": "\u2014 proje\xE7\xE3o, apenas para refer\xEAncia",
  "\u6708\u603B\u989D\u5EA6\u53D6\u5B98\u65B9\u9875\u7684\u5BA3\u4F20\u503C\uFF1B\u7A97\u53E3\u8BFB\u6570\u6309 10,000 credits/\u7F8E\u5143\u6298\u7B97\uFF0C\u4E24\u8005\u76F8\u5DEE\u7EA6 3.7 \u500D\uFF0C\u53E3\u5F84\u4EE5\u7A97\u53E3\u4E3A\u51C6\uFF08\u89C1 docs/quota.md\uFF09": "A franquia mensal usa o valor anunciado na p\xE1gina oficial; as leituras das janelas s\xE3o convertidas a 10.000 cr\xE9ditos por d\xF3lar, cerca de 3,7\xD7 de diferen\xE7a \u2014 vale o que a janela mostra (veja docs/quota.md)",
  "\u5BF9\u9F50\u5F53\u524D\u5468\u671F": "Alinhar per\xEDodo atual",
  "\u7B49\u4EF7 API \u6210\u672C\uFF08\u4EC5\u4F9B\u53C2\u8003\uFF09": "Custo equivalente de API (apenas refer\xEAncia)",
  "\u5B9E\u6D4B {value}": "Medido {value}",
  "\u6682\u65E0\u6570\u636E": "Sem dados",
  "\u6309\u5404\u5382\u5546\u516C\u5F00\u5355\u4EF7\u4F30\u7B97\uFF1B\u5957\u9910\u6309 credits \u8BA1\u8D39\u4E14\u7F13\u5B58\u8F93\u5165\u5360\u6BD4\u4E0D\u540C\uFF0C\u6B64\u503C\u4EC5\u4F9B\u53C2\u8003\uFF0C\u4E0D\u4EE3\u8868\u8D26\u5355\u3002": "Estimado pelos pre\xE7os p\xFAblicos de cada fabricante; o plano \xE9 cobrado em cr\xE9ditos e a propor\xE7\xE3o de entrada em cache varia, ent\xE3o este valor \xE9 apenas refer\xEAncia e n\xE3o representa a fatura.",
  "\u81EA {at} \u8D77\u7684\u589E\u91CF": "Aumento desde {at}",
  "\u5957\u9910 {plan} \xB7 \u5B9E\u6D4B {measured}": "Plano {plan} \xB7 medido {measured}",
  " \xB7 \u6BD4\u503C {ratio}": " \xB7 propor\xE7\xE3o {ratio}",
  "{month}\u6708{day}\u65E5 {hour}:{minute}": "{day}/{month} {hour}:{minute}",
  // ── UsageCard ──────────────────────────────────────────────────────────
  "\u672C\u5730\u7528\u91CF": "Uso local",
  "\u8FD8\u6CA1\u6709\u901A\u8FC7\u672C\u63D2\u4EF6\u53D1\u51FA\u7684\u8BF7\u6C42\u3002\u8FD9\u91CC\u53EA\u7EDF\u8BA1\u7ECF\u672C\u63D2\u4EF6\u8DEF\u7531\u7684\u8C03\u7528\uFF0C\u5176\u4ED6 provider \u4E0E OpenDesign \u5B98\u65B9\u5BA2\u6237\u7AEF\u7684\u7528\u91CF\u4E0D\u8BA1\u5165\u3002": "Ainda n\xE3o h\xE1 requisi\xE7\xF5es feitas por este plugin. Aqui s\xF3 contam as chamadas roteadas por este plugin; o uso de outros provedores e do cliente oficial do OpenDesign n\xE3o entra.",
  "\u672C\u5730\u7528\u91CF \xB7 \u8FD1 30 \u5929": "Uso local \xB7 \xFAltimos 30 dias",
  "\u672C\u6B21\u6709 {count} \u6B21\u8BF7\u6C42\u672A\u8BA1\u5165\u91D1\u989D\u3002": "{count} requisi\xE7\xF5es ficaram fora da estimativa de custo.",
  "{count} \u6B21\u8BF7\u6C42 \xB7 \u4F30\u7B97 {cost}": "{count} requisi\xE7\xF5es \xB7 estimativa de {cost}",
  "\u53E6\u6709 {count} \u6B21\u5386\u53F2\u8C03\u7528\uFF08{cost}\uFF09\u672A\u7ECF\u8FC7\u672C\u63D2\u4EF6\uFF0C\u4ECE\u4F1A\u8BDD\u65E5\u5FD7\u8865\u7B97\u3002": "Al\xE9m disso, {count} chamadas anteriores ({cost}) que n\xE3o passaram por este plugin, recuperadas dos logs de sess\xE3o.",
  "\u8FD9\u4E9B\u662F\u63D2\u4EF6\u505A\u51FA\u6765\u4E4B\u524D\uFF0C\u7528 DSH \u81EA\u5B9A\u4E49\u6A21\u578B\u76F4\u8FDE OpenDesign \u7684\u6D88\u8017\uFF1B\u7F13\u5B58\u8BFB {k}k token \u5DF2\u8BA1\u5165\u3002": "S\xE3o de antes da exist\xEAncia do plugin, usando um modelo personalizado do DSH ligado direto ao OpenDesign; {k}k tokens de leitura de cache j\xE1 est\xE3o inclu\xEDdos.",
  "\u6A21\u578B": "Modelo",
  "\u8F93\u5165 / \u8F93\u51FA": "Entrada / Sa\xEDda",
  "\u8BF7\u6C42": "Requisi\xE7\xF5es",
  "\u4F30\u7B97": "Estimativa",
  "\u672A\u5B9A\u4EF7": "Sem pre\xE7o",
  "\u91D1\u989D\u6309\u5B98\u65B9\u516C\u5F00\u4EF7\u76EE\u8868\u7684": "Os valores s\xE3o estimados com base na ",
  "\u57FA\u7840\u6863": "faixa b\xE1sica",
  "\u4F30\u7B97\uFF1A\u8D85\u51FA\u9636\u68AF\u9608\u503C\u7684\u8BF7\u6C42\u4F1A\u88AB\u4F4E\u4F30\uFF1B\u6807\u300C\u672A\u5B9A\u4EF7\u300D\u7684\u6A21\u578B\u53EA\u8BA1 token\uFF0C\u4E0D\u8BA1\u91D1\u989D\u3002\u8FD9\u4E0D\u662F\u8D26\u5355\uFF0C\u5B9E\u9645\u6263\u8D39\u4EE5 OpenDesign \u63A7\u5236\u53F0\u4E3A\u51C6\u3002": " da tabela p\xFAblica oficial de pre\xE7os: requisi\xE7\xF5es acima do limite de cada faixa s\xE3o subestimadas; modelos marcados como \u201CSem pre\xE7o\u201D contam tokens, mas n\xE3o dinheiro. Isto n\xE3o \xE9 uma fatura; a cobran\xE7a real \xE9 a do console do OpenDesign.",
  // ── UsagePill ──────────────────────────────────────────────────────────
  "{name} \u989D\u5EA6": "Cota do {name}",
  "\u66F4\u65B0\u4E8E {time}": "Atualizado \xE0s {time}",
  "\u4E0A\u6B21\u8BFB\u53D6\u5931\u8D25\uFF0C\u663E\u793A\u7684\u662F\u66F4\u65E9\u7684\u8BFB\u6570": "A \xFAltima leitura falhou; exibindo uma leitura anterior",
  "\u6BCF 5 \u5206\u949F\u81EA\u52A8\u8BFB\u53D6": "Lido automaticamente a cada 5 minutos",
  "\u5237\u65B0\u989D\u5EA6": "Atualizar cota",
  // ── route-explanation ──────────────────────────────────────────────────
  "\u300C\u542F\u7528 OpenDesign Go\u300D\u5F00\u5173\u662F\u5173\u7684\uFF0C\u6253\u5F00\u5B83\u5373\u53EF": "A chave \u201CAtivar OpenDesign Go\u201D est\xE1 desligada; basta lig\xE1-la",
  "\u51ED\u636E {ref} \u6CA1\u6709\u89E3\u6790\u5230\uFF0C\u68C0\u67E5 API Key \u662F\u5426\u5DF2\u4FDD\u5B58": "As credenciais {ref} n\xE3o foram resolvidas; verifique se a chave de API foi salva",
  "\uFF08\u672A\u914D\u7F6E\uFF09": "(n\xE3o configurado)",
  "\u63D2\u4EF6\u6761\u76EE\u53EF\u80FD\u6CA1\u6709\u5B8C\u6574\u6CE8\u518C\uFF1Aprofile \u7684 dsh.profile.bundles \u7F3A\u5C11 dsh-opendesign-multi-language\uFF0C\u5378\u8F7D\u540E\u91CD\u88C5\u4E00\u6B21": "A entrada do plugin pode n\xE3o estar totalmente registrada: o dsh.profile.bundles do perfil n\xE3o tem dsh-opendesign-multi-language; desinstale e reinstale uma vez",
  "\u5BBF\u4E3B\u62A5\u544A\uFF1A{error}": "O DSH informa: {error}",
  "\u6A21\u578B\u6CA1\u6709\u6CE8\u518C\uFF0C\u4F1A\u8BDD\u7684\u6A21\u578B\u9009\u62E9\u5668\u91CC\u770B\u4E0D\u5230\u5B83\u4EEC": "Os modelos n\xE3o est\xE3o registrados e n\xE3o aparecem no seletor de modelos das conversas",
  // ── update-controller ──────────────────────────────────────────────────
  "\u8BE5\u7248\u672C\u8981\u6C42\u7684 DSH \u7248\u672C\u9AD8\u4E8E\u5F53\u524D\u8FD0\u884C\u7248\u672C": "Esta vers\xE3o exige um DSH mais novo que o atual",
  "\u5BBF\u4E3B\u4E0D\u5141\u8BB8\u672C\u9875\u9762\u7BA1\u7406\u8FD9\u4E2A\u5305": "O DSH n\xE3o permite que esta p\xE1gina gerencie este pacote",
  "\u5BBF\u4E3B\u8BA4\u4E3A\u8FD9\u4E2A\u5305\u4E0D\u80FD\u79FB\u9664": "O DSH considera este pacote n\xE3o remov\xEDvel",
  "\u8FD9\u4E2A\u7248\u672C\u521A\u53D1\u5E03\uFF0C\u5C1A\u672A\u901A\u8FC7 pnpm \u7684\u6700\u77ED\u53D1\u5E03\u65F6\u957F\u68C0\u67E5\uFF1B\u7B49\u51E0\u5C0F\u65F6\u540E\u518D\u8BD5": "Esta vers\xE3o acabou de ser publicada e ainda n\xE3o passou da verifica\xE7\xE3o de idade m\xEDnima do pnpm; tente novamente em algumas horas",
  "\u5BBF\u4E3B\u62D2\u7EDD\uFF1A{code}": "Host recusou: {code}",
  "\u5BBF\u4E3B\u672A\u8BF4\u660E\u539F\u56E0": "O DSH n\xE3o informou o motivo",
  "\u5DF2\u88C5\u597D {version}\uFF0C\u91CD\u542F DSH \u540E\u751F\u6548": "Instalado {version}; reinicie o DSH para aplicar",
  "\u5DF2\u66F4\u65B0\u5230 {version}": "Atualizado para {version}",
  "\u88C5\u4E0D\u4E0A {to}\uFF1A{reason}": "N\xE3o foi poss\xEDvel instalar {to}: {reason}",
  "\u5378\u8F7D {from} \u5931\u8D25\uFF0C\u672A\u505A\u6539\u52A8\uFF1A{reason}": "Falha ao remover {from}; nada foi alterado: {reason}",
  "\u66F4\u65B0\u5230 {to} \u5931\u8D25\uFF0C\u5DF2\u6062\u590D {from}\uFF1A{reason}": "Falha ao atualizar para {to}; {from} foi restaurado: {reason}",
  "\u5BBF\u4E3B\u672A\u63D0\u4F9B\u63D2\u4EF6\u7BA1\u7406\u5668\uFF08remote.pluginManager\uFF09": "O DSH n\xE3o forneceu o gerenciador de plugins (remote.pluginManager)",
  "\u8BFB\u4E0D\u5230\u53EF\u7528\u7248\u672C\uFF08{problem}\uFF09\uFF1A{reason}": "N\xE3o foi poss\xEDvel ler as vers\xF5es dispon\xEDveis ({problem}): {reason}",
  "registry \u4E0A\u6CA1\u6709\u6BD4 {installed} \u66F4\u65B0\u7684 {version}": "O registry n\xE3o tem a vers\xE3o {version} mais nova que {installed}",
  "{version} \u8981\u6C42\u7684 DSH \u7248\u672C\u9AD8\u4E8E\u5F53\u524D\u8FD0\u884C\u7248\u672C": "A vers\xE3o {version} exige um DSH mais novo que o atual",
  "\u66F4\u65B0\u5931\u8D25\uFF1A{error}": "Falha na atualiza\xE7\xE3o: {error}",
  "\u5378\u8F7D\u5F53\u524D\u7248\u672C\u5931\u8D25\uFF0C\u672A\u505A\u6539\u52A8\uFF1A{reason}": "Falha ao remover a vers\xE3o atual; nada foi alterado: {reason}",
  "\u4ECE GitHub \u5B89\u88C5\u5931\u8D25\uFF1A{reason}": "Falha na instala\xE7\xE3o pelo GitHub: {reason}",
  "\u4ECE GitHub \u5B89\u88C5\u5931\u8D25\uFF0C\u5DF2\u6062\u590D {removed}\uFF1A{reason}": "Falha na instala\xE7\xE3o pelo GitHub; {removed} foi restaurado: {reason}",
  "\u4ECE GitHub \u5B89\u88C5\u5931\u8D25\uFF0C\u4E14\u6062\u590D {removed} \u4E5F\u5931\u8D25\uFF08{restore}\uFF09\u2014\u2014\u8BF7\u5728\u63D2\u4EF6\u7BA1\u7406\u91CC\u91CD\u88C5": "Falha na instala\xE7\xE3o pelo GitHub e tamb\xE9m ao restaurar {removed} ({restore}) \u2014 reinstale pelo gerenciador de plugins",
  "\u4ECE GitHub \u5B89\u88C5\u5931\u8D25\uFF08{reason}\uFF09\uFF0C\u4E14\u65E0\u6CD5\u6062\u590D {removed}\uFF08{detail}\uFF09\u2014\u2014\u8BF7\u5728\u63D2\u4EF6\u7BA1\u7406\u91CC\u91CD\u88C5": "Falha na instala\xE7\xE3o pelo GitHub ({reason}) e n\xE3o foi poss\xEDvel restaurar {removed} ({detail}) \u2014 reinstale pelo gerenciador de plugins",
  // ── usage-format ───────────────────────────────────────────────────────
  "{days} \u5929": "{days} dias",
  "{hours} \u5C0F\u65F6": "{hours} horas",
  "{minutes} \u5206\u949F": "{minutes} minutos",
  "\u91CD\u7F6E\u65F6\u95F4\u672A\u77E5": "Hor\xE1rio de renova\xE7\xE3o desconhecido",
  "\u5373\u5C06\u91CD\u7F6E": "Renova em breve",
  "{days}\u5929 {hours}\u5C0F\u65F6\u540E\u91CD\u7F6E": "Renova em {days}d {hours}h",
  "{hours}\u5C0F\u65F6 {rest}\u5206\u540E\u91CD\u7F6E": "Renova em {hours}h {rest}min",
  "{rest}\u5206\u949F\u540E\u91CD\u7F6E": "Renova em {rest} min",
  "\u521A\u521A": "agora mesmo",
  "{minutes} \u5206\u949F\u524D": "h\xE1 {minutes} minutos",
  "{hours} \u5C0F\u65F6\u524D": "h\xE1 {hours} horas",
  "{days} \u5929\u524D": "h\xE1 {days} dias"
};
var zh = Object.fromEntries(
  Object.keys(en).map((key) => [key, key])
);
var active = "zh";
var listeners = /* @__PURE__ */ new Set();
function mapLocale(tag) {
  const lower = (tag ?? "").toLowerCase();
  if (lower.startsWith("zh")) return "zh";
  if (lower.startsWith("pt")) return "pt";
  return "en";
}
function getUiLocale() {
  return active;
}
function setUiLocale(locale) {
  if (locale === active) return;
  active = locale;
  for (const listener of listeners) listener();
}
function subscribeUiLocale(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function t(key, params) {
  const table = active === "en" ? en : active === "pt" ? pt : void 0;
  return interpolate(table?.[key] ?? key, params);
}

// src/client/i18n.ts
function useUiLocale() {
  return (0, import_react.useSyncExternalStore)(subscribeUiLocale, getUiLocale, getUiLocale);
}
function bindUiLocale(ctx) {
  const host = ctx;
  const language = typeof navigator === "undefined" ? void 0 : navigator.language;
  if (language !== void 0) setUiLocale(mapLocale(language));
  const follow = (ready) => {
    const bridge = ready.locale;
    if (bridge === void 0) return;
    const sync = () => {
      setUiLocale(mapLocale(bridge.getLocale().active));
    };
    sync();
    const off = bridge.subscribe(sync);
    if (typeof ready.effect === "function") ready.effect(() => off, "opendesign-go: locale sync");
  };
  if (typeof host.inject === "function") {
    host.inject(["locale"], follow);
    return;
  }
  follow(host);
}
function channelLabel(state) {
  switch (state) {
    case "ready":
      return t("\u5DF2\u5C31\u7EEA");
    case "mounting":
      return t("\u8FDE\u63A5\u4E2D");
    case "namespace present but methods missing":
    case "namespaces present but methods missing":
      return t("\u670D\u52A1\u65B9\u6CD5\u4E0D\u53EF\u7528");
    default:
      return state;
  }
}

// src/client/update-controller.ts
function unwrap2(result) {
  if (result.ok) return result.value;
  throw new Error(result.error instanceof Error ? result.error.message : String(result.error));
}
function refusalText(change) {
  const detail = change.error?.diagnostic;
  if (detail !== void 0 && detail.length > 0) return detail;
  const code = change.error?.code;
  if (code === "incompatible-version") return t("\u8BE5\u7248\u672C\u8981\u6C42\u7684 DSH \u7248\u672C\u9AD8\u4E8E\u5F53\u524D\u8FD0\u884C\u7248\u672C");
  if (code === "management-required") return t("\u5BBF\u4E3B\u4E0D\u5141\u8BB8\u672C\u9875\u9762\u7BA1\u7406\u8FD9\u4E2A\u5305");
  if (code === "not-removable") return t("\u5BBF\u4E3B\u8BA4\u4E3A\u8FD9\u4E2A\u5305\u4E0D\u80FD\u79FB\u9664");
  const output = change.packageResult?.output;
  const gate = output?.includes("ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION") === true;
  if (gate) return t("\u8FD9\u4E2A\u7248\u672C\u521A\u53D1\u5E03\uFF0C\u5C1A\u672A\u901A\u8FC7 pnpm \u7684\u6700\u77ED\u53D1\u5E03\u65F6\u957F\u68C0\u67E5\uFF1B\u7B49\u51E0\u5C0F\u65F6\u540E\u518D\u8BD5");
  if (code !== void 0) return t("\u5BBF\u4E3B\u62D2\u7EDD\uFF1A{code}", { code });
  return t("\u5BBF\u4E3B\u672A\u8BF4\u660E\u539F\u56E0");
}
function appliedText(change, version) {
  const landed = version ?? change.version;
  if (change.application === "restart-required") {
    return { ok: true, message: t("\u5DF2\u88C5\u597D {version}\uFF0C\u91CD\u542F DSH \u540E\u751F\u6548", { version: landed ?? "" }) };
  }
  return { ok: true, message: t("\u5DF2\u66F4\u65B0\u5230 {version}", { version: landed ?? "" }) };
}
function updateBundleOutcome(update) {
  const change = update.result;
  if (change.application !== "failed" && change.application !== "cancelled") {
    return appliedText(change, update.to);
  }
  const reason = refusalText(change);
  if (update.step === "check") return { ok: false, message: t("\u88C5\u4E0D\u4E0A {to}\uFF1A{reason}", { to: update.to, reason }) };
  if (update.step === "remove") return { ok: false, message: t("\u5378\u8F7D {from} \u5931\u8D25\uFF0C\u672A\u505A\u6539\u52A8\uFF1A{reason}", { from: update.from, reason }) };
  return { ok: false, message: t("\u66F4\u65B0\u5230 {to} \u5931\u8D25\uFF0C\u5DF2\u6062\u590D {from}\uFF1A{reason}", { to: update.to, from: update.from, reason }) };
}
function updateCommands(ctx) {
  let stage = "mounting";
  let manager;
  const ready = ctx.inject(["remote.pluginManager"], (remoteCtx) => {
    const remote = remoteCtx.remote;
    manager = remote.pluginManager;
    stage = manager === void 0 ? "namespace present but methods missing" : "ready";
  });
  const require2 = () => {
    if (manager === void 0) throw new Error(t("\u5BBF\u4E3B\u672A\u63D0\u4F9B\u63D2\u4EF6\u7BA1\u7406\u5668\uFF08remote.pluginManager\uFF09"));
    return manager;
  };
  const updateFromNpm = async (version) => {
    try {
      const pluginManager = require2();
      const listing = unwrap2(await pluginManager.listVersions(PACKAGE_NAME, void 0));
      if (listing.status === "refused") {
        return { ok: false, message: t("\u8BFB\u4E0D\u5230\u53EF\u7528\u7248\u672C\uFF08{problem}\uFF09\uFF1A{reason}", { problem: listing.problem, reason: listing.reason }) };
      }
      const row = listing.versions.find((item) => item.version === version);
      if (row === void 0) {
        return { ok: false, message: t("registry \u4E0A\u6CA1\u6709\u6BD4 {installed} \u66F4\u65B0\u7684 {version}", { installed: listing.installed, version }) };
      }
      if (row.incompatible !== void 0) {
        return { ok: false, message: t("{version} \u8981\u6C42\u7684 DSH \u7248\u672C\u9AD8\u4E8E\u5F53\u524D\u8FD0\u884C\u7248\u672C", { version }) };
      }
      const answer = unwrap2(await pluginManager.updateBundle(PACKAGE_NAME, version, {
        registry: listing.registry,
        requestId: crypto.randomUUID()
      }));
      return updateBundleOutcome(answer);
    } catch (error) {
      return { ok: false, message: t("\u66F4\u65B0\u5931\u8D25\uFF1A{error}", { error: error instanceof Error ? error.message : String(error) }) };
    }
  };
  const installFromGithub = async (version) => {
    let removed;
    try {
      const pluginManager = require2();
      const removal = unwrap2(await pluginManager.removeBundle(PACKAGE_NAME));
      if (removal.application === "failed" || removal.application === "cancelled") {
        return { ok: false, message: t("\u5378\u8F7D\u5F53\u524D\u7248\u672C\u5931\u8D25\uFF0C\u672A\u505A\u6539\u52A8\uFF1A{reason}", { reason: refusalText(removal) }) };
      }
      removed = removal.version;
      const spec = `github:${GITHUB_OWNER}/${PACKAGE_NAME}#v${version}`;
      const install = unwrap2(await pluginManager.installBundle(spec, {
        enabled: true,
        requestId: crypto.randomUUID()
      }));
      if (install.application === "failed" || install.application === "cancelled") {
        throw new Error(refusalText(install));
      }
      return appliedText(install, version);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      if (removed === void 0) return { ok: false, message: t("\u4ECE GitHub \u5B89\u88C5\u5931\u8D25\uFF1A{reason}", { reason }) };
      try {
        const restore = unwrap2(await require2().installBundle(`${PACKAGE_NAME}@${removed}`, {
          enabled: true,
          requestId: crypto.randomUUID()
        }));
        const restored = restore.application !== "failed" && restore.application !== "cancelled";
        return {
          ok: false,
          message: restored ? t("\u4ECE GitHub \u5B89\u88C5\u5931\u8D25\uFF0C\u5DF2\u6062\u590D {removed}\uFF1A{reason}", { removed, reason }) : t("\u4ECE GitHub \u5B89\u88C5\u5931\u8D25\uFF0C\u4E14\u6062\u590D {removed} \u4E5F\u5931\u8D25\uFF08{restore}\uFF09\u2014\u2014\u8BF7\u5728\u63D2\u4EF6\u7BA1\u7406\u91CC\u91CD\u88C5", { removed, restore: refusalText(restore) })
        };
      } catch (restoreError) {
        const detail = restoreError instanceof Error ? restoreError.message : String(restoreError);
        return {
          ok: false,
          message: t("\u4ECE GitHub \u5B89\u88C5\u5931\u8D25\uFF08{reason}\uFF09\uFF0C\u4E14\u65E0\u6CD5\u6062\u590D {removed}\uFF08{detail}\uFF09\u2014\u2014\u8BF7\u5728\u63D2\u4EF6\u7BA1\u7406\u91CC\u91CD\u88C5", { reason, removed, detail })
        };
      }
    }
  };
  return {
    updateFromNpm,
    installFromGithub,
    state: () => stage,
    ready
  };
}

// src/client/Section.tsx
var import_react5 = require("react");

// src/host-i18n.ts
var en2 = {
  // ── accounts ───────────────────────────────────────────────────────────
  "\u8D26\u53F7 id \u65E0\u6548": "Invalid account id",
  "\u8D26\u53F7 id \u4E0E legacy \u6807\u8BB0\u4E0D\u4E00\u81F4": "Account id does not match the legacy marker",
  "\u8D26\u53F7\u540D\u79F0\u8FC7\u957F": "Account name is too long",
  "\u8D26\u53F7\u540D\u79F0\u4E0D\u80FD\u4E3A\u7A7A": "Account name cannot be empty",
  "\u8D26\u53F7\u51ED\u636E\u5F15\u7528\u540D\u65E0\u6548\uFF1A{ref}": "Invalid account credential reference name: {ref}",
  "\u5DE5\u4F5C\u7A7A\u95F4 ID \u4E0D\u80FD\u4E3A\u7A7A\u5B57\u7B26\u4E32": "Workspace ID cannot be an empty string",
  "\u8D26\u53F7\u5217\u8868\u683C\u5F0F\u65E0\u6548": "Invalid account list format",
  "\u6700\u591A\u652F\u6301 {max} \u4E2A\u8D26\u53F7": "At most {max} accounts are supported",
  "\u8D26\u53F7 id \u91CD\u590D\uFF1A{id}": "Duplicate account id: {id}",
  "\u51ED\u636E\u5F15\u7528\u540D\u91CD\u590D\uFF1A{ref}": "Duplicate credential reference name: {ref}",
  "\u5DF2\u8FBE {max} \u4E2A\u8D26\u53F7\u4E0A\u9650\uFF0C\u5F53\u524D\u9009\u4E2D\u7684\u8D26\u53F7\u5FC5\u987B\u5728\u5217\u8868\u4E2D": "Reached the limit of {max} accounts; the currently selected account must be in the list",
  // ── account-command ────────────────────────────────────────────────────
  "\u8D26\u53F7\u547D\u4EE4\u683C\u5F0F\u65E0\u6548": "Invalid account command format",
  "\u8D26\u53F7\u540D\u79F0\u65E0\u6548": "Invalid account name",
  "\u7F3A\u5C11 API Key": "Missing API Key",
  "\u5DE5\u4F5C\u7A7A\u95F4 ID \u65E0\u6548": "Invalid workspace ID",
  "\u8D26\u53F7\u5F15\u7528\u65E0\u6548": "Invalid account reference",
  "\u81EA\u52A8\u5207\u6362\u53D6\u503C\u65E0\u6548": "Invalid auto-switch value",
  "\u672A\u77E5\u7684\u8D26\u53F7\u547D\u4EE4": "Unknown account command",
  "\u8D26\u53F7\u547D\u4EE4\u7ED3\u679C\u65E0\u6548": "Invalid account command result",
  // ── model-params ───────────────────────────────────────────────────────
  "\u5173\u95ED": "Off",
  "\u6700\u4F4E": "Minimal",
  "\u4F4E": "Low",
  "\u4E2D": "Medium",
  "\u9AD8": "High",
  "\u8F83\u9AD8": "Extra high",
  "\u6781\u9AD8": "Ultra",
  "\u6700\u9AD8": "Max",
  // ── usage-contract ─────────────────────────────────────────────────────
  "\u989D\u5EA6\u8BFB\u53D6\u5931\u8D25": "Failed to read quota",
  // ── vela-billing ───────────────────────────────────────────────────────
  "\u672A\u80FD\u4ECE vela \u53D6\u5F97\u5DE5\u4F5C\u7A7A\u95F4 ID\u3002\u8BF7\u786E\u8BA4\u5DF2\u5728 OpenDesign \u684C\u9762\u7AEF\u767B\u5F55\uFF1B\u4E5F\u53EF\u5728\u4E0B\u65B9\u624B\u52A8\u586B\u5199\u5DE5\u4F5C\u7A7A\u95F4 ID \u8986\u76D6\u81EA\u52A8\u63A2\u6D4B\u3002": "Could not get the workspace ID from vela. Make sure you are signed in to the OpenDesign desktop app; you can also enter the workspace ID manually below to override automatic detection.",
  "vela \u672A\u8FD4\u56DE\u5957\u9910\u4FE1\u606F": "vela returned no plan information",
  "vela \u672A\u8FD4\u56DE\u4EFB\u4F55\u989D\u5EA6\u7A97\u53E3": "vela returned no quota windows",
  // ── index ──────────────────────────────────────────────────────────────
  "\u672A\u627E\u5230 vela \u547D\u4EE4\u884C\u3002\uFF08home={home} LOCALAPPDATA={localAppData}\uFF09\u5B89\u88C5\u5E76\u767B\u5F55 OpenDesign \u684C\u9762\u7AEF\u540E\u5373\u53EF\u81EA\u52A8\u8BFB\u53D6\u3002": "vela command line not found. (home={home} LOCALAPPDATA={localAppData}) Install and sign in to the OpenDesign desktop app to read it automatically.",
  "\u672A\u80FD\u8BFB\u53D6\u7F51\u5173\u6A21\u578B\u76EE\u5F55\uFF0C\u6B63\u5728\u663E\u793A\u5185\u7F6E\u7684 Go \u5957\u9910\u5217\u8868": "Could not read the gateway model catalog; showing the built-in Go plan list"
};
var zh2 = Object.fromEntries(
  Object.keys(en2).map((key) => [key, key])
);

// src/client/usage-format.ts
var WARN_AT = 25;
var STOP_AT = 5;
function windowLabel(durationSeconds) {
  const days = durationSeconds / 86400;
  if (Number.isInteger(days) && days >= 1) return days === 1 ? t("1 \u5929") : t("{days} \u5929", { days });
  const hours = durationSeconds / 3600;
  if (Number.isInteger(hours) && hours >= 1) return hours === 1 ? t("1 \u5C0F\u65F6") : t("{hours} \u5C0F\u65F6", { hours });
  const minutes = Math.round(durationSeconds / 60);
  return minutes === 1 ? t("1 \u5206\u949F") : t("{minutes} \u5206\u949F", { minutes });
}
function compactWindowLabel(durationSeconds) {
  const days = durationSeconds / 86400;
  if (Number.isInteger(days) && days >= 1) return `${days}d`;
  const hours = durationSeconds / 3600;
  if (Number.isInteger(hours) && hours >= 1) return `${hours}h`;
  return `${Math.round(durationSeconds / 60)}m`;
}
function resetCountdown(resetsAt, now = Date.now()) {
  const target = Date.parse(resetsAt);
  if (!Number.isFinite(target)) return t("\u91CD\u7F6E\u65F6\u95F4\u672A\u77E5");
  const delta = target - now;
  if (delta <= 0) return t("\u5373\u5C06\u91CD\u7F6E");
  const minutes = Math.floor(delta / 6e4);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes % 1440 / 60);
  const rest = minutes % 60;
  if (days > 0) return t("{days}\u5929 {hours}\u5C0F\u65F6\u540E\u91CD\u7F6E", { days, hours });
  if (hours > 0) return t("{hours}\u5C0F\u65F6 {rest}\u5206\u540E\u91CD\u7F6E", { hours, rest });
  return t("{rest}\u5206\u949F\u540E\u91CD\u7F6E", { rest });
}
function barColor(remaining) {
  if (remaining <= STOP_AT) return "#e5484d";
  if (remaining <= WARN_AT) return "#e5a00d";
  return "#3b82f6";
}
function daysToExhaust(window2, now = Date.now()) {
  const used = Number(window2.usedCredits);
  const limit = Number(window2.limitCredits);
  const reset = Date.parse(window2.resetsAt);
  if (!Number.isFinite(used) || !Number.isFinite(limit) || !Number.isFinite(reset)) return void 0;
  if (used <= 0 || limit <= 0) return void 0;
  const start = reset - window2.durationSeconds * 1e3;
  const elapsed = now - start;
  if (elapsed <= 0) return void 0;
  const perMs = used / elapsed;
  if (perMs <= 0) return void 0;
  return (limit - used) / perMs / 864e5;
}
function relativeTime(iso, now = Date.now()) {
  if (iso === void 0 || iso.length === 0) return void 0;
  const at = Date.parse(iso);
  if (!Number.isFinite(at)) return void 0;
  const minutes = Math.floor((now - at) / 6e4);
  if (minutes < 1) return t("\u521A\u521A");
  if (minutes < 60) return minutes === 1 ? t("1 \u5206\u949F\u524D") : t("{minutes} \u5206\u949F\u524D", { minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? t("1 \u5C0F\u65F6\u524D") : t("{hours} \u5C0F\u65F6\u524D", { hours });
  const days = Math.floor(hours / 24);
  return days === 1 ? t("1 \u5929\u524D") : t("{days} \u5929\u524D", { days });
}

// src/usage-contract.ts
function creditsToNumber(value) {
  if (!/^\d+(\.\d+)?$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
function parseReport(raw) {
  if (raw === void 0 || raw.length === 0) return void 0;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return void 0;
  }
  if (parsed === null || typeof parsed !== "object") return void 0;
  const row = parsed;
  if (typeof row.since !== "number" || typeof row.until !== "number" || typeof row.calls !== "number") return void 0;
  if (!Array.isArray(row.models)) return void 0;
  const models = [];
  for (const entry of row.models) {
    if (entry === null || typeof entry !== "object") continue;
    const model = entry;
    if (typeof model.model !== "string" || typeof model.calls !== "number" || typeof model.inputTokens !== "number" || typeof model.outputTokens !== "number" || typeof model.costUsd !== "number") continue;
    models.push({
      model: model.model,
      calls: model.calls,
      inputTokens: model.inputTokens,
      outputTokens: model.outputTokens,
      cacheReadTokens: typeof model.cacheReadTokens === "number" ? model.cacheReadTokens : 0,
      cacheWriteTokens: typeof model.cacheWriteTokens === "number" ? model.cacheWriteTokens : 0,
      costUsd: model.costUsd,
      unpricedCalls: typeof model.unpricedCalls === "number" ? model.unpricedCalls : 0
    });
  }
  const accounts = [];
  if (Array.isArray(row.accounts)) {
    for (const entry of row.accounts) {
      if (entry === null || typeof entry !== "object") continue;
      const account = entry;
      if (typeof account.accountRef !== "string" || typeof account.calls !== "number" || typeof account.inputTokens !== "number" || typeof account.outputTokens !== "number" || typeof account.costUsd !== "number") continue;
      accounts.push({
        accountRef: account.accountRef,
        calls: account.calls,
        inputTokens: account.inputTokens,
        outputTokens: account.outputTokens,
        cacheReadTokens: typeof account.cacheReadTokens === "number" ? account.cacheReadTokens : 0,
        cacheWriteTokens: typeof account.cacheWriteTokens === "number" ? account.cacheWriteTokens : 0,
        costUsd: account.costUsd,
        unpricedCalls: typeof account.unpricedCalls === "number" ? account.unpricedCalls : 0
      });
    }
  }
  return {
    since: row.since,
    until: row.until,
    calls: row.calls,
    inputTokens: typeof row.inputTokens === "number" ? row.inputTokens : 0,
    outputTokens: typeof row.outputTokens === "number" ? row.outputTokens : 0,
    cacheReadTokens: typeof row.cacheReadTokens === "number" ? row.cacheReadTokens : 0,
    cacheWriteTokens: typeof row.cacheWriteTokens === "number" ? row.cacheWriteTokens : 0,
    costUsd: typeof row.costUsd === "number" ? row.costUsd : 0,
    unpricedCalls: typeof row.unpricedCalls === "number" ? row.unpricedCalls : 0,
    models,
    ...accounts.length > 0 ? { accounts } : {},
    pricedAs: "base-tier"
  };
}
function parseUsage(raw) {
  if (raw === void 0 || raw.length === 0) return void 0;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return void 0;
  }
  if (parsed === null || typeof parsed !== "object") return void 0;
  const row = parsed;
  if (typeof row.asOf !== "string" || typeof row.tier !== "string" || typeof row.eligible !== "boolean") return void 0;
  if (!Array.isArray(row.windows)) return void 0;
  const windows = [];
  for (const entry of row.windows) {
    if (entry === null || typeof entry !== "object") continue;
    const window2 = entry;
    if (typeof window2.durationSeconds !== "number" || typeof window2.usedCredits !== "string" || typeof window2.limitCredits !== "string" || typeof window2.remainingCredits !== "string" || typeof window2.resetsAt !== "string") continue;
    windows.push({
      status: window2.status === "unknown" ? "unknown" : "ok",
      durationSeconds: window2.durationSeconds,
      usedCredits: window2.usedCredits,
      limitCredits: window2.limitCredits,
      remainingCredits: window2.remainingCredits,
      percentUsed: typeof window2.percentUsed === "number" ? window2.percentUsed : null,
      resetsAt: window2.resetsAt
    });
  }
  let result = {
    asOf: row.asOf,
    tier: row.tier,
    eligible: row.eligible,
    windows,
    ...typeof row.error === "string" ? { error: row.error } : {},
    ...typeof row.attemptedAt === "string" ? { attemptedAt: row.attemptedAt } : {}
  };
  if (typeof row.creditsPerUsd === "number" && row.creditsPerUsd > 0) {
    result = { ...result, creditsPerUsd: row.creditsPerUsd };
  }
  const wallet = row.wallet;
  if (wallet !== null && typeof wallet === "object") {
    const walletRow = wallet;
    if (typeof walletRow.balanceUsd === "string") {
      return {
        ...result,
        wallet: typeof walletRow.subscriptionPeriodEnd === "string" ? { balanceUsd: walletRow.balanceUsd, subscriptionPeriodEnd: walletRow.subscriptionPeriodEnd } : { balanceUsd: walletRow.balanceUsd }
      };
    }
  }
  return result;
}

// src/diagnostics.ts
function parseRouteDiagnostics(raw) {
  if (raw === void 0 || raw.length === 0) return void 0;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return void 0;
  }
  if (parsed === null || typeof parsed !== "object") return void 0;
  const row = parsed;
  if (typeof row.registered !== "boolean" || typeof row.enabled !== "boolean" || typeof row.credentialResolved !== "boolean" || typeof row.triedRef !== "string") return void 0;
  return {
    registered: row.registered,
    enabled: row.enabled,
    credentialResolved: row.credentialResolved,
    triedRef: row.triedRef,
    ...typeof row.lastError === "string" ? { lastError: row.lastError } : {},
    modelCount: typeof row.modelCount === "number" ? row.modelCount : 0,
    ...typeof row.attachmentsMounted === "boolean" ? { attachmentsMounted: row.attachmentsMounted } : {},
    asOf: typeof row.asOf === "string" ? row.asOf : ""
  };
}

// src/model-params.ts
var MODEL_DEFAULTS = {
  // Anthropic: 1M context (widened from the earlier 200K) and 128K max output.
  // The context figure is independently confirmed: overflowing the endpoint
  // reports "maximum context length is 1000000 tokens".
  "claude-haiku-5.5": { contextWindow: 1e6, maxTokens: 128e3, inputModalities: ["text", "image"], reasoningEfforts: ["none", "minimal", "low", "medium", "high", "xhigh", "max"] },
  // api-docs.deepseek.com/zh-cn/quick_start/pricing: 1M context, 384K output.
  // Its footnote 1 says both retired ids (`deepseek-v4-flash` and
  // `deepseek-v4-flash-vision-exp`) are still callable but now served by
  // DeepSeek-V4.1-Flash-1017 — so both inherit V4.1-Flash's limits *and* its
  // image support. Declaring only one of them image-capable described the same
  // backend two different ways and hid the capability behind the other id.
  "deepseek-v4-flash": { contextWindow: 1e6, maxTokens: 384e3, inputModalities: ["text", "image"], reasoningEfforts: ["none", "minimal", "low", "medium", "high", "xhigh", "ultra", "max"] },
  "deepseek-v4-flash-vision-exp": { contextWindow: 1e6, maxTokens: 384e3, inputModalities: ["text", "image"], reasoningEfforts: ["none", "minimal", "low", "medium", "high", "xhigh", "ultra", "max"] },
  // The same pricing table's 功能 row marks 图像理解 as 不支持 for V4-Pro.
  "deepseek-v4-pro": { contextWindow: 1e6, maxTokens: 384e3, inputModalities: ["text"], reasoningEfforts: ["none", "minimal", "low", "medium", "high", "xhigh", "ultra", "max"] },
  "deepseek-v4.1-flash": { contextWindow: 1e6, maxTokens: 384e3, inputModalities: ["text", "image"], reasoningEfforts: ["none", "minimal", "low", "medium", "high", "xhigh", "ultra", "max"] },
  // The slow tier of the model above, so everything it inherits comes from the
  // same vendor table. DeepSeek documents neither the id nor its limits: the
  // name and the tier itself are OpenDesign's (https://open-design.ai/pricing/
  // lists "DeepSeek V4.1 Flash Eco" and https://open-design.ai/model-credits/
  // warns it "may respond more slowly at times", recommending it for batch
  // work). Everything else here was probed against the same gateway: every
  // effort base takes is accepted except `ultra`, which fails deterministically
  // with `[code=upstream_error]` in under a second across five rounds, so the
  // list stops at `max` without `ultra`; `max_tokens: 384000` is accepted; and
  // images are read correctly (a purple/yellow split answers "purple and
  // yellow"), making the gateway's `input_modalities: ["text"]` for this id
  // wrong in the same way its output_budget was.
  "deepseek-v4.1-flash-eco": { contextWindow: 1e6, maxTokens: 384e3, inputModalities: ["text", "image"], reasoningEfforts: ["none", "minimal", "low", "medium", "high", "xhigh", "max"] },
  // docs.bigmodel.cn/cn/guide/models/vlm/glm-5.3-flash and its English mirror
  // docs.z.ai/guides/vlm/glm-5.3-flash both state 1M context, 128K max output.
  "glm-5.3-flash": { contextWindow: 1e6, maxTokens: 128e3, inputModalities: ["text", "image"], reasoningEfforts: ["low", "high", "max"] },
  "glm-5.3-flashx": { contextWindow: 1e6, maxTokens: 128e3, inputModalities: ["text", "image"], reasoningEfforts: ["low", "high", "max"] },
  // OpenAI: 1,050,000 total context, 922,000 max input, 128,000 max output.
  // The three figures are consistent — 922000 + 128000 = 1050000 — which is the
  // same shape as Hy4 Preview's 960000 + 64000. Note that a 1.5M-token prompt
  // was accepted without an error, so the endpoint does not enforce this bound
  // itself; the documented limit is the one used here.
  "gpt-6-luna": { contextWindow: 105e4, maxTokens: 128e3, inputModalities: ["text", "image"], reasoningEfforts: ["none", "minimal", "low", "medium", "high", "xhigh", "ultra", "max"] },
  // tencentcloud.com/techpedia/148044: 1M context, 960K max input, 64K output.
  "hy4-preview": { contextWindow: 1e6, maxTokens: 64e3, inputModalities: ["text"], reasoningEfforts: ["none", "minimal", "low", "medium", "high", "xhigh", "max"] },
  // platform.kimi.com/docs/guide/kimi-k2-7-code-quickstart: 256K context, and
  // the endpoint reports "Range of max_tokens should be [1, 262144]".
  "kimi-k2.7-code": { contextWindow: 262144, maxTokens: 262144, inputModalities: ["text", "image"], reasoningEfforts: ["none", "minimal", "low", "medium", "high", "xhigh", "max"] },
  // mimo.mi.com/docs/zh-CN/quick-start/summary/model: 1M context, 128K output.
  "mimo-v2.6-flash": { contextWindow: 1e6, maxTokens: 128e3, inputModalities: ["text", "image"], reasoningEfforts: ["none", "minimal", "low", "medium", "high", "xhigh", "max"] },
  "mimo-v2.6-pro": { contextWindow: 1e6, maxTokens: 128e3, inputModalities: ["text", "image"], reasoningEfforts: ["none", "minimal", "low", "medium", "high", "xhigh", "max"] },
  // platform.minimax.io/docs/guides/text-generation: 1M context. The model always
  // thinks, so `none` is not an option — the gateway answers 400 every time it is
  // sent, which matches the vendor note that this id "requires adaptive thinking".
  // Its effort list is the only one in this table that starts at `minimal` while
  // still reaching `max`; `ultra` is rejected the same way. The 524,288 output
  // ceiling is measured, not documented: 524,288 is accepted and 524,289 is not.
  "minimax-m3.1-flash": { contextWindow: 1e6, maxTokens: 524288, inputModalities: ["text", "image"], reasoningEfforts: ["minimal", "low", "medium", "high", "xhigh", "max"] }
};
var GENERIC_DEFAULTS = Object.freeze({
  contextWindow: 1e6,
  maxTokens: 128e3,
  inputModalities: Object.freeze(["text", "image"]),
  reasoningEfforts: Object.freeze([
    "none",
    "minimal",
    "low",
    "medium",
    "high",
    "xhigh",
    "ultra",
    "max"
  ])
});
var MIN_CONTEXT_WINDOW = 1e3;
var MAX_CONTEXT_WINDOW = 1e7;
var MIN_MAX_TOKENS = 1;
var MAX_MAX_TOKENS = 2e6;
function parseModelParams(raw) {
  if (raw === void 0 || raw.length === 0) return {};
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return {};
  const out = {};
  for (const [model, value] of Object.entries(parsed)) {
    if (value === null || typeof value !== "object") continue;
    const row = value;
    const entry = {
      ...typeof row.contextWindow === "number" ? { contextWindow: row.contextWindow } : {},
      ...typeof row.maxTokens === "number" ? { maxTokens: row.maxTokens } : {}
    };
    if (entry.contextWindow !== void 0 || entry.maxTokens !== void 0) out[model] = entry;
  }
  return out;
}
function parseEnabledModels(raw) {
  if (raw === void 0 || raw.length === 0) return [];
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((id) => typeof id === "string" && id.length > 0);
}
function isModelEnabled(model, enabled) {
  return enabled.length === 0 || enabled.includes(model);
}

// src/catalog.ts
var GO_DESIGN_PLAN_MODELS = [
  { id: "deepseek-v4.1-flash", name: "DeepSeek V4.1 Flash" },
  { id: "deepseek-v4.1-flash-eco", name: "DeepSeek V4.1 Flash Eco" },
  { id: "deepseek-v4-flash", name: "DeepSeek V4 Flash" },
  { id: "deepseek-v4-flash-vision-exp", name: "DeepSeek V4 Flash Vision Exp" },
  { id: "deepseek-v4-pro", name: "DeepSeek V4 Pro" },
  { id: "claude-haiku-5.5", name: "Claude Haiku 5.5" },
  { id: "gpt-6-luna", name: "GPT-6 Luna" },
  { id: "glm-5.3-flash", name: "GLM-5.3 Flash" },
  { id: "glm-5.3-flashx", name: "GLM-5.3 Flash-X" },
  { id: "kimi-k2.7-code", name: "Kimi K2.7 Code" },
  { id: "mimo-v2.6-flash", name: "MiMo V2.6 Flash" },
  { id: "mimo-v2.6-pro", name: "MiMo V2.6 Pro" },
  { id: "minimax-m3.1-flash", name: "MiniMax M3.1 Flash" },
  { id: "hy4-preview", name: "Hunyuan H4 Preview" }
];
var NAME_FIXES = Object.freeze({
  deepseek: "DeepSeek",
  gpt: "GPT",
  glm: "GLM",
  kimi: "Kimi",
  mimo: "MiMo",
  minimax: "MiniMax",
  openai: "OpenAI",
  claude: "Claude",
  gemini: "Gemini",
  grok: "Grok",
  qwen: "Qwen",
  hy: "Hunyuan",
  seed: "Seedream",
  nano: "Nano",
  banana: "Banana",
  image: "Image",
  seedream: "Seedream"
});
function displayNameOf(id) {
  const known = GO_DESIGN_PLAN_MODELS.find((model) => model.id === id);
  if (known !== void 0) return known.name;
  if (id.length === 0) return "";
  return id.split("-").map((part) => {
    const fix = NAME_FIXES[part.toLowerCase()];
    if (fix !== void 0) return fix;
    if (/^\d/u.test(part)) return part;
    return part.length === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1);
  }).join(" ");
}
function parseCatalog(raw) {
  if (raw === void 0 || raw.length === 0) return void 0;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return void 0;
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return void 0;
  const row = parsed;
  const ids = row.ids;
  if (!Array.isArray(ids)) return void 0;
  const clean = ids.filter((id) => typeof id === "string" && id.length > 0);
  const rawImages = row.imageIds;
  const images = Array.isArray(rawImages) ? rawImages.filter((id) => typeof id === "string" && clean.includes(id)) : [];
  const source = row.source === "fallback" ? "fallback" : "gateway";
  return {
    asOf: typeof row.asOf === "string" && row.asOf.length > 0 ? row.asOf : void 0,
    source,
    ids: clean,
    imageIds: images,
    error: typeof row.error === "string" && row.error.length > 0 ? row.error : void 0
  };
}
function catalogRowsOf(snapshot) {
  if (snapshot === void 0) return GO_DESIGN_PLAN_MODELS;
  const images = new Set(snapshot.imageIds);
  return snapshot.ids.map((id) => {
    const row = { id, name: displayNameOf(id) };
    return images.has(id) ? { ...row, imageGeneration: true } : row;
  });
}

// css-module:src/client/ui/primitives.module.css
var primitives_default = { "bar": "tar28W_bar", "barFill": "tar28W_barFill", "card": "tar28W_card", "cardActions": "tar28W_cardActions", "cardBadge": "tar28W_cardBadge", "cardBody": "tar28W_cardBody", "cardBodyColumns": "tar28W_cardBodyColumns", "cardDesc": "tar28W_cardDesc", "cardHead": "tar28W_cardHead", "cardHeading": "tar28W_cardHeading", "cardTitle": "tar28W_cardTitle", "cardTopLine": "tar28W_cardTopLine", "divider": "tar28W_divider", "field": "tar28W_field", "fieldHint": "tar28W_fieldHint", "fieldLabel": "tar28W_fieldLabel", "hint": "tar28W_hint", "input": "tar28W_input", "row": "tar28W_row", "rowControl": "tar28W_rowControl", "rowHint": "tar28W_rowHint", "rowLabel": "tar28W_rowLabel", "rowLabelWrap": "tar28W_rowLabelWrap", "rowText": "tar28W_rowText", "rowTop": "tar28W_rowTop", "stat": "tar28W_stat", "statHint": "tar28W_statHint", "statLabel": "tar28W_statLabel", "statValue": "tar28W_statValue" };

// css-module:src/client/controls.module.css
var controls_default = { "button": "UuWFJW_button", "danger": "UuWFJW_danger", "ghost": "UuWFJW_ghost", "md": "UuWFJW_md", "outline": "UuWFJW_outline", "primary": "UuWFJW_primary", "sm": "UuWFJW_sm", "switch": "UuWFJW_switch", "tag": "UuWFJW_tag", "thumb": "UuWFJW_thumb" };

// src/client/controls.tsx
var import_jsx_runtime = require("react/jsx-runtime");
var toneAttr = {
  neutral: "neutral",
  ok: "success",
  warn: "warning",
  stop: "danger",
  info: "info"
};
function Tag({ tone = "neutral", children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: controls_default.tag, "data-tone": toneAttr[tone], children });
}
function Switch({ checked, onChange, label, disabled, title, className }) {
  const cls = className === void 0 || className.length === 0 ? controls_default.switch : `${controls_default.switch} ${className}`;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "button",
    {
      type: "button",
      role: "switch",
      "aria-checked": checked,
      "aria-label": label,
      title: title ?? label,
      disabled: disabled === true,
      className: cls,
      onClick: () => {
        onChange(!checked);
      },
      children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: controls_default.thumb })
    }
  );
}
function Button({
  children,
  onClick,
  variant = "ghost",
  size = "sm",
  disabled,
  title,
  type = "button",
  className,
  ariaPressed
}) {
  const variantCls = variant === "primary" ? controls_default.primary : variant === "danger" ? controls_default.danger : variant === "outline" ? controls_default.outline : controls_default.ghost;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "button",
    {
      type,
      onClick,
      disabled: disabled === true,
      title,
      "aria-pressed": ariaPressed,
      className: [controls_default.button, size === "md" ? controls_default.md : controls_default.sm, variantCls, className].filter(Boolean).join(" "),
      children
    }
  );
}

// src/client/ui/primitives.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
function cx(...names) {
  return names.filter((name) => typeof name === "string" && name.length > 0).join(" ");
}
var badgeTone = {
  neutral: primitives_default.badgeNeutral ?? "",
  ok: primitives_default.badgeOk ?? "",
  warn: primitives_default.badgeWarn ?? "",
  stop: primitives_default.badgeStop ?? ""
};
function Card({ title, description, badge, actions, children, columns }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: primitives_default.card, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: primitives_default.cardHead, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: primitives_default.cardTopLine, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: primitives_default.cardHeading, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { className: primitives_default.cardTitle, children: title }),
          badge !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: primitives_default.cardBadge, children: badge })
        ] }),
        actions !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: primitives_default.cardActions, children: actions })
      ] }),
      description !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: primitives_default.cardDesc, children: description })
    ] }),
    children !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: cx(primitives_default.cardBody, columns === true && primitives_default.cardBodyColumns), children })
  ] });
}
function Row({ label, hint, children, htmlFor, align }) {
  const heading = /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: primitives_default.rowText, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: primitives_default.rowLabel, children: label }),
    hint !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: primitives_default.rowHint, children: hint })
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: cx(primitives_default.row, align === "top" && primitives_default.rowTop), children: [
    htmlFor === void 0 ? heading : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("label", { htmlFor, className: primitives_default.rowLabelWrap, children: heading }),
    children !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: primitives_default.rowControl, children })
  ] });
}
function Badge({ tone = "neutral", children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Tag, { tone, children });
}
function Switch2({ checked, onChange, label, disabled }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Switch, { checked, onChange, label, disabled });
}
function Button2({ children, onClick, variant = "ghost", disabled, title, type = "button", size = "sm", className }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { onClick, variant, size, disabled, title, type, className, children });
}
function Bar({ percent, color, label }) {
  const clamped = Math.max(0, Math.min(100, percent));
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "div",
    {
      className: primitives_default.bar,
      role: "progressbar",
      "aria-valuenow": clamped,
      "aria-valuemin": 0,
      "aria-valuemax": 100,
      "aria-label": label,
      children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: primitives_default.barFill, style: { width: `${clamped}%`, background: color } })
    }
  );
}
function Field({ label, hint, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: primitives_default.field, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: primitives_default.fieldLabel, children: label }),
    children,
    hint !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: primitives_default.fieldHint, children: hint })
  ] });
}
function Input({ value, onChange, placeholder, type = "text" }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "input",
    {
      className: primitives_default.input,
      type,
      value,
      placeholder,
      autoComplete: "off",
      spellCheck: false,
      onChange: (event) => {
        onChange(event.target.value);
      }
    }
  );
}

// css-module:src/client/QuotaCard.module.css
var QuotaCard_default = { "actions": "VzTc-W_actions", "barLine": "VzTc-W_barLine", "body": "VzTc-W_body", "missing": "VzTc-W_missing", "spend": "VzTc-W_spend", "stamp": "VzTc-W_stamp", "wallet": "VzTc-W_wallet", "walletValue": "VzTc-W_walletValue", "window": "VzTc-W_window", "windowFoot": "VzTc-W_windowFoot", "windowHead": "VzTc-W_windowHead", "windowMeta": "VzTc-W_windowMeta", "windowName": "VzTc-W_windowName", "windowPercent": "VzTc-W_windowPercent" };

// src/client/QuotaCard.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
function WindowRow({ window: window2, creditsPerUsd }) {
  useUiLocale();
  const used = window2.percentUsed;
  const remaining = used === null ? null : Math.max(0, 100 - used);
  const label = windowLabel(window2.durationSeconds);
  const dollars = (credits) => {
    if (creditsPerUsd === void 0 || creditsPerUsd <= 0) return void 0;
    const used2 = creditsToNumber(credits);
    if (used2 === null) return void 0;
    return `$${(used2 / creditsPerUsd).toFixed(2)}`;
  };
  const exhaust = daysToExhaust(window2);
  const usedUsd = dollars(window2.usedCredits);
  const limitUsd = dollars(window2.limitCredits);
  const remainingUsd = (() => {
    if (creditsPerUsd === void 0 || creditsPerUsd <= 0) return void 0;
    const left = creditsToNumber(window2.remainingCredits);
    if (left === null) return void 0;
    return `$${(left / creditsPerUsd).toFixed(2)}`;
  })();
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: QuotaCard_default.window, children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: QuotaCard_default.windowHead, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: QuotaCard_default.windowName, children: t("{label}\u989D\u5EA6", { label }) }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: QuotaCard_default.windowMeta, children: resetCountdown(window2.resetsAt) })
    ] }),
    remaining === null ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: QuotaCard_default.missing, children: t("\u6B64\u7A97\u53E3\u672A\u8FD4\u56DE\u53EF\u7528\u9650\u989D\uFF08\u5DF2\u7528 {used} / \u9650\u989D {limit}\uFF09", { used: window2.usedCredits, limit: window2.limitCredits }) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: QuotaCard_default.barLine, children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Bar, { percent: remaining, color: barColor(remaining), label: t("{label}\u989D\u5EA6\u5269\u4F59\u767E\u5206\u6BD4", { label }) }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: QuotaCard_default.windowPercent, children: t("\u5269\u4F59 {percent}%", { percent: remaining }) })
      ] }),
      remainingUsd !== void 0 && limitUsd !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: QuotaCard_default.windowFoot, children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: t("\u5269\u4F59 {left} / {limit}", { left: remainingUsd, limit: limitUsd }) }),
        usedUsd !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: t("\uFF08\u5DF2\u7528 {used}\uFF09", { used: usedUsd }) }),
        exhaust !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: t("\xB7 \u7167\u6B64\u901F\u7387\u7EA6 {days} \u5929\u7528\u5B8C", { days: exhaust < 1 ? t("\u4E0D\u8DB3 1") : exhaust.toFixed(1) }) })
      ] })
    ] })
  ] });
}
function QuotaCard({ snapshot, loading, ledgerCostUsd, onRefresh, refreshing }) {
  useUiLocale();
  if (loading && snapshot === void 0) {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Card, { title: t("\u8BA2\u9605\u989D\u5EA6"), children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: QuotaCard_default.missing, children: t("\u6B63\u5728\u8BFB\u53D6\u989D\u5EA6\u2026") }) });
  }
  if (snapshot === void 0) {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Card, { title: t("\u8BA2\u9605\u989D\u5EA6"), description: t("\u52FE\u9009\u4E0B\u65B9\u300C\u4F7F\u7528\u672C\u673A OpenDesign \u7684\u767B\u5F55\u51ED\u8BC1\u300D\u540E\u5373\u53EF\u663E\u793A\u771F\u5B9E\u7684 5 \u5C0F\u65F6 / 7 \u5929\u989D\u5EA6\u3002"), children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: QuotaCard_default.missing, children: t("\u5C1A\u672A\u8BFB\u53D6\u3002") }) });
  }
  if (snapshot.error !== void 0 && snapshot.windows.length === 0) {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Card, { title: t("\u8BA2\u9605\u989D\u5EA6"), badge: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "stop", children: t("\u8BFB\u53D6\u5931\u8D25") }), children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: QuotaCard_default.missing, children: snapshot.error }) });
  }
  const period = snapshot.wallet === void 0 ? "" : snapshot.wallet.subscriptionPeriodEnd === void 0 ? t(" \xB7 \u989D\u5EA6\u7528\u5C3D\u540E\u6309\u91CF\u4ED8\u8D39") : t(" \xB7 \u5468\u671F\u81F3 {date}", { date: new Date(snapshot.wallet.subscriptionPeriodEnd).toLocaleDateString() });
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
    Card,
    {
      title: t("\u8BA2\u9605\u989D\u5EA6"),
      description: snapshot.error === void 0 ? void 0 : t("\u90E8\u5206\u6570\u636E\u7F3A\u5931\uFF1A{error}", { error: snapshot.error }),
      actions: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: QuotaCard_default.actions, children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: QuotaCard_default.stamp, children: t("\u8BFB\u53D6\u4E8E {time}", { time: new Date(snapshot.asOf).toLocaleTimeString() }) }),
        onRefresh !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Button2,
          {
            onClick: onRefresh,
            disabled: refreshing === true,
            title: t("\u7ACB\u5373\u8BFB\u53D6\u4E00\u6B21\u989D\u5EA6\uFF08\u7EA6\u9700 2 \u79D2\uFF09"),
            children: refreshing === true ? t("\u8BFB\u53D6\u4E2D\u2026") : t("\u5237\u65B0")
          }
        )
      ] }),
      children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: QuotaCard_default.body, children: [
        snapshot.windows.map((window2) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(WindowRow, { window: window2, creditsPerUsd: snapshot.creditsPerUsd }, window2.durationSeconds)),
        snapshot.wallet !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: QuotaCard_default.wallet, children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
            t("\u94B1\u5305\u4F59\u989D"),
            " ",
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: QuotaCard_default.walletValue, children: [
              "$",
              snapshot.wallet.balanceUsd
            ] }),
            period
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: QuotaCard_default.windowMeta, children: t("\u5E76\u53D1 10\uFF08\u6309 2026-10-19 \u5B98\u65B9\u53E3\u5F84\uFF09") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(PlanSpendComparison, { snapshot, ledgerCostUsd })
      ] })
    }
  );
}
function PlanSpendComparison({ snapshot, ledgerCostUsd }) {
  useUiLocale();
  const rate = snapshot.creditsPerUsd;
  if (rate === void 0 || rate <= 0) return void 0;
  const weekly = snapshot.windows.reduce(
    (widest, window2) => widest === void 0 || window2.durationSeconds > widest.durationSeconds ? window2 : widest,
    void 0
  );
  if (weekly === void 0) return void 0;
  const planUsd = creditsToNumber(weekly.usedCredits);
  if (planUsd === null) return void 0;
  const planSpent = planUsd / rate;
  const measured = ledgerCostUsd;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: QuotaCard_default.spend, children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: t("\u672C\u5468\u671F\u5DF2\u6263 {usd} \u7F8E\u5143\uFF08\u6309 {rate} credits = $1 \u6298\u7B97\uFF09", { usd: planSpent.toFixed(2), rate }) }),
    measured !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: t("\u7ECF\u672C\u63D2\u4EF6 {usd} \u7F8E\u5143\uFF08\u6309\u5382\u5546\u5355\u4EF7\u4F30\u7B97\uFF0C\u4E0D\u542B\u5B98\u65B9\u5BA2\u6237\u7AEF\u4E0E\u5176\u4ED6\u5DE5\u5177\uFF09", { usd: measured.toFixed(4) }) })
  ] });
}

// src/client/BillingCard.tsx
var import_react2 = require("react");

// css-module:src/client/BillingCard.module.css
var BillingCard_default = { "aligned": "l6_ZmG_aligned", "alignedAt": "l6_ZmG_alignedAt", "allowance": "l6_ZmG_allowance", "block": "l6_ZmG_block", "chevron": "l6_ZmG_chevron", "cost": "l6_ZmG_cost", "disclosure": "l6_ZmG_disclosure", "divider": "l6_ZmG_divider", "note": "l6_ZmG_note" };

// src/client/BillingCard.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
var MONTHLY_WINDOW_SECONDS = 7 * 86400;
function spentFromCredits(credits, creditsPerUsd) {
  if (creditsPerUsd === void 0 || !Number.isFinite(creditsPerUsd) || creditsPerUsd <= 0) return void 0;
  const value = creditsToNumber(credits);
  if (value === null) return void 0;
  return value / creditsPerUsd;
}
function usd(value) {
  return value === void 0 ? "\u2014" : `$${value.toFixed(2)}`;
}
function widestWindow(windows) {
  return windows.reduce(
    (best, window2) => best === void 0 || window2.durationSeconds > best.durationSeconds ? window2 : best,
    void 0
  );
}
function alignedAtText(at) {
  const date = new Date(at);
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hour = String(date.getHours()).padStart(2, "0");
  const minute = String(date.getMinutes()).padStart(2, "0");
  return t("{month}\u6708{day}\u65E5 {hour}:{minute}", { month, day, hour, minute });
}
function BillingCard({ snapshot, plan, measuredUsd, baseline, onAlign, editable }) {
  useUiLocale();
  const [costOpen, setCostOpen] = (0, import_react2.useState)(false);
  if (snapshot === void 0) {
    return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Card, { title: t("\u5957\u9910\u5BF9\u8D26"), children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: BillingCard_default.note, children: t("\u5C1A\u672A\u8BFB\u53D6\u989D\u5EA6\uFF0C\u65E0\u6CD5\u5BF9\u8D26\u3002") }) });
  }
  const widest = widestWindow(snapshot.windows);
  const monthly = widest !== void 0 && widest.durationSeconds >= MONTHLY_WINDOW_SECONDS ? widest : void 0;
  const monthlySpent = monthly === void 0 ? void 0 : spentFromCredits(monthly.usedCredits, snapshot.creditsPerUsd);
  const projected = (() => {
    if (monthlySpent === void 0 || monthly === void 0) return void 0;
    const start = Date.parse(monthly.resetsAt) - monthly.durationSeconds * 1e3;
    if (!Number.isFinite(start)) return void 0;
    const elapsed = Date.now() - start;
    if (elapsed <= 0) return void 0;
    return monthlySpent / elapsed * 30 * 864e5;
  })();
  const percent = monthlySpent === void 0 || plan === void 0 || plan.monthlyCapUsd <= 0 ? void 0 : Math.round(monthlySpent / plan.monthlyCapUsd * 100);
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
    Card,
    {
      title: t("\u5957\u9910\u5BF9\u8D26"),
      description: t("\u5B98\u65B9\u5BA3\u4F20\u989D\u5EA6\u4E0E\u63D2\u4EF6\u5B9E\u6D4B\u6210\u672C\u5206\u5F00\u5217\uFF0C\u4E8C\u8005\u53E3\u5F84\u4E0D\u540C\u3002"),
      children: [
        plan !== void 0 && monthly !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: BillingCard_default.block, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: BillingCard_default.allowance, children: [
            t("\u6708\u603B\u989D\u5EA6 {spent} / {cap}", { spent: usd(monthlySpent), cap: usd(plan.monthlyCapUsd) }),
            percent !== void 0 && t("\uFF08{percent}%\uFF09", { percent })
          ] }),
          projected !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: BillingCard_default.note, children: [
            t("\u6309\u5F53\u524D\u901F\u7387\u5916\u63A8\uFF0C\u6574\u6708\u7EA6 {usd}", { usd: usd(projected) }),
            plan.monthlyCapUsd > 0 && t("\uFF08\u76F8\u5F53\u4E8E\u6708\u989D\u5EA6\u7684 {percent}%\uFF09", { percent: Math.round(projected / plan.monthlyCapUsd * 100) }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { style: { opacity: 0.85 }, children: [
              " ",
              t("\u2014 \u5916\u63A8\u503C\uFF0C\u4EC5\u4F5C\u53C2\u8003")
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: BillingCard_default.note, children: t("\u6708\u603B\u989D\u5EA6\u53D6\u5B98\u65B9\u9875\u7684\u5BA3\u4F20\u503C\uFF1B\u7A97\u53E3\u8BFB\u6570\u6309 10,000 credits/\u7F8E\u5143\u6298\u7B97\uFF0C\u4E24\u8005\u76F8\u5DEE\u7EA6 3.7 \u500D\uFF0C\u53E3\u5F84\u4EE5\u7A97\u53E3\u4E3A\u51C6\uFF08\u89C1 docs/quota.md\uFF09") })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: BillingCard_default.divider, children: baseline === void 0 ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          Button2,
          {
            disabled: onAlign === void 0 || !editable,
            onClick: onAlign === void 0 ? void 0 : () => onAlign(),
            children: t("\u5BF9\u9F50\u5F53\u524D\u5468\u671F")
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(AlignmentSummary, { baseline, monthly, snapshot, measuredUsd }) }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: BillingCard_default.divider, children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("button", { type: "button", className: BillingCard_default.disclosure, onClick: () => setCostOpen((open) => !open), "aria-expanded": costOpen, children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: BillingCard_default.chevron, children: costOpen ? "\u25BE" : "\u25B8" }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: t("\u7B49\u4EF7 API \u6210\u672C\uFF08\u4EC5\u4F9B\u53C2\u8003\uFF09") })
          ] }),
          costOpen && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: BillingCard_default.cost, children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: t("\u5B9E\u6D4B {value}", { value: measuredUsd === void 0 ? t("\u6682\u65E0\u6570\u636E") : `$${measuredUsd.toFixed(4)}` }) }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: BillingCard_default.note, children: t("\u6309\u5404\u5382\u5546\u516C\u5F00\u5355\u4EF7\u4F30\u7B97\uFF1B\u5957\u9910\u6309 credits \u8BA1\u8D39\u4E14\u7F13\u5B58\u8F93\u5165\u5360\u6BD4\u4E0D\u540C\uFF0C\u6B64\u503C\u4EC5\u4F9B\u53C2\u8003\uFF0C\u4E0D\u4EE3\u8868\u8D26\u5355\u3002") })
          ] })
        ] })
      ]
    }
  );
}
function AlignmentSummary({ baseline, monthly, snapshot, measuredUsd }) {
  useUiLocale();
  const usedNow = monthly === void 0 ? null : creditsToNumber(monthly.usedCredits);
  const rate = snapshot.creditsPerUsd;
  const planUsd = usedNow === null || rate === void 0 || rate <= 0 ? void 0 : Math.max(0, (usedNow - baseline.credits) / rate);
  const measuredDelta = measuredUsd === void 0 ? void 0 : Math.max(0, measuredUsd - baseline.measuredUsd);
  const ratio = planUsd !== void 0 && planUsd > 0 && measuredDelta !== void 0 && measuredDelta > 0 ? planUsd / measuredDelta : void 0;
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: BillingCard_default.aligned, children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: BillingCard_default.alignedAt, children: t("\u81EA {at} \u8D77\u7684\u589E\u91CF", { at: alignedAtText(baseline.at) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { children: [
      t("\u5957\u9910 {plan} \xB7 \u5B9E\u6D4B {measured}", { plan: usd(planUsd), measured: usd(measuredDelta) }),
      ratio !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: BillingCard_default.alignedAt, children: t(" \xB7 \u6BD4\u503C {ratio}", { ratio: ratio.toFixed(1) }) })
    ] })
  ] });
}

// src/plans.ts
var PLAN_SPECS = Object.freeze({
  go: Object.freeze({ monthlyUsd: 10, monthlyCapUsd: 220 }),
  plus: Object.freeze({ monthlyUsd: 20, monthlyCapUsd: 290 }),
  pro: Object.freeze({ monthlyUsd: 100, monthlyCapUsd: 360 }),
  max: Object.freeze({ monthlyUsd: 200, monthlyCapUsd: 600 })
});
var TIER_NAMES = ["go", "plus", "pro", "max"];
var CAP_PATTERN = /^(?:\d+(?:\.\d+)?|\.\d+)$/;
function isPlanTier(value) {
  return TIER_NAMES.includes(value);
}
function parsePlanOverrides(raw) {
  const overrides = {};
  if (raw === void 0) return overrides;
  for (const part of raw.split(",")) {
    const entry = part.trim();
    if (entry === "") continue;
    const separator = entry.indexOf(":");
    if (separator <= 0 || separator === entry.length - 1) continue;
    if (entry.indexOf(":", separator + 1) !== -1) continue;
    const tier = entry.slice(0, separator).trim();
    const capText = entry.slice(separator + 1).trim();
    if (!isPlanTier(tier)) continue;
    if (!CAP_PATTERN.test(capText)) continue;
    const cap = Number(capText);
    if (!Number.isFinite(cap) || cap <= 0) continue;
    overrides[tier] = cap;
  }
  return overrides;
}
function planOf(tier, overrides) {
  if (!isPlanTier(tier)) return void 0;
  const base = PLAN_SPECS[tier];
  const override = overrides[tier];
  if (override === void 0 || !Number.isFinite(override) || override <= 0) return base;
  return { monthlyUsd: base.monthlyUsd, monthlyCapUsd: override };
}
function parseBaseline(raw) {
  if (raw === void 0 || raw.length === 0) return void 0;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return void 0;
  }
  if (parsed === null || typeof parsed !== "object") return void 0;
  const row = parsed;
  const at = row.at;
  const credits = row.credits;
  const measuredUsd = row.measuredUsd;
  if (typeof at !== "number" || !Number.isFinite(at) || at <= 0) return void 0;
  if (typeof credits !== "number" || !Number.isFinite(credits) || credits < 0) return void 0;
  const measured = typeof measuredUsd === "number" && Number.isFinite(measuredUsd) && measuredUsd >= 0 ? measuredUsd : 0;
  return { at, credits, measuredUsd: measured };
}

// src/client/route-explanation.ts
function explainRouteProblem(diagnostics) {
  if (diagnostics === void 0) return void 0;
  if (diagnostics.registered) return void 0;
  const causes = [];
  if (!diagnostics.enabled) {
    causes.push({ text: t("\u300C\u542F\u7528 OpenDesign Go\u300D\u5F00\u5173\u662F\u5173\u7684\uFF0C\u6253\u5F00\u5B83\u5373\u53EF") });
  }
  if (!diagnostics.credentialResolved) {
    causes.push({
      text: t("\u51ED\u636E {ref} \u6CA1\u6709\u89E3\u6790\u5230\uFF0C\u68C0\u67E5 API Key \u662F\u5426\u5DF2\u4FDD\u5B58", {
        ref: diagnostics.triedRef || t("\uFF08\u672A\u914D\u7F6E\uFF09")
      })
    });
  }
  if (diagnostics.enabled && diagnostics.credentialResolved) {
    causes.push({
      text: t("\u63D2\u4EF6\u6761\u76EE\u53EF\u80FD\u6CA1\u6709\u5B8C\u6574\u6CE8\u518C\uFF1Aprofile \u7684 dsh.profile.bundles \u7F3A\u5C11 dsh-opendesign-multi-language\uFF0C\u5378\u8F7D\u540E\u91CD\u88C5\u4E00\u6B21")
    });
    if (diagnostics.lastError !== void 0) {
      causes.push({ text: t("\u5BBF\u4E3B\u62A5\u544A\uFF1A{error}", { error: diagnostics.lastError }) });
    }
  }
  return {
    title: t("\u6A21\u578B\u6CA1\u6709\u6CE8\u518C\uFF0C\u4F1A\u8BDD\u7684\u6A21\u578B\u9009\u62E9\u5668\u91CC\u770B\u4E0D\u5230\u5B83\u4EEC"),
    causes
  };
}
function modelCountOf(diagnostics, advertised) {
  if (diagnostics === void 0) return { count: advertised, stale: false };
  return { count: advertised, stale: diagnostics.modelCount !== advertised };
}

// css-module:src/client/UsageCard.module.css
var UsageCard_default = { "cell": "ePowkW_cell", "foot": "ePowkW_foot", "headCell": "ePowkW_headCell", "model": "ePowkW_model", "num": "ePowkW_num", "recovered": "ePowkW_recovered", "summary": "ePowkW_summary", "table": "ePowkW_table", "usageRow": "ePowkW_usageRow" };

// src/client/UsageCard.tsx
var import_jsx_runtime5 = require("react/jsx-runtime");
function tokens(tokens3) {
  if (tokens3 >= 1e6) return `${(tokens3 / 1e6).toFixed(1)}M`;
  if (tokens3 >= 1e3) return `${(tokens3 / 1e3).toFixed(1)}k`;
  return String(tokens3);
}
function money(usd2) {
  return usd2 >= 0.01 ? `$${usd2.toFixed(2)}` : `$${usd2.toFixed(4)}`;
}
function UsageCard({ report }) {
  useUiLocale();
  if (report === void 0 || report.calls === 0 && report.recovered === void 0) {
    return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
      Card,
      {
        title: t("\u672C\u5730\u7528\u91CF"),
        description: t("\u8FD8\u6CA1\u6709\u901A\u8FC7\u672C\u63D2\u4EF6\u53D1\u51FA\u7684\u8BF7\u6C42\u3002\u8FD9\u91CC\u53EA\u7EDF\u8BA1\u7ECF\u672C\u63D2\u4EF6\u8DEF\u7531\u7684\u8C03\u7528\uFF0C\u5176\u4ED6 provider \u4E0E OpenDesign \u5B98\u65B9\u5BA2\u6237\u7AEF\u7684\u7528\u91CF\u4E0D\u8BA1\u5165\u3002")
      }
    );
  }
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
    Card,
    {
      title: t("\u672C\u5730\u7528\u91CF \xB7 \u8FD1 30 \u5929"),
      description: report.unpricedCalls === 1 ? t("\u672C\u6B21\u6709 1 \u6B21\u8BF7\u6C42\u672A\u8BA1\u5165\u91D1\u989D\u3002") : report.unpricedCalls > 0 ? t("\u672C\u6B21\u6709 {count} \u6B21\u8BF7\u6C42\u672A\u8BA1\u5165\u91D1\u989D\u3002", { count: report.unpricedCalls }) : void 0,
      actions: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: UsageCard_default.summary, children: report.calls === 1 ? t("1 \u6B21\u8BF7\u6C42 \xB7 \u4F30\u7B97 {cost}", { cost: money(report.costUsd) }) : t("{count} \u6B21\u8BF7\u6C42 \xB7 \u4F30\u7B97 {cost}", { count: report.calls, cost: money(report.costUsd) }) }),
      children: [
        report.recovered !== void 0 && report.recovered.calls > 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: UsageCard_default.recovered, children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: t("\u53E6\u6709 {count} \u6B21\u5386\u53F2\u8C03\u7528\uFF08{cost}\uFF09\u672A\u7ECF\u8FC7\u672C\u63D2\u4EF6\uFF0C\u4ECE\u4F1A\u8BDD\u65E5\u5FD7\u8865\u7B97\u3002", { count: report.recovered.calls, cost: money(report.recovered.costUsd) }) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: t("\u8FD9\u4E9B\u662F\u63D2\u4EF6\u505A\u51FA\u6765\u4E4B\u524D\uFF0C\u7528 DSH \u81EA\u5B9A\u4E49\u6A21\u578B\u76F4\u8FDE OpenDesign \u7684\u6D88\u8017\uFF1B\u7F13\u5B58\u8BFB {k}k token \u5DF2\u8BA1\u5165\u3002", { k: Math.round(report.recovered.cacheReadTokens / 1e3) }) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: UsageCard_default.table, children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: UsageCard_default.headCell, children: t("\u6A21\u578B") }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: cx(UsageCard_default.headCell, UsageCard_default.num), children: t("\u8F93\u5165 / \u8F93\u51FA") }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: cx(UsageCard_default.headCell, UsageCard_default.num), children: t("\u8BF7\u6C42") }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: cx(UsageCard_default.headCell, UsageCard_default.num), children: t("\u4F30\u7B97") }),
          report.models.map((row) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: UsageCard_default.usageRow, children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: cx(UsageCard_default.cell, UsageCard_default.model), title: row.model, children: row.model }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { "data-label": t("\u8F93\u5165 / \u8F93\u51FA"), className: cx(UsageCard_default.num, UsageCard_default.cell), children: [
              tokens(row.inputTokens),
              " / ",
              tokens(row.outputTokens)
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { "data-label": t("\u8BF7\u6C42"), className: cx(UsageCard_default.num, UsageCard_default.cell), children: row.calls }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { "data-label": t("\u4F30\u7B97"), className: cx(UsageCard_default.num, UsageCard_default.cell), children: row.unpricedCalls === row.calls ? t("\u672A\u5B9A\u4EF7") : money(row.costUsd) })
          ] }, row.model))
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { className: UsageCard_default.foot, children: [
          t("\u91D1\u989D\u6309\u5B98\u65B9\u516C\u5F00\u4EF7\u76EE\u8868\u7684"),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("b", { children: t("\u57FA\u7840\u6863") }),
          t("\u4F30\u7B97\uFF1A\u8D85\u51FA\u9636\u68AF\u9608\u503C\u7684\u8BF7\u6C42\u4F1A\u88AB\u4F4E\u4F30\uFF1B\u6807\u300C\u672A\u5B9A\u4EF7\u300D\u7684\u6A21\u578B\u53EA\u8BA1 token\uFF0C\u4E0D\u8BA1\u91D1\u989D\u3002\u8FD9\u4E0D\u662F\u8D26\u5355\uFF0C\u5B9E\u9645\u6263\u8D39\u4EE5 OpenDesign \u63A7\u5236\u53F0\u4E3A\u51C6\u3002")
        ] })
      ]
    }
  );
}

// src/client/AccountsCard.tsx
var import_react3 = require("react");

// src/accounts.ts
var MAX_ACCOUNTS = 20;
function accountRefOf(config) {
  const ref = config.apiKeyEnv.trim();
  return ref.length === 0 ? DEFAULT_API_KEY_ENV : ref;
}
function moveAccountFirst(accounts, ref) {
  const index = accounts.findIndex((account) => account.apiKeyEnv === ref);
  if (index <= 0) return accounts;
  const head = accounts[index];
  if (head === void 0) return accounts;
  return [head, ...accounts.slice(0, index), ...accounts.slice(index + 1)];
}
function accountsOf(config) {
  const ref = accountRefOf(config);
  const accounts = config.accounts ?? [];
  if (accounts.some((account) => account.apiKeyEnv === ref)) return moveAccountFirst(accounts, ref);
  return [{ id: `legacy:${ref}`, name: "", apiKeyEnv: ref }, ...accounts];
}

// css-module:src/client/AccountsCard.module.css
var AccountsCard_default = { "account": "K5tfKW_account", "accountActions": "K5tfKW_accountActions", "accountActive": "K5tfKW_accountActive", "accountEnv": "K5tfKW_accountEnv", "accountMain": "K5tfKW_accountMain", "accountName": "K5tfKW_accountName", "accountText": "K5tfKW_accountText", "accountTop": "K5tfKW_accountTop", "accountUsage": "K5tfKW_accountUsage", "accounts": "K5tfKW_accounts", "cap": "K5tfKW_cap", "error": "K5tfKW_error", "footerActions": "K5tfKW_footerActions", "form": "K5tfKW_form", "formActions": "K5tfKW_formActions", "notice": "K5tfKW_notice", "quotaBars": "K5tfKW_quotaBars", "quotaError": "K5tfKW_quotaError", "quotaFill": "K5tfKW_quotaFill", "quotaLabel": "K5tfKW_quotaLabel", "quotaPct": "K5tfKW_quotaPct", "quotaReset": "K5tfKW_quotaReset", "quotaRow": "K5tfKW_quotaRow", "quotaTrack": "K5tfKW_quotaTrack", "usageSep": "K5tfKW_usageSep" };

// src/client/AccountsCard.tsx
var import_jsx_runtime6 = require("react/jsx-runtime");
function formatTokens(count) {
  if (count >= 1e6) return `${(count / 1e6).toFixed(1)}M`;
  if (count >= 1e3) return `${(count / 1e3).toFixed(1)}k`;
  return String(count);
}
function formatMoney(usd2) {
  return usd2 >= 0.01 ? `$${usd2.toFixed(2)}` : `$${usd2.toFixed(4)}`;
}
function outcomeMessage(result) {
  if (result === "applied") return void 0;
  if (result === "rejected") return t("\u5BBF\u4E3B\u62D2\u7EDD\u4E86\u8FD9\u6B21\u4FEE\u6539\uFF0C\u8BF7\u68C0\u67E5\u586B\u5199\u5185\u5BB9");
  return t("\u672A\u80FD\u786E\u8BA4\u5199\u5165\u7ED3\u679C\uFF1A\u901A\u9053\u53EF\u80FD\u672A\u5C31\u7EEA\uFF0C\u8BF7\u5237\u65B0\u540E\u6838\u5BF9\u8D26\u53F7\u5217\u8868");
}
function AccountsCard({ form, config, editable, execute, channelState, report, activeQuota, accountQuotas, onRefreshQuota, refreshingQuota }) {
  useUiLocale();
  const [adding, setAdding] = (0, import_react3.useState)(false);
  const [replacing, setReplacing] = (0, import_react3.useState)(void 0);
  const [renaming, setRenaming] = (0, import_react3.useState)(void 0);
  const [configuringQuota, setConfiguringQuota] = (0, import_react3.useState)(void 0);
  const [draftName, setDraftName] = (0, import_react3.useState)("");
  const [draftRename, setDraftRename] = (0, import_react3.useState)("");
  const [draftKey, setDraftKey] = (0, import_react3.useState)("");
  const [draftWorkspace, setDraftWorkspace] = (0, import_react3.useState)("");
  const [draftQuotaWorkspace, setDraftQuotaWorkspace] = (0, import_react3.useState)("");
  const [draftQuotaSession, setDraftQuotaSession] = (0, import_react3.useState)("");
  const [busy, setBusy] = (0, import_react3.useState)(false);
  const [error, setError] = (0, import_react3.useState)(void 0);
  const [notice, setNotice] = (0, import_react3.useState)(void 0);
  const accounts = accountsOf({
    apiKeyEnv: config?.apiKeyEnv ?? "",
    accounts: config?.accounts ?? null
  });
  const atCap = accounts.length >= MAX_ACCOUNTS;
  const usageByRef = new Map(
    (report?.accounts ?? []).map((row) => [row.accountRef, row])
  );
  const run = (command, onApplied) => {
    setError(void 0);
    setNotice(void 0);
    setBusy(true);
    void execute(command).then((result) => {
      const message = outcomeMessage(result);
      if (message === void 0) {
        onApplied?.();
        return;
      }
      setError(result === "unknown" ? t("{message}\uFF08\u901A\u9053\u72B6\u6001\uFF1A{state}\uFF09", { message, state: channelLabel(channelState()) }) : message);
    }).catch((reason) => {
      setError(reason instanceof Error ? reason.message : String(reason));
    }).finally(() => {
      setBusy(false);
    });
  };
  const add = () => {
    const name = draftName.trim();
    const key = draftKey.trim();
    if (name.length === 0) {
      setError(t("\u8BF7\u8F93\u5165\u8D26\u53F7\u540D\u79F0"));
      return;
    }
    if (key.length === 0) {
      setError(t("\u8BF7\u8F93\u5165 API Key"));
      return;
    }
    const workspace = draftWorkspace.trim();
    run({
      kind: "add",
      // A stable id makes a retried submission idempotent on the host.
      id: crypto.randomUUID(),
      name,
      key,
      ...workspace.length === 0 ? {} : { workspaceId: workspace }
    }, () => {
      setDraftName("");
      setDraftKey("");
      setDraftWorkspace("");
      setAdding(false);
      setNotice(t("\u5DF2\u6DFB\u52A0\u8D26\u53F7\uFF0C\u8BF7\u786E\u8BA4\u5DF2\u4FDD\u5B58"));
    });
  };
  const rename = (ref) => {
    const name = draftRename.trim();
    if (name.length === 0) {
      setError(t("\u8BF7\u8F93\u5165\u8D26\u53F7\u540D\u79F0"));
      return;
    }
    run({ kind: "rename", ref, name }, () => {
      setDraftRename("");
      setRenaming(void 0);
      setNotice(t("\u5DF2\u66F4\u65B0\u540D\u79F0"));
    });
  };
  const replaceKey = (ref) => {
    const key = draftKey.trim();
    if (key.length === 0) {
      setError(t("\u8BF7\u8F93\u5165\u65B0\u7684 API Key"));
      return;
    }
    run({ kind: "replace-key", ref, key }, () => {
      setDraftKey("");
      setReplacing(void 0);
      setNotice(t("\u5DF2\u66F4\u65B0 Key"));
    });
  };
  const saveQuota = (ref) => {
    const workspaceId = draftQuotaWorkspace.trim();
    const session = draftQuotaSession.trim();
    run({
      kind: "set-quota",
      ref,
      workspaceId,
      ...session.length === 0 ? {} : { session }
    }, () => {
      setDraftQuotaSession("");
      setConfiguringQuota(void 0);
      setNotice(t("\u5DF2\u4FDD\u5B58\u989D\u5EA6\u914D\u7F6E"));
    });
  };
  const checkQuota = () => {
    setError(void 0);
    setNotice(void 0);
    if (onRefreshQuota === void 0) return;
    const hasGlobal = config?.useVelaCredential === true || (config?.sessionRef?.length ?? 0) > 0 && (config?.workspaceId?.length ?? 0) > 0;
    const hasPerAccount = accounts.some(
      (account) => (account.workspaceId?.length ?? 0) > 0 && ((account.sessionRef?.length ?? 0) > 0 || (config?.sessionRef?.length ?? 0) > 0)
    );
    if (!hasGlobal && !hasPerAccount) {
      setNotice(t("\u5148\u70B9\u8D26\u53F7\u4E0A\u7684\u300C\u989D\u5EA6\u914D\u7F6E\u300D\u586B\u5199 workspaceId \u548C\u4F1A\u8BDD Token\uFF0C\u6216\u5F00\u542F\u672C\u673A OpenDesign \u767B\u5F55\u51ED\u8BC1\u3002"));
      return;
    }
    onRefreshQuota();
    setNotice(t("\u6B63\u5728\u67E5\u8BE2\u5404\u8D26\u53F7\u7684 5h/7d \u989D\u5EA6\u2026"));
  };
  const remove = (ref) => {
    run({ kind: "remove", ref });
  };
  const select = (ref) => {
    run({ kind: "select", ref });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
    Card,
    {
      title: t("\u8D26\u53F7"),
      description: t("\u6BCF\u4E2A\u8D26\u53F7\u662F\u4E00\u4EFD\u72EC\u7ACB\u7684 OpenDesign \u8BA2\u9605\u3002\u540C\u4E00\u5DE5\u4F5C\u7A7A\u95F4\u5185\u7684\u591A\u4E2A Key \u5171\u4EAB\u540C\u4E00\u4EFD\u989D\u5EA6\uFF0C\u56E0\u6B64\u591A\u8D26\u53F7\u7684\u610F\u4E49\u662F\u300C\u591A\u4E70\u51E0\u4EFD Go\u300D\uFF0C\u800C\u4E0D\u662F\u300C\u4E00\u4E2A\u8BA2\u9605\u62C6\u6210\u51E0\u628A\u94A5\u5319\u300D\u3002"),
      actions: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: AccountsCard_default.accountEnv, children: t("{count} \u4E2A \xB7 \u5F53\u524D {name}", { count: accounts.length, name: accounts[0]?.name || accounts[0]?.apiKeyEnv || t("\u672A\u914D\u7F6E") }) }),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: AccountsCard_default.accounts, children: accounts.map((account, index) => {
          const accountUsage = usageByRef.get(account.apiKeyEnv);
          const quota = accountQuotas?.[account.apiKeyEnv] ?? (index === 0 ? activeQuota : void 0);
          const isRenaming = renaming === account.apiKeyEnv;
          const isReplacing = replacing === account.apiKeyEnv;
          const isConfiguringQuota = configuringQuota === account.apiKeyEnv;
          return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: cx(AccountsCard_default.account, index === 0 && AccountsCard_default.accountActive), children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: AccountsCard_default.accountTop, children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: AccountsCard_default.accountMain, children: [
                /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: AccountsCard_default.accountText, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: AccountsCard_default.accountName, children: account.name || account.apiKeyEnv }),
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: AccountsCard_default.accountEnv, children: account.apiKeyEnv })
                ] }),
                index === 0 && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Badge, { tone: "ok", children: t("\u5F53\u524D") })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: AccountsCard_default.accountActions, children: [
                index !== 0 && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Button2, { disabled: !editable || busy, onClick: () => {
                  select(account.apiKeyEnv);
                }, children: t("\u8BBE\u4E3A\u5F53\u524D") }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                  Button2,
                  {
                    disabled: !editable || busy,
                    onClick: () => {
                      if (isRenaming) {
                        setRenaming(void 0);
                        setDraftRename("");
                      } else {
                        setRenaming(account.apiKeyEnv);
                        setDraftRename(account.name || account.apiKeyEnv);
                        setReplacing(void 0);
                        setConfiguringQuota(void 0);
                        setDraftKey("");
                        setDraftQuotaSession("");
                      }
                      setError(void 0);
                    },
                    children: isRenaming ? t("\u53D6\u6D88") : t("\u91CD\u547D\u540D")
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                  Button2,
                  {
                    disabled: !editable || busy,
                    onClick: () => {
                      if (isReplacing) {
                        setReplacing(void 0);
                      } else {
                        setReplacing(account.apiKeyEnv);
                        setRenaming(void 0);
                        setConfiguringQuota(void 0);
                        setDraftRename("");
                        setDraftQuotaSession("");
                      }
                      setDraftKey("");
                      setError(void 0);
                    },
                    children: isReplacing ? t("\u53D6\u6D88") : t("\u66F4\u6362 Key")
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                  Button2,
                  {
                    disabled: !editable || busy,
                    onClick: () => {
                      if (isConfiguringQuota) {
                        setConfiguringQuota(void 0);
                      } else {
                        setConfiguringQuota(account.apiKeyEnv);
                        setDraftQuotaWorkspace(account.workspaceId ?? "");
                        setRenaming(void 0);
                        setReplacing(void 0);
                        setDraftRename("");
                        setDraftKey("");
                      }
                      setDraftQuotaSession("");
                      setError(void 0);
                    },
                    children: isConfiguringQuota ? t("\u53D6\u6D88") : t("\u989D\u5EA6\u914D\u7F6E")
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Button2, { variant: "danger", disabled: !editable || busy, onClick: () => {
                  remove(account.apiKeyEnv);
                }, children: t("\u79FB\u9664") })
              ] })
            ] }),
            quota !== void 0 && quota.windows.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: AccountsCard_default.quotaBars, children: quota.windows.map((window2) => {
              if (window2.percentUsed === null) return null;
              const remaining = Math.max(0, Math.min(100, Math.round(100 - window2.percentUsed)));
              return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: AccountsCard_default.quotaRow, children: [
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: AccountsCard_default.quotaLabel, children: compactWindowLabel(window2.durationSeconds) }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: AccountsCard_default.quotaTrack, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                  "div",
                  {
                    className: AccountsCard_default.quotaFill,
                    style: { width: `${remaining}%`, background: barColor(remaining) }
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: AccountsCard_default.quotaPct, children: [
                  remaining,
                  "%"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: AccountsCard_default.quotaReset, children: resetCountdown(window2.resetsAt) })
              ] }, window2.durationSeconds);
            }) }),
            quota !== void 0 && quota.windows.length === 0 && quota.error !== void 0 && (account.sessionRef !== void 0 || account.workspaceId !== void 0) && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: AccountsCard_default.quotaError, children: quota.error }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: AccountsCard_default.accountUsage, children: accountUsage !== void 0 && accountUsage.calls > 0 ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: accountUsage.calls === 1 ? t("1 \u6B21\u8BF7\u6C42 \xB7 \u4F30\u7B97 {cost}", { cost: formatMoney(accountUsage.costUsd) }) : t("{count} \u6B21\u8BF7\u6C42 \xB7 \u4F30\u7B97 {cost}", { count: accountUsage.calls, cost: formatMoney(accountUsage.costUsd) }) }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: AccountsCard_default.usageSep, children: "\xB7" }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { children: [
                formatTokens(accountUsage.inputTokens),
                " / ",
                formatTokens(accountUsage.outputTokens)
              ] }),
              accountUsage.unpricedCalls === accountUsage.calls && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: AccountsCard_default.usageSep, children: "\xB7" }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: t("\u672A\u5B9A\u4EF7") })
              ] })
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: t("\u6682\u65E0\u7528\u91CF\u8BB0\u5F55\uFF08\u8FD1 30 \u5929\uFF09") }) }),
            isRenaming && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: AccountsCard_default.form, children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Field, { label: t("\u65B0\u540D\u79F0"), children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Input, { value: draftRename, onChange: setDraftRename, placeholder: t("\u4F8B\u5982\uFF1A\u4E3B\u8D26\u53F7") }) }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: AccountsCard_default.formActions, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Button2, { variant: "primary", disabled: busy, onClick: () => {
                rename(account.apiKeyEnv);
              }, children: t("\u4FDD\u5B58\u540D\u79F0") }) })
            ] }),
            isReplacing && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: AccountsCard_default.form, children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Field, { label: t("\u65B0\u7684 API Key"), children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Input, { type: "password", value: draftKey, onChange: setDraftKey, placeholder: "sk-..." }) }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: AccountsCard_default.formActions, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Button2, { variant: "primary", disabled: busy, onClick: () => {
                replaceKey(account.apiKeyEnv);
              }, children: t("\u4FDD\u5B58 Key") }) })
            ] }),
            isConfiguringQuota && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: AccountsCard_default.form, children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Field, { label: t("\u5DE5\u4F5C\u7A7A\u95F4 ID\uFF08\u7528\u4E8E\u8BFB\u53D6\u8BE5\u8D26\u53F7 5h/7d \u989D\u5EA6\uFF09"), children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Input, { value: draftQuotaWorkspace, onChange: setDraftQuotaWorkspace, placeholder: "workspaceId" }) }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Field, { label: t("\u63A7\u5236\u53F0\u4F1A\u8BDD Token\uFF08\u7559\u7A7A\u4FDD\u6301\u4E0D\u53D8\uFF09"), children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Input, { type: "password", value: draftQuotaSession, onChange: setDraftQuotaSession, placeholder: "OPENDESIGN_SESSION" }) }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: AccountsCard_default.cap, children: account.sessionRef !== void 0 && account.sessionRef.length > 0 ? t("\u5DF2\u4FDD\u5B58\u72EC\u7ACB\u4F1A\u8BDD\u51ED\u636E\uFF08\u5F15\u7528\uFF1A{ref}\uFF09\u3002Token \u4EC5\u5B58\u653E\u5728\u5BBF\u4E3B\u51ED\u636E\u670D\u52A1\u4E2D\u3002", { ref: account.sessionRef }) : t("\u672A\u914D\u7F6E\u72EC\u7ACB\u4F1A\u8BDD\u51ED\u636E\uFF1B\u586B\u5199\u540E\u4F1A\u4FDD\u5B58\u5230\u5BBF\u4E3B\u51ED\u636E\u670D\u52A1\u5E76\u81EA\u52A8\u67E5\u8BE2\u8BE5\u8D26\u53F7\u7684 5h/7d \u989D\u5EA6\u3002") }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: AccountsCard_default.formActions, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Button2, { variant: "primary", disabled: busy, onClick: () => {
                saveQuota(account.apiKeyEnv);
              }, children: t("\u4FDD\u5B58\u989D\u5EA6\u914D\u7F6E") }) })
            ] })
          ] }, account.id);
        }) }),
        adding ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: AccountsCard_default.form, children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Field, { label: t("\u8D26\u53F7\u540D\u79F0"), children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Input, { value: draftName, onChange: setDraftName, placeholder: t("\u4F8B\u5982\uFF1A\u4E3B\u8D26\u53F7") }) }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Field, { label: t("API \u5BC6\u94A5"), children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Input, { type: "password", value: draftKey, onChange: setDraftKey, placeholder: "sk-..." }) }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Field, { label: t("\u5DE5\u4F5C\u7A7A\u95F4 ID\uFF08\u53EF\u9009\uFF0C\u4EC5\u7528\u4E8E\u4EE5\u540E\u8BFB\u53D6\u989D\u5EA6\uFF09"), children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Input, { value: draftWorkspace, onChange: setDraftWorkspace, placeholder: "workspaceId" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: AccountsCard_default.cap, children: t("Key \u7531\u5BBF\u4E3B\u51ED\u636E\u670D\u52A1\u4FDD\u5B58\uFF0C\u9875\u9762\u4E0D\u4F1A\u56DE\u663E\u5DF2\u4FDD\u5B58\u7684\u5BC6\u94A5\uFF1B\u5F15\u7528\u540D\u7531\u63D2\u4EF6\u81EA\u52A8\u5206\u914D\u3002") }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: AccountsCard_default.formActions, children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Button2, { variant: "primary", disabled: busy, onClick: add, children: busy ? t("\u4FDD\u5B58\u4E2D\u2026") : t("\u786E\u8BA4") }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Button2, { onClick: () => {
              setAdding(false);
              setDraftKey("");
              setError(void 0);
            }, children: t("\u53D6\u6D88") })
          ] })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: AccountsCard_default.footerActions, children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Button2, { variant: "outline", disabled: !editable || atCap, onClick: () => {
              setAdding(true);
              setNotice(void 0);
            }, children: t("\u6DFB\u52A0\u8D26\u53F7") }),
            onRefreshQuota !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Button2, { variant: "outline", disabled: !editable || refreshingQuota === true, onClick: checkQuota, children: refreshingQuota === true ? t("\u67E5\u8BE2\u989D\u5EA6\u4E2D\u2026") : t("\u68C0\u67E5\u989D\u5EA6") })
          ] }),
          atCap && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: AccountsCard_default.cap, children: t("\u5DF2\u8FBE {max} \u4E2A\u8D26\u53F7\u4E0A\u9650", { max: MAX_ACCOUNTS }) })
        ] }),
        error !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: AccountsCard_default.error, children: error }),
        notice !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: AccountsCard_default.notice, children: notice })
      ]
    }
  );
}

// src/client/ModelsCard.tsx
var import_react4 = require("react");

// src/output-budget.ts
var OUTPUT_RESERVE_FRACTION = 0.25;
function reservedOutputTokens(contextWindow, maxOutputTokens) {
  const share = Math.floor(contextWindow * OUTPUT_RESERVE_FRACTION);
  return Math.max(0, Math.min(maxOutputTokens, share, contextWindow));
}
function usableInputTokens(contextWindow, maxOutputTokens) {
  const usable = contextWindow - reservedOutputTokens(contextWindow, maxOutputTokens);
  return usable > 0 ? usable : contextWindow;
}

// src/client/model-lookup.ts
var OPENROUTER_URL = "https://openrouter.ai/api/v1/models";
var MODELS_DEV_URL = "https://models.dev/api.json";
var LOOKUP_TIMEOUT_MS = 15e3;
var CACHE_TTL_MS = 5 * 6e4;
var catalogCache = /* @__PURE__ */ new Map();
var inFlightCache = /* @__PURE__ */ new Map();
var VARIANT_MODIFIERS_RE = /(?:^|[-_])(?:ultra[-_]?fast|fast|eco|turbo|speed|priority|flex|batch|lite)(?=$|[-_])/gi;
var TRAILING_DATE_RE = /(?:[-_](?:20\d{2}[-_]?\d{2}[-_]?\d{2}|\d{4}))+$/i;
function normalizeModelId(id) {
  return id.trim().toLowerCase().replace(/^[^/]+\//, "").replace(/:[^/]+$/, "").replace(/[^a-z0-9]/g, "");
}
function lookupCandidates(modelId) {
  const base = modelId.trim().toLowerCase().replace(/^[^/]+\//, "").replace(/:[^/]+$/, "");
  const strippedModifiers = base.replace(VARIANT_MODIFIERS_RE, "");
  const strippedDate = base.replace(TRAILING_DATE_RE, "");
  const strippedBoth = strippedModifiers.replace(TRAILING_DATE_RE, "");
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const candidate of [base, strippedModifiers, strippedDate, strippedBoth]) {
    const normalized = candidate.replace(/[^a-z0-9]/g, "");
    if (normalized.length > 0 && !seen.has(normalized)) {
      seen.add(normalized);
      out.push(normalized);
    }
  }
  return out;
}
var PREFERRED_PROVIDERS = /* @__PURE__ */ new Set([
  "anthropic",
  "openai",
  "google",
  "deepseek",
  "moonshotai",
  "moonshot",
  "zhipuai",
  "z-ai",
  "zai",
  "alibaba",
  "dashscope",
  "qwen",
  "minimax",
  "xai",
  "mistral",
  "meta"
]);
function positiveInt(value) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.round(value) : void 0;
}
function lookupModelsDev(modelId, data) {
  if (data === null || typeof data !== "object" || Array.isArray(data)) return void 0;
  const candidates = lookupCandidates(modelId);
  if (candidates.length === 0) return void 0;
  for (const target of candidates) {
    let best;
    for (const [providerId, providerValue] of Object.entries(data)) {
      if (providerValue === null || typeof providerValue !== "object") continue;
      const models = providerValue.models;
      if (models === null || typeof models !== "object" || Array.isArray(models)) continue;
      const isPreferred = PREFERRED_PROVIDERS.has(providerId.toLowerCase());
      for (const [rawId, entryValue] of Object.entries(models)) {
        if (normalizeModelId(rawId) !== target) continue;
        if (entryValue === null || typeof entryValue !== "object") continue;
        const limit = entryValue.limit;
        if (limit === null || typeof limit !== "object") continue;
        const ctx = positiveInt(limit.context);
        if (ctx === void 0) continue;
        const max = positiveInt(limit.output);
        const score = (isPreferred ? 100 : 0) + (max !== void 0 ? 20 : 0) + (max !== void 0 && max < ctx * 0.8 ? 10 : 0) + (rawId.toLowerCase() === modelId.toLowerCase() ? 5 : 0);
        if (best === void 0 || score > best.score) {
          best = {
            score,
            result: {
              source: "models.dev",
              matchedId: `${providerId}/${rawId}`,
              contextWindow: ctx,
              ...max !== void 0 ? { maxTokens: max } : {}
            }
          };
        }
      }
    }
    if (best !== void 0) return best.result;
  }
  return void 0;
}
function lookupOpenRouter(modelId, data) {
  if (data === null || typeof data !== "object") return void 0;
  const list = data.data;
  if (!Array.isArray(list)) return void 0;
  const candidates = lookupCandidates(modelId);
  if (candidates.length === 0) return void 0;
  for (const target of candidates) {
    for (const item of list) {
      if (item === null || typeof item !== "object") continue;
      const row = item;
      if (typeof row.id !== "string" || normalizeModelId(row.id) !== target) continue;
      const ctx = positiveInt(row.context_length) ?? positiveInt(row.top_provider?.context_length);
      if (ctx === void 0) continue;
      const max = positiveInt(row.top_provider?.max_completion_tokens);
      return {
        source: "openrouter",
        matchedId: row.id,
        contextWindow: ctx,
        ...max !== void 0 ? { maxTokens: max } : {}
      };
    }
  }
  return void 0;
}
async function fetchJson(url, fetchImpl) {
  const useCache = fetchImpl === fetch;
  if (useCache) {
    const cached = catalogCache.get(url);
    if (cached !== void 0 && cached.expiresAt > Date.now()) {
      return cached.data;
    }
    const existing = inFlightCache.get(url);
    if (existing !== void 0) {
      return await existing;
    }
  }
  const run = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
    }, LOOKUP_TIMEOUT_MS);
    try {
      const res = await fetchImpl(url, { signal: controller.signal });
      if (!res.ok) return void 0;
      const data = await res.json();
      if (useCache && data !== void 0) {
        catalogCache.set(url, { expiresAt: Date.now() + CACHE_TTL_MS, data });
      }
      return data;
    } catch {
      return void 0;
    } finally {
      clearTimeout(timer);
      if (useCache) inFlightCache.delete(url);
    }
  })();
  if (useCache) inFlightCache.set(url, run);
  return await run;
}
async function fetchOnlineModelSpecs(modelId, fetchImpl = fetch) {
  const [modelsDevData, openRouterData] = await Promise.all([
    fetchJson(MODELS_DEV_URL, fetchImpl),
    fetchJson(OPENROUTER_URL, fetchImpl)
  ]);
  const mdHit = lookupModelsDev(modelId, modelsDevData);
  if (mdHit !== void 0) return mdHit;
  return lookupOpenRouter(modelId, openRouterData);
}
async function fetchAllOnlineModelSpecs(modelIds, fetchImpl = fetch) {
  if (modelIds.length === 0) return {};
  const [modelsDevData, openRouterData] = await Promise.all([
    fetchJson(MODELS_DEV_URL, fetchImpl),
    fetchJson(OPENROUTER_URL, fetchImpl)
  ]);
  const results = {};
  for (const id of modelIds) {
    const hit = lookupModelsDev(id, modelsDevData) ?? lookupOpenRouter(id, openRouterData);
    if (hit !== void 0) results[id] = hit;
  }
  return results;
}

// css-module:src/client/ModelsCard.module.css
var ModelsCard_default = { "actionSlot": "Afruma_actionSlot", "cap": "Afruma_cap", "editedBadge": "Afruma_editedBadge", "editor": "Afruma_editor", "editorFoot": "Afruma_editorFoot", "editorRow": "Afruma_editorRow", "empty": "Afruma_empty", "error": "Afruma_error", "generic": "Afruma_generic", "headerActions": "Afruma_headerActions", "hint": "Afruma_hint", "list": "Afruma_list", "model": "Afruma_model", "modelId": "Afruma_modelId", "modelName": "Afruma_modelName", "modelOff": "Afruma_modelOff", "notice": "Afruma_notice", "output": "Afruma_output", "rowError": "Afruma_rowError", "rowFoot": "Afruma_rowFoot", "rowHead": "Afruma_rowHead", "rowNotice": "Afruma_rowNotice", "searchWrap": "Afruma_searchWrap", "specs": "Afruma_specs", "switchSlot": "Afruma_switchSlot", "toolbar": "Afruma_toolbar", "vendorChip": "Afruma_vendorChip", "vendorChipActive": "Afruma_vendorChipActive", "vendorChips": "Afruma_vendorChips", "vendorCount": "Afruma_vendorCount" };

// src/client/ModelsCard.tsx
var import_jsx_runtime7 = require("react/jsx-runtime");
function tokens2(value) {
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `${Math.round(value / 1e3)}k`;
  return String(value);
}
function vendorOf(modelId) {
  const id = modelId.toLowerCase();
  if (id.startsWith("claude") || id.includes("anthropic")) return "Anthropic";
  if (id.startsWith("deepseek")) return "DeepSeek";
  if (id.startsWith("glm") || id.includes("zhipu") || id.startsWith("z-ai")) return "Zhipu";
  if (id.startsWith("gpt") || id.startsWith("o1") || id.startsWith("o3") || id.startsWith("o4")) return "OpenAI";
  if (id.startsWith("kimi") || id.includes("moonshot")) return "Moonshot";
  if (id.startsWith("minimax")) return "MiniMax";
  if (id.startsWith("mimo") || id.includes("xiaomi")) return "Xiaomi";
  if (id.startsWith("qwen")) return "Alibaba";
  if (id.startsWith("gemini")) return "Google";
  if (id.startsWith("hy") || id.startsWith("hunyuan")) return "Tencent";
  if (id.startsWith("muse") || id.startsWith("llama")) return "Meta";
  if (id.startsWith("grok")) return "xAI";
  if (id.startsWith("mistral")) return "Mistral";
  return "Other";
}
var ModelRow = (0, import_react4.memo)(function ModelRow2({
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
  onSave
}) {
  useUiLocale();
  const base = MODEL_DEFAULTS[model.id];
  const undocumented = base === void 0 && override === void 0;
  const effective = base ?? GENERIC_DEFAULTS;
  const context = override?.contextWindow ?? effective.contextWindow;
  const max = override?.maxTokens ?? effective.maxTokens;
  const ctxText = context === void 0 ? t("\u672A\u77E5") : tokens2(context);
  const maxText = max === void 0 ? t("\u672A\u77E5") : tokens2(max);
  const usableText = context !== void 0 && max !== void 0 ? tokens2(usableInputTokens(context, max)) : void 0;
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: on ? ModelsCard_default.model : `${ModelsCard_default.model} ${ModelsCard_default.modelOff}`, children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: ModelsCard_default.rowHead, children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: ModelsCard_default.switchSlot, children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        Switch,
        {
          checked: on,
          disabled: !editable,
          onChange: () => {
            onToggle(model.id);
          },
          label: on ? t("\u5728\u6A21\u578B\u5217\u8868\u4E2D\u505C\u7528 {model}", { model: model.name }) : t("\u5728\u6A21\u578B\u5217\u8868\u4E2D\u542F\u7528 {model}", { model: model.name })
        }
      ) }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: ModelsCard_default.modelName, title: model.name, children: model.name }),
      override !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: ModelsCard_default.editedBadge, children: t("\uFF08\u5DF2\u6539\uFF09") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: ModelsCard_default.rowFoot, children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: ModelsCard_default.modelId, title: model.id, children: model.id }),
      model.imageGeneration !== true && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: ModelsCard_default.specs, children: [
        t("\u4E0A\u4E0B\u6587 {value}", { value: ctxText }),
        usableText !== void 0 && t("\uFF08\u53EF\u7528\u8F93\u5165 {value}\uFF09", { value: usableText }),
        " \xB7 ",
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: ModelsCard_default.output, children: t("\u8F93\u51FA {value}", { value: maxText }) })
      ] }),
      undocumented && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: ModelsCard_default.generic, children: t("\u53C2\u6570\u672A\u6536\u5F55") })
    ] }),
    model.imageGeneration !== true && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: ModelsCard_default.actionSlot, children: [
      undocumented && editable && !isEditing && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        Button2,
        {
          size: "sm",
          disabled: lookingUp,
          onClick: () => {
            onLookup(model.id);
          },
          children: lookingUp ? t("\u67E5\u8BE2\u4E2D\u2026") : t("\u5728\u7EBF\u83B7\u53D6")
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        Button2,
        {
          size: "sm",
          variant: "outline",
          disabled: !editable,
          onClick: () => {
            if (isEditing) {
              onCancelEdit();
              return;
            }
            onEditStart(model.id);
          },
          children: isEditing ? t("\u53D6\u6D88") : t("\u6539\u53C2\u6570")
        }
      )
    ] }),
    model.imageGeneration !== true && undocumented && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: ModelsCard_default.hint, children: t("\u63D2\u4EF6\u672A\u6536\u5F55\u8BE5\u6A21\u578B\u7684\u5B98\u65B9\u89C4\u683C\uFF0C\u4E0A\u9762\u662F\u901A\u7528\u9ED8\u8BA4\u503C\uFF08\u4E0A\u4E0B\u6587 1M\u3001\u8F93\u51FA 128K\u3001\u5168\u90E8\u601D\u8003\u6863\u4F4D\uFF09\u3002\u8BF7\u6309\u5382\u5546\u6587\u6863\u6838\u5BF9\u540E\u70B9\u300C\u6539\u53C2\u6570\u300D\u4FEE\u6539\uFF1B\u6539\u8FC7\u7684\u503C\u4E0D\u518D\u663E\u793A\u6B64\u63D0\u793A\u3002") }),
    rowFeedback !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: rowFeedback.tone === "error" ? ModelsCard_default.rowError : ModelsCard_default.rowNotice, role: rowFeedback.tone === "error" ? "alert" : "status", children: rowFeedback.text }),
    model.imageGeneration !== true && isEditing && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: ModelsCard_default.editor, children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: ModelsCard_default.editorRow, children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Field, { label: t("\u4E0A\u4E0B\u6587\u7A97\u53E3"), children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          Input,
          {
            type: "number",
            value: draftContext,
            placeholder: String(effective.contextWindow),
            onChange: onDraftContext
          }
        ) }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Field, { label: t("\u8F93\u51FA\u4E0A\u9650 max_tokens"), children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          Input,
          {
            type: "number",
            value: draftMax,
            placeholder: String(effective.maxTokens),
            onChange: onDraftMax
          }
        ) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: ModelsCard_default.editorFoot, children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Button2, { variant: "primary", size: "sm", onClick: () => {
          onSave(model.id);
        }, children: t("\u4FDD\u5B58") }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Button2, { size: "sm", disabled: lookingUp, onClick: () => {
          onLookup(model.id);
        }, children: lookingUp ? t("\u67E5\u8BE2\u4E2D\u2026") : t("\u5728\u7EBF\u83B7\u53D6") }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: ModelsCard_default.cap, children: t("\u4E24\u9879\u90FD\u7559\u7A7A = \u6062\u590D\u5B98\u65B9\u503C") })
      ] })
    ] })
  ] });
});
function ModelsCard({ form, config, editable }) {
  useUiLocale();
  const overrides = (0, import_react4.useMemo)(() => parseModelParams(config?.modelParamsJson), [config?.modelParamsJson]);
  const latestOverridesRef = (0, import_react4.useRef)(overrides);
  (0, import_react4.useEffect)(() => {
    latestOverridesRef.current = { ...overrides };
  }, [overrides]);
  const [rowFeedback, setRowFeedback] = (0, import_react4.useState)({});
  const setModelFeedback = (model, feedback) => {
    setRowFeedback((prev) => {
      if (feedback === void 0) {
        if (!(model in prev)) return prev;
        const { [model]: _drop, ...rest } = prev;
        return rest;
      }
      return { ...prev, [model]: feedback };
    });
  };
  const catalog = (0, import_react4.useMemo)(() => parseCatalog(config?.catalogJson), [config?.catalogJson]);
  const rows = (0, import_react4.useMemo)(() => catalogRowsOf(catalog), [catalog]);
  const stored = (0, import_react4.useMemo)(() => parseEnabledModels(config?.enabledModelsJson), [config?.enabledModelsJson]);
  const [pending, setPending] = (0, import_react4.useState)(void 0);
  const enabled = pending ?? stored;
  const [editing, setEditing] = (0, import_react4.useState)(void 0);
  const [draftContext, setDraftContext] = (0, import_react4.useState)("");
  const [draftMax, setDraftMax] = (0, import_react4.useState)("");
  const [lookingUp, setLookingUp] = (0, import_react4.useState)(false);
  const [lookingUpId, setLookingUpId] = (0, import_react4.useState)(void 0);
  const [search, setSearch] = (0, import_react4.useState)("");
  const [vendor, setVendor] = (0, import_react4.useState)("__all__");
  const [error, setError] = (0, import_react4.useState)(void 0);
  const [notice, setNotice] = (0, import_react4.useState)(void 0);
  const autoTriedRef = (0, import_react4.useRef)(/* @__PURE__ */ new Set());
  const vendorCounts = (0, import_react4.useMemo)(() => {
    const counts = /* @__PURE__ */ new Map();
    for (const row of rows) {
      const name = vendorOf(row.id);
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => {
      if (a[0] === "Other") return 1;
      if (b[0] === "Other") return -1;
      return a[0].localeCompare(b[0]);
    });
  }, [rows]);
  const filteredRows = (0, import_react4.useMemo)(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (vendor !== "__all__" && vendorOf(row.id) !== vendor) return false;
      if (q.length === 0) return true;
      return row.id.toLowerCase().includes(q) || row.name.toLowerCase().includes(q) || vendorOf(row.id).toLowerCase().includes(q);
    });
  }, [rows, search, vendor]);
  const undocumentedIds = (0, import_react4.useMemo)(
    () => rows.filter((row) => row.imageGeneration !== true && MODEL_DEFAULTS[row.id] === void 0 && overrides[row.id] === void 0).map((row) => row.id),
    [rows, overrides]
  );
  (0, import_react4.useEffect)(() => {
    if (!editable || undocumentedIds.length === 0) return;
    const pendingIds = undocumentedIds.filter((id) => !autoTriedRef.current.has(id));
    if (pendingIds.length === 0) return;
    for (const id of pendingIds) autoTriedRef.current.add(id);
    let cancelled = false;
    setLookingUp(true);
    setLookingUpId("__all__");
    void fetchAllOnlineModelSpecs(pendingIds).then((found) => {
      if (cancelled) return;
      const entries = Object.entries(found);
      if (entries.length === 0) return;
      const next = { ...latestOverridesRef.current };
      for (const [id, spec] of entries) {
        if (next[id] !== void 0) continue;
        next[id] = {
          contextWindow: spec.contextWindow,
          ...spec.maxTokens !== void 0 ? { maxTokens: spec.maxTokens } : {}
        };
      }
      latestOverridesRef.current = next;
      return form.mutate([{ op: "set", path: ["modelParamsJson"], value: JSON.stringify(next) }]).then((accepted) => {
        if (cancelled || accepted === false) return;
        setNotice(t("\u5DF2\u5728\u7EBF\u66F4\u65B0 {updated} / {total} \u4E2A\u672A\u6536\u5F55\u6A21\u578B", {
          updated: entries.length,
          total: pendingIds.length
        }));
      });
    }).catch(() => {
    }).finally(() => {
      if (!cancelled) {
        setLookingUp(false);
        setLookingUpId(void 0);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [editable, undocumentedIds, form]);
  const toggle = (model) => {
    setError(void 0);
    setNotice(void 0);
    const current = enabled.length === 0 ? rows.map((row) => row.id) : [...enabled];
    const next = current.includes(model) ? current.filter((id) => id !== model) : [...current, model];
    const allOn = next.length === rows.length;
    setPending(next);
    void form.mutate([{ op: "set", path: ["enabledModelsJson"], value: allOn ? "" : JSON.stringify(next) }]).then((accepted) => {
      setPending(void 0);
      if (accepted === false) {
        setError(t("\u5BBF\u4E3B\u62D2\u7EDD\u4E86\u8FD9\u6B21\u4FEE\u6539"));
        return;
      }
      setNotice(next.includes(model) ? t("\u5DF2\u542F\u7528 {model}", { model }) : t("\u5DF2\u505C\u7528 {model}", { model }));
    }).catch((reason) => {
      setPending(void 0);
      setError(String(reason));
    });
  };
  const startEdit = (model) => {
    const base = MODEL_DEFAULTS[model] ?? GENERIC_DEFAULTS;
    const override = overrides[model];
    setDraftContext(String(override?.contextWindow ?? base.contextWindow));
    setDraftMax(String(override?.maxTokens ?? base.maxTokens));
    setError(void 0);
    setNotice(void 0);
    setEditing(model);
  };
  const cancelEdit = () => {
    setEditing(void 0);
  };
  const lookup = (model) => {
    setError(void 0);
    setNotice(void 0);
    setModelFeedback(model, void 0);
    setLookingUp(true);
    setLookingUpId(model);
    void fetchOnlineModelSpecs(model).then((result) => {
      if (result === void 0) {
        const message = t("\u672A\u5728 models.dev \u6216 OpenRouter \u627E\u5230 {model} \u7684\u89C4\u683C", { model });
        setError(message);
        setModelFeedback(model, { tone: "error", text: message });
        return;
      }
      if (editing === model) {
        setDraftContext(String(result.contextWindow));
        if (result.maxTokens !== void 0) setDraftMax(String(result.maxTokens));
        const message = t("\u5DF2\u4ECE {source}\uFF08{matched}\uFF09\u83B7\u53D6\u89C4\u683C\uFF0C\u6838\u5BF9\u540E\u70B9\u300C\u4FDD\u5B58\u300D", {
          source: result.source,
          matched: result.matchedId
        });
        setNotice(message);
        setModelFeedback(model, { tone: "ok", text: message });
        return;
      }
      const entry = {
        contextWindow: result.contextWindow,
        ...result.maxTokens !== void 0 ? { maxTokens: result.maxTokens } : {}
      };
      const next = { ...latestOverridesRef.current, [model]: entry };
      latestOverridesRef.current = next;
      return form.mutate([{ op: "set", path: ["modelParamsJson"], value: JSON.stringify(next) }]).then((accepted) => {
        if (accepted === false) {
          const message2 = t("\u5BBF\u4E3B\u62D2\u7EDD\u4E86\u8FD9\u6B21\u4FEE\u6539");
          setError(message2);
          setModelFeedback(model, { tone: "error", text: message2 });
          return;
        }
        const message = t("\u5DF2\u4ECE {source}\uFF08{matched}\uFF09\u66F4\u65B0 {model}", {
          source: result.source,
          matched: result.matchedId,
          model
        });
        setNotice(message);
        setModelFeedback(model, { tone: "ok", text: message });
      });
    }).catch((reason) => {
      const message = String(reason);
      setError(message);
      setModelFeedback(model, { tone: "error", text: message });
    }).finally(() => {
      setLookingUp(false);
      setLookingUpId(void 0);
    });
  };
  const lookupAllUndocumented = () => {
    if (undocumentedIds.length === 0) return;
    setError(void 0);
    setNotice(void 0);
    setLookingUp(true);
    setLookingUpId("__all__");
    void fetchAllOnlineModelSpecs(undocumentedIds).then((found) => {
      const entries = Object.entries(found);
      if (entries.length === 0) {
        setError(t("\u672A\u5728 models.dev \u6216 OpenRouter \u627E\u5230\u672A\u6536\u5F55\u6A21\u578B\u7684\u89C4\u683C"));
        return;
      }
      const next = { ...latestOverridesRef.current };
      for (const [id, spec] of entries) {
        next[id] = {
          contextWindow: spec.contextWindow,
          ...spec.maxTokens !== void 0 ? { maxTokens: spec.maxTokens } : {}
        };
      }
      latestOverridesRef.current = next;
      return form.mutate([{ op: "set", path: ["modelParamsJson"], value: JSON.stringify(next) }]).then((accepted) => {
        if (accepted === false) {
          setError(t("\u5BBF\u4E3B\u62D2\u7EDD\u4E86\u8FD9\u6B21\u4FEE\u6539"));
          return;
        }
        setNotice(t("\u5DF2\u5728\u7EBF\u66F4\u65B0 {updated} / {total} \u4E2A\u672A\u6536\u5F55\u6A21\u578B", {
          updated: entries.length,
          total: undocumentedIds.length
        }));
      });
    }).catch((reason) => {
      setError(String(reason));
    }).finally(() => {
      setLookingUp(false);
      setLookingUpId(void 0);
    });
  };
  const save = (model) => {
    setError(void 0);
    setNotice(void 0);
    const context = draftContext.trim();
    const max = draftMax.trim();
    const entry = {};
    if (context.length > 0) {
      const parsed = Number(context);
      if (!Number.isInteger(parsed) || parsed < MIN_CONTEXT_WINDOW || parsed > MAX_CONTEXT_WINDOW) {
        setError(t("\u4E0A\u4E0B\u6587\u7A97\u53E3\u9700\u4E3A {min}\u2013{max} \u4E4B\u95F4\u7684\u6574\u6570", { min: MIN_CONTEXT_WINDOW, max: MAX_CONTEXT_WINDOW }));
        return;
      }
      entry.contextWindow = parsed;
    }
    if (max.length > 0) {
      const parsed = Number(max);
      if (!Number.isInteger(parsed) || parsed < MIN_MAX_TOKENS || parsed > MAX_MAX_TOKENS) {
        setError(t("\u8F93\u51FA\u4E0A\u9650\u9700\u4E3A {min}\u2013{max} \u4E4B\u95F4\u7684\u6574\u6570", { min: MIN_MAX_TOKENS, max: MAX_MAX_TOKENS }));
        return;
      }
      entry.maxTokens = parsed;
    }
    const next = { ...latestOverridesRef.current };
    if (entry.contextWindow === void 0 && entry.maxTokens === void 0) delete next[model];
    else next[model] = entry;
    latestOverridesRef.current = next;
    void form.mutate([{ op: "set", path: ["modelParamsJson"], value: JSON.stringify(next) }]).then((accepted) => {
      if (accepted === false) {
        setError(t("\u5BBF\u4E3B\u62D2\u7EDD\u4E86\u8FD9\u6B21\u4FEE\u6539"));
        return;
      }
      setEditing(void 0);
      setNotice(entry.contextWindow === void 0 && entry.maxTokens === void 0 ? t("\u5DF2\u6062\u590D {model} \u7684\u5B98\u65B9\u53C2\u6570", { model }) : t("\u5DF2\u4FDD\u5B58 {model} \u7684\u53C2\u6570", { model }));
    }).catch((reason) => {
      setError(String(reason));
    });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
    Card,
    {
      title: t("\u53EF\u7528\u6A21\u578B"),
      actions: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: ModelsCard_default.headerActions, children: [
        undocumentedIds.length > 0 && editable && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Button2, { size: "sm", disabled: lookingUp, onClick: lookupAllUndocumented, children: lookingUpId === "__all__" ? t("\u67E5\u8BE2\u4E2D\u2026") : t("\u81EA\u52A8\u8865\u5168 ({count})", { count: undocumentedIds.length }) }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: ModelsCard_default.cap, children: rows.length === 1 ? t("1 \u4E2A") : t("{count} \u4E2A", { count: rows.length }) })
      ] }),
      description: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: t("\u5173\u95ED\u540E\u8BE5\u6A21\u578B\u4E0D\u518D\u51FA\u73B0\u5728\u4F1A\u8BDD\u7684\u6A21\u578B\u9009\u62E9\u5668\u91CC\uFF0C\u4F46\u4ECD\u53EF\u7528 API \u76F4\u63A5\u8C03\u7528\u3002\u53C2\u6570\u9ED8\u8BA4\u503C\u53D6\u81EA\u5404\u5382\u5546\u516C\u5E03\u7684\u6A21\u578B\u89C4\u683C\uFF0C\u7559\u7A7A\u5373\u6CBF\u7528\u3002") }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: t("\u53EF\u7528\u8F93\u5165 = \u4E0A\u4E0B\u6587 \u2212 min(\u8F93\u51FA\u4E0A\u9650, \u4E0A\u4E0B\u6587/4)\u3002\u7F51\u5173\u6309\u300C\u8F93\u5165 + max_tokens \u2264 \u4E0A\u4E0B\u6587\u300D\u5224\u8D85\u9650\uFF0C\u800C\u4F1A\u8BDD\u754C\u9762\u53EA\u91CF\u8F93\u5165\uFF0C\u628A\u8FD9\u4E2A\u5DEE\u989D\u7B97\u8FDB\u53BB\u624D\u4E0D\u4F1A\u5728\u957F\u5BF9\u8BDD\u91CC\u7A81\u7136\u88AB\u62D2\u3002") })
      ] }),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: ModelsCard_default.toolbar, children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: ModelsCard_default.searchWrap, children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            Input,
            {
              type: "search",
              value: search,
              onChange: setSearch,
              placeholder: t("\u641C\u7D22\u6A21\u578B\u540D\u79F0\u6216 ID\u2026")
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: ModelsCard_default.vendorChips, role: "tablist", "aria-label": t("\u6309\u5382\u5546\u7B5B\u9009"), children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
              "button",
              {
                type: "button",
                role: "tab",
                "aria-selected": vendor === "__all__",
                className: vendor === "__all__" ? ModelsCard_default.vendorChipActive : ModelsCard_default.vendorChip,
                onClick: () => {
                  setVendor("__all__");
                },
                children: [
                  t("\u5168\u90E8"),
                  " ",
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: ModelsCard_default.vendorCount, children: rows.length })
                ]
              }
            ),
            vendorCounts.map(([name, count]) => {
              const label = name === "Other" ? t("\u5176\u4ED6") : name;
              const active2 = vendor === name;
              return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
                "button",
                {
                  type: "button",
                  role: "tab",
                  "aria-selected": active2,
                  className: active2 ? ModelsCard_default.vendorChipActive : ModelsCard_default.vendorChip,
                  onClick: () => {
                    setVendor(active2 ? "__all__" : name);
                  },
                  children: [
                    label,
                    " ",
                    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: ModelsCard_default.vendorCount, children: count })
                  ]
                },
                name
              );
            })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: ModelsCard_default.list, children: filteredRows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: ModelsCard_default.empty, children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: t("\u6CA1\u6709\u5339\u914D\u7684\u6A21\u578B") }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Button2, { size: "sm", variant: "outline", onClick: () => {
            setSearch("");
            setVendor("__all__");
          }, children: t("\u6E05\u9664\u7B5B\u9009") })
        ] }) : filteredRows.map((model) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          ModelRow,
          {
            model,
            on: isModelEnabled(model.id, enabled),
            override: overrides[model.id],
            isEditing: editing === model.id,
            editable,
            draftContext: editing === model.id ? draftContext : "",
            draftMax: editing === model.id ? draftMax : "",
            lookingUp: lookingUp && (lookingUpId === model.id || lookingUpId === "__all__"),
            rowFeedback: rowFeedback[model.id],
            onToggle: toggle,
            onEditStart: startEdit,
            onCancelEdit: cancelEdit,
            onDraftContext: setDraftContext,
            onDraftMax: setDraftMax,
            onLookup: lookup,
            onSave: save
          },
          model.id
        )) }),
        error !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: ModelsCard_default.error, role: "alert", children: error }),
        notice !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: ModelsCard_default.notice, role: "status", children: notice })
      ]
    }
  );
}

// css-module:src/client/ui/tokens.module.css
var tokens_default = { "scope": "V9CqZW_scope" };

// css-module:src/client/Section.module.css
var Section_default = { "footer": "wbkA9q_footer", "footerSep": "wbkA9q_footerSep", "grid": "wbkA9q_grid", "group": "wbkA9q_group", "groupTitle": "wbkA9q_groupTitle", "header": "wbkA9q_header", "heroChips": "wbkA9q_heroChips", "heroText": "wbkA9q_heroText", "inlineActions": "wbkA9q_inlineActions", "link": "wbkA9q_link", "notice": "wbkA9q_notice", "noticeFoot": "wbkA9q_noticeFoot", "noticeInfo": "wbkA9q_noticeInfo", "noticeList": "wbkA9q_noticeList", "noticeTitle": "wbkA9q_noticeTitle", "noticeWarn": "wbkA9q_noticeWarn", "page": "wbkA9q_page", "protocolPicker": "wbkA9q_protocolPicker", "routeLine": "wbkA9q_routeLine", "stack": "wbkA9q_stack", "subtitle": "wbkA9q_subtitle", "title": "wbkA9q_title", "versionActions": "wbkA9q_versionActions", "versionBar": "wbkA9q_versionBar", "versionBarAlert": "wbkA9q_versionBarAlert", "versionBarQuiet": "wbkA9q_versionBarQuiet", "versionFoot": "wbkA9q_versionFoot", "versionFootWarn": "wbkA9q_versionFootWarn", "versionMeta": "wbkA9q_versionMeta", "versionNumber": "wbkA9q_versionNumber", "versionState": "wbkA9q_versionState" };

// src/client/Section.tsx
var import_jsx_runtime8 = require("react/jsx-runtime");
function OpenDesignSection({
  form,
  execute,
  channelState,
  updateFromNpm,
  installFromGithub,
  updateState
}) {
  useUiLocale();
  const snapshot = (0, import_react5.useSyncExternalStore)(
    (listener) => form.subscribe(listener),
    () => form.getSnapshot(),
    // The same reading for a render that has no client store, so the page can
    // still be rendered to markup outside the app (tests, snapshots).
    () => form.getSnapshot()
  );
  const value = snapshot.value;
  const enabled = value?.enabled ?? true;
  const editable = snapshot.status === "ready" && snapshot.writable;
  const useVela = value?.useVelaCredential ?? false;
  const usage = (0, import_react5.useMemo)(() => parseUsage(value?.usageJson), [value?.usageJson]);
  const accountQuotas = (0, import_react5.useMemo)(() => {
    const raw = value?.accountUsageJson;
    if (raw === void 0 || raw.length === 0) return void 0;
    try {
      const parsed = JSON.parse(raw);
      if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return void 0;
      const out = {};
      for (const [ref, entry] of Object.entries(parsed)) {
        const snapshot2 = parseUsage(JSON.stringify(entry));
        if (snapshot2 !== void 0) out[ref] = snapshot2;
      }
      return out;
    } catch {
      return void 0;
    }
  }, [value?.accountUsageJson]);
  const report = (0, import_react5.useMemo)(() => parseReport(value?.reportJson), [value?.reportJson]);
  const routeState = (0, import_react5.useMemo)(() => parseRouteDiagnostics(value?.diagnosticsJson), [value?.diagnosticsJson]);
  const plan = (0, import_react5.useMemo)(
    () => usage === void 0 ? void 0 : planOf(usage.tier, parsePlanOverrides(value?.planOverrides)),
    [usage?.tier, value?.planOverrides]
  );
  const baseline = (0, import_react5.useMemo)(() => parseBaseline(value?.alignBaselineJson), [value?.alignBaselineJson]);
  const versionLine = (0, import_react5.useMemo)(() => parseVersionLine(value?.updateJson), [value?.updateJson]);
  const versionState = versionStateOf(versionLine);
  const checkedAt = versionLine.checkedAt === void 0 ? void 0 : Date.parse(versionLine.checkedAt);
  const checkedAgo = relativeTime(versionLine.checkedAt);
  const checkedStale = checkedAt !== void 0 && Number.isFinite(checkedAt) && Date.now() - checkedAt > 864e5;
  const routeProblem = explainRouteProblem(routeState);
  const modelCount = (0, import_react5.useMemo)(
    () => modelCountOf(routeState, GO_DESIGN_PLAN_MODELS.length),
    [routeState]
  );
  const [refreshingSince, setRefreshingSince] = (0, import_react5.useState)(void 0);
  const refreshQuota = () => {
    const at = Date.now();
    setRefreshingSince(at);
    void form.mutate([{ op: "set", path: ["refreshNonce"], value: String(at) }]).catch((error) => {
      setRefreshingSince(void 0);
      console.error("llm-opendesign-go: could not request a quota refresh", error);
    });
  };
  const usageAt = usage === void 0 ? void 0 : Date.parse(usage.attemptedAt ?? usage.asOf);
  const refreshing = refreshingSince !== void 0 && (usageAt === void 0 || usageAt < refreshingSince);
  (0, import_react5.useEffect)(() => {
    if (!refreshing) return void 0;
    const timer = setTimeout(() => {
      setRefreshingSince(void 0);
    }, 15e3);
    return () => {
      clearTimeout(timer);
    };
  }, [refreshing]);
  const align = () => {
    if (usage === void 0) return;
    const widest = usage.windows.reduce(
      (best, window2) => best === void 0 || window2.durationSeconds > best.durationSeconds ? window2 : best,
      void 0
    );
    if (widest === void 0) return;
    const credits = Number(widest.usedCredits);
    if (!Number.isFinite(credits)) return;
    const payload = {
      at: Date.now(),
      credits,
      measuredUsd: report?.costUsd ?? 0
    };
    void form.mutate([{ op: "set", path: ["alignBaselineJson"], value: JSON.stringify(payload) }]).catch((error) => {
      console.error("llm-opendesign-go: could not save the baseline", error);
    });
  };
  const [busyField, setBusyField] = (0, import_react5.useState)(void 0);
  const [writeError, setWriteError] = (0, import_react5.useState)(void 0);
  const writeField = (field, next) => {
    if (busyField !== void 0) return;
    setWriteError(void 0);
    setBusyField(field);
    void form.set(field, next).then((accepted) => {
      if (accepted === false) setWriteError(t("\u5BBF\u4E3B\u62D2\u7EDD\u4E86\u8FD9\u6B21\u4FEE\u6539"));
    }).catch((error) => {
      setWriteError(error instanceof Error ? error.message : String(error));
    }).finally(() => {
      setBusyField(void 0);
    });
  };
  const toggle = (next) => {
    writeField("enabled", next);
  };
  const pickProtocol = (next) => {
    writeField("protocol", next);
  };
  const retry = () => {
    form.getSnapshot();
    window.location.reload();
  };
  const [updating, setUpdating] = (0, import_react5.useState)(void 0);
  const [outcome, setOutcome] = (0, import_react5.useState)(void 0);
  const runUpdate = (kind, run, version) => {
    setUpdating(kind);
    setOutcome(void 0);
    void run(version).then((answer) => {
      setUpdating(void 0);
      setOutcome(answer);
    }).catch((error) => {
      setUpdating(void 0);
      setOutcome({ ok: false, message: String(error) });
    });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: cx(tokens_default.scope, Section_default.page), children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("header", { className: Section_default.header, children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: Section_default.heroText, children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("h1", { className: Section_default.title, children: "OpenDesign Go" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: Section_default.subtitle, children: t("\u9009\u62E9\u4F1A\u8BDD\u4E2D\u663E\u793A\u7684 OpenDesign Go \u6A21\u578B\uFF0C\u5E76\u8C03\u6574\u5176\u8BBE\u7F6E\u3002") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: Section_default.heroChips, children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Badge, { tone: routeState === void 0 ? "neutral" : routeState.registered ? "ok" : "warn", children: routeState === void 0 ? t("\u672A\u77E5") : routeState.registered ? t("\u5DF2\u6CE8\u518C") : t("\u672A\u6CE8\u518C") }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Badge, { tone: "neutral", children: modelCount.count === 1 ? t("1 \u4E2A") : t("{count} \u4E2A", { count: modelCount.count }) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: cx(
      Section_default.versionBar,
      versionState === "outdated" && Section_default.versionBarAlert,
      versionState === "unknown" && Section_default.versionBarQuiet
    ), children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: Section_default.versionNumber, children: t("\u672C\u673A {version}", { version: versionLine.current }) }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: Section_default.footerSep, children: "\xB7" }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { children: [
        "GitHub ",
        versionLine.github === void 0 ? t("\u672A\u77E5") : `v${versionLine.github}`
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: Section_default.footerSep, children: "\xB7" }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { children: [
        "npm ",
        versionLine.npm ?? t("\u672A\u77E5")
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: Section_default.footerSep, children: "\xB7" }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: Section_default.versionState, children: versionState === "outdated" ? t("\u6709\u65B0\u7248\u672C") : versionState === "current" ? t("\u5DF2\u662F\u6700\u65B0") : t("\u65E0\u6CD5\u68C0\u67E5\u66F4\u65B0") }),
      versionState === "outdated" && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { className: Section_default.versionActions, children: [
        versionLine.aheadOf.includes("npm") && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
          Button2,
          {
            variant: "primary",
            disabled: updating !== void 0,
            onClick: () => {
              runUpdate("npm", updateFromNpm, versionLine.npm ?? versionLine.current);
            },
            children: updating === "npm" ? t("\u66F4\u65B0\u4E2D\u2026") : t("\u4E00\u952E\u66F4\u65B0")
          }
        ),
        versionLine.aheadOf.includes("github") && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
          Button2,
          {
            variant: versionLine.aheadOf.includes("npm") ? "ghost" : "primary",
            disabled: updating !== void 0,
            onClick: () => {
              runUpdate("github", installFromGithub, versionLine.github ?? versionLine.current);
            },
            children: updating === "github" ? t("\u5B89\u88C5\u4E2D\u2026") : t("\u4ECE GitHub \u88C5")
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: Section_default.versionMeta, children: [
        outcome !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: Section_default.versionFoot, children: outcome.message }),
        versionLine.stale && versionLine.writtenBy !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: Section_default.versionFoot, children: t("\u5FEB\u7167\u7531 {by} \u5199\u5165\uFF0C\u8FDC\u7AEF\u6570\u5B57\u6682\u4E0D\u53EF\u7528", { by: versionLine.writtenBy }) }),
        checkedAgo !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: checkedStale ? Section_default.versionFootWarn : Section_default.versionFoot, children: t("\u4E0A\u6B21\u68C0\u67E5\uFF1A{ago}", { ago: checkedAgo }) }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: Section_default.versionFoot, children: t("\u66F4\u65B0\u901A\u9053\uFF1A{state}", { state: channelLabel(updateState()) }) })
      ] })
    ] }),
    snapshot.status === "loading" && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: Section_default.inlineActions, children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: Section_default.subtitle, children: t("\u6B63\u5728\u8BFB\u53D6\u914D\u7F6E\u2026") }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Button2, { onClick: retry, children: t("\u91CD\u65B0\u52A0\u8F7D") })
    ] }),
    snapshot.status === "unavailable" && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: cx(Section_default.notice, Section_default.noticeWarn), children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: Section_default.noticeTitle, children: t("\u26A0 \u5BBF\u4E3B\u6CA1\u6709\u6CE8\u518C\u672C\u63D2\u4EF6\u7684\u914D\u7F6E\u9879") }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("ul", { className: Section_default.noticeList, children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("li", { children: [
          t("\u6700\u53EF\u80FD\u662F"),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("b", { children: t("\u63D2\u4EF6\u6CA1\u6709\u6FC0\u6D3B") }),
          t("\uFF1A\u914D\u7F6E\u503C\u4E0E\u5DF2\u88C5\u7248\u672C\u4E0D\u5339\u914D\u65F6\uFF0C\u5BBF\u4E3B\u4F1A\u62D2\u7EDD\u52A0\u8F7D\u6574\u6761\u914D\u7F6E\uFF0C\u5E76\u5728\u65E5\u5FD7\u7559\u4E0B "),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("code", { children: "ValidationError: invalid config" }),
          t("\u3002"),
          t("\u672C\u7248\u672C\u652F\u6301\u7684\u534F\u8BAE\u503C\u662F "),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("code", { children: PROTOCOL_IDS.join(" / ") }),
          t("\uFF0C\u53EF\u4E0E profile \u91CC\u7684 "),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("code", { children: "protocol" }),
          t(" \u6BD4\u5BF9\u3002")
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("li", { children: t("\u63D2\u4EF6\u521A\u88C5\u5B8C\u8FD8\u6CA1\u91CD\u542F\u684C\u9762\u7AEF\u2014\u2014\u5237\u65B0\u754C\u9762\u4E0D\u751F\u6548\u3002") }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("li", { children: [
          t("profile \u7684"),
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("code", { children: "dsh.profile.bundles" }),
          " ",
          t("\u7F3A\u5C11"),
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("code", { children: PACKAGE_NAME }),
          t("\uFF0C\u6216\u8BE5\u6761\u76EE\u88AB\u7981\u7528\u3002")
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { className: Section_default.noticeFoot, children: [
        t("\u786E\u8BA4\u65B9\u6CD5\uFF1A\u5728\u5BBF\u4E3B\u65E5\u5FD7\uFF08"),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("code", { children: "~/.dsh/logs/desktop-next.log" }),
        t("\uFF09\u91CC\u641C"),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("code", { children: "opendesign-go" }),
        " ",
        t("\u4E0E"),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("code", { children: "invalid config" }),
        t("\u3002\u8BCA\u65AD\uFF1A"),
        snapshot.status,
        " / namespace=",
        PROFILE_ENTRY_ID,
        " / revision=",
        String(snapshot.revision),
        " / writable=",
        String(snapshot.writable)
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: Section_default.inlineActions, children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Button2, { onClick: retry, children: t("\u91CD\u65B0\u52A0\u8F7D") }) })
    ] }),
    writeError !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: cx(Section_default.notice, Section_default.noticeWarn), role: "alert", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: Section_default.noticeTitle, children: writeError }) }),
    routeProblem !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: cx(Section_default.notice, Section_default.noticeWarn), children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: Section_default.noticeTitle, children: [
        "\u26A0 ",
        routeProblem.title
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("ul", { className: Section_default.noticeList, children: routeProblem.causes.map((cause) => /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("li", { children: cause.text }, cause.text)) }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: Section_default.noticeFoot, children: t("\u6700\u65B0\u72B6\u6001\u89C1\u9875\u9762\u4E0B\u65B9\u7684\u300C\u8DEF\u7531\u72B6\u6001\u300D\u3002") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("section", { className: Section_default.group, "aria-labelledby": "odg-group-general", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("h2", { className: Section_default.groupTitle, id: "odg-group-general", children: t("\u5E38\u89C4") }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
        Card,
        {
          title: t("\u542F\u7528 OpenDesign Go"),
          description: t("\u5173\u95ED\u540E\uFF0C\u672C\u63D2\u4EF6\u63D0\u4F9B\u7684\u6A21\u578B\u4F1A\u4ECE\u4F1A\u8BDD\u9009\u62E9\u5668\u4E2D\u79FB\u9664\u3002"),
          actions: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
            Switch2,
            {
              checked: enabled,
              disabled: !editable,
              label: t("\u542F\u7528 OpenDesign Go"),
              onChange: toggle
            }
          ),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
              Row,
              {
                label: t("\u5728\u8F93\u5165\u6846\u65C1\u663E\u793A\u989D\u5EA6"),
                hint: t("\u59CB\u7EC8\u663E\u793A 5 \u5C0F\u65F6\u4E0E 7 \u5929\u7684\u5269\u4F59\u989D\u5EA6\uFF0C\u70B9\u5F00\u53EF\u770B\u6BCF\u6761\u7A97\u53E3\u7684\u660E\u7EC6\u4E0E\u94B1\u5305\u4F59\u989D\u3002"),
                children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
                  Switch2,
                  {
                    checked: value?.composerUsage ?? true,
                    disabled: !editable,
                    label: t("\u5728\u8F93\u5165\u6846\u65C1\u663E\u793A\u989D\u5EA6"),
                    onChange: (next) => {
                      void form.set("composerUsage", next);
                    }
                  }
                )
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
              Row,
              {
                label: t("\u63A5\u53E3\u534F\u8BAE"),
                hint: t("\u4E09\u6761\u534F\u8BAE\u7531\u540C\u4E00\u7F51\u5173\u63D0\u4F9B\u3001\u8BA1\u8D39\u76F8\u540C\u3002Chat Completions \u4E0E Anthropic \u90FD\u8FD4\u56DE\u6A21\u578B\u81EA\u5DF1\u7684\u5B8C\u6574\u601D\u7EF4\u94FE\uFF1BResponses \u53EA\u8FD4\u56DE\u88AB\u6539\u5199\u7684\u6458\u8981\uFF0C\u4E14\u9884\u7B97\u7D27\u5F20\u65F6\u7A7A\u56DE\u7B54\u7565\u591A\u3002"),
                children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: Section_default.protocolPicker, children: PROTOCOL_IDS.map((id) => /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
                  Button2,
                  {
                    variant: (value?.protocol ?? "chat") === id ? "primary" : "outline",
                    disabled: !editable,
                    onClick: () => {
                      pickProtocol(id);
                    },
                    children: PROTOCOL_LABELS[id]
                  },
                  id
                )) })
              }
            )
          ]
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("section", { className: Section_default.group, "aria-labelledby": "odg-group-accounts", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("h2", { className: Section_default.groupTitle, id: "odg-group-accounts", children: t("\u8D26\u53F7\u4E0E\u6A21\u578B") }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: Section_default.stack, children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
          AccountsCard,
          {
            form,
            config: value,
            editable,
            execute,
            channelState,
            report,
            activeQuota: usage,
            accountQuotas,
            onRefreshQuota: editable ? refreshQuota : void 0,
            refreshingQuota: refreshing
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(ModelsCard, { form, config: value, editable })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("section", { className: Section_default.group, "aria-labelledby": "odg-group-usage", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("h2", { className: Section_default.groupTitle, id: "odg-group-usage", children: t("\u7528\u91CF\u4E0E\u989D\u5EA6") }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: Section_default.grid, children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
          QuotaCard,
          {
            snapshot: usage,
            loading: false,
            ledgerCostUsd: report?.costUsd,
            onRefresh: editable ? refreshQuota : void 0,
            refreshing
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
          BillingCard,
          {
            snapshot: usage,
            plan,
            measuredUsd: report?.costUsd,
            baseline,
            onAlign: usage === void 0 ? void 0 : align,
            editable
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(UsageCard, { report })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("section", { className: Section_default.group, "aria-labelledby": "odg-group-diagnostics", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("h2", { className: Section_default.groupTitle, id: "odg-group-diagnostics", children: t("\u8BCA\u65AD") }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: Section_default.grid, children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
          Card,
          {
            title: t("\u989D\u5EA6\u6765\u6E90"),
            description: t("\u51B3\u5B9A 5 \u5C0F\u65F6 / 7 \u5929\u989D\u5EA6\u4ECE\u54EA\u91CC\u8BFB\u53D6\u3002"),
            badge: useVela ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Badge, { tone: "ok", children: t("\u672C\u673A\u767B\u5F55") }) : /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Badge, { children: t("\u4F1A\u8BDD\u51ED\u636E") }),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
                Row,
                {
                  label: t("\u4F7F\u7528\u672C\u673A OpenDesign \u7684\u767B\u5F55\u51ED\u8BC1"),
                  hint: t("\u88C5\u8FC7\u5E76\u767B\u5F55\u8FC7 OpenDesign \u684C\u9762\u7AEF\u65F6\uFF0C\u52FE\u9009\u5373\u53EF\u8BFB\u5230\u771F\u5B9E\u989D\u5EA6\uFF0C\u65E0\u9700\u518D\u586B\u51ED\u636E\u3002\u53EA\u7528 API Key \u5C31\u4FDD\u6301\u5173\u95ED\u3002"),
                  children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
                    Switch2,
                    {
                      checked: useVela,
                      disabled: !editable,
                      label: t("\u4F7F\u7528\u672C\u673A OpenDesign \u7684\u767B\u5F55\u51ED\u8BC1"),
                      onChange: (next) => {
                        void form.set("useVelaCredential", next);
                      }
                    }
                  )
                }
              ),
              useVela && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: Section_default.routeLine, children: t("\u8BFB\u53D6\u65B9\u5F0F\uFF1A\u8C03\u7528 OpenDesign \u684C\u9762\u7AEF\u81EA\u5E26\u7684 vela \u547D\u4EE4\u884C\u3002\u8BE5\u547D\u4EE4\u662F\u5B98\u65B9\u79C1\u6709\u63A5\u53E3\uFF0C\u82E5 OpenDesign \u5347\u7EA7\u540E\u683C\u5F0F\u53D8\u5316\uFF0C\u8FD9\u91CC\u4F1A\u663E\u793A\u5931\u8D25\u539F\u56E0\u800C\u4E0D\u662F\u7ED9\u51FA\u9519\u8BEF\u6570\u5B57\u3002") })
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
          Card,
          {
            title: t("\u8DEF\u7531\u72B6\u6001"),
            description: t("\u672C\u63D2\u4EF6\u5728\u5BBF\u4E3B\u91CC\u7684\u6CE8\u518C\u7ED3\u679C\uFF0C\u4E0E\u989D\u5EA6\u65E0\u5173\u3002"),
            badge: routeState === void 0 ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Badge, { children: t("\u672A\u77E5") }) : routeState.registered ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Badge, { tone: "ok", children: t("\u5DF2\u6CE8\u518C") }) : /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Badge, { tone: "warn", children: t("\u672A\u6CE8\u518C") }),
            children: routeState === void 0 ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: Section_default.routeLine, children: t("\u5BBF\u4E3B\u5C1A\u672A\u4E0A\u62A5\u8DEF\u7531\u72B6\u6001\u3002\u91CD\u542F\u540E\u82E5\u4ECD\u4E3A\u7A7A\uFF0C\u8BF4\u660E\u63D2\u4EF6\u672A\u5B8C\u6210\u6FC0\u6D3B\u3002") }) : /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("p", { className: Section_default.routeLine, children: [
                /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { children: routeState.enabled ? t("\u5DF2\u542F\u7528") : t("\u5DF2\u505C\u7528") }),
                /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: Section_default.footerSep, children: "\xB7" }),
                /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { children: t("\u51ED\u636E={state}\uFF08{ref}\uFF09", { state: routeState.credentialResolved ? t("\u5DF2\u89E3\u6790") : t("\u672A\u89E3\u6790"), ref: routeState.triedRef || t("\u65E0") }) }),
                /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: Section_default.footerSep, children: "\xB7" }),
                /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { children: modelCount.count === 1 ? t("\u58F0\u660E\u6A21\u578B 1 \u4E2A") : t("\u58F0\u660E\u6A21\u578B {count} \u4E2A", { count: modelCount.count }) }),
                routeState.lastError !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: Section_default.footerSep, children: "\xB7" }),
                  /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { children: t("\u5931\u8D25\uFF1A{error}", { error: routeState.lastError }) })
                ] })
              ] }),
              modelCount.stale && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: Section_default.routeLine, children: t("\u5BBF\u4E3B\u7F13\u5B58\u7684\u662F {cached} \u4E2A\uFF0C\u4E0E\u672C\u7248\u672C\u7684 {live} \u4E2A\u4E0D\u4E00\u81F4\u3002\u7F13\u5B58\u53EA\u5728\u5199\u56DE\u6210\u529F\u65F6\u5237\u65B0\uFF0C\u800C\u5199\u56DE\u8981\u62A2 profile \u7684\u5199\u9501\uFF1B\u4E0A\u9762\u7684\u6570\u5B57\u4EE5\u672C\u7248\u672C\u76EE\u5F55\u4E3A\u51C6\u3002", { cached: routeState.modelCount, live: modelCount.count }) })
            ] })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: Section_default.footer, children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("a", { className: Section_default.link, href: `https://github.com/${GITHUB_OWNER}/${PACKAGE_NAME}`, target: "_blank", rel: "noreferrer noopener", children: t("GitHub \u4ED3\u5E93 \xB7 \u6B22\u8FCE Star \u2605") }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: Section_default.footerSep, children: "|" }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("a", { className: Section_default.link, href: `https://github.com/${GITHUB_OWNER}/${PACKAGE_NAME}#readme`, target: "_blank", rel: "noreferrer noopener", children: t("\u6587\u6863") }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: Section_default.footerSep, children: "|" }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("a", { className: Section_default.link, href: `https://github.com/${GITHUB_OWNER}/${PACKAGE_NAME}/issues`, target: "_blank", rel: "noreferrer noopener", children: t("\u53CD\u9988\u95EE\u9898") })
    ] })
  ] });
}

// src/client/UsagePill.tsx
var import_react6 = require("react");

// css-module:src/client/UsagePill.module.css
var UsagePill_default = { "dot": "od0Lda_dot", "notice": "od0Lda_notice", "panel": "od0Lda_panel", "panelFoot": "od0Lda_panelFoot", "panelHead": "od0Lda_panelHead", "panelStamp": "od0Lda_panelStamp", "panelTitle": "od0Lda_panelTitle", "percent": "od0Lda_percent", "pill": "od0Lda_pill", "root": "od0Lda_root", "rowBar": "od0Lda_rowBar", "rowHead": "od0Lda_rowHead", "rowMeta": "od0Lda_rowMeta", "rowName": "od0Lda_rowName", "rowValue": "od0Lda_rowValue", "rows": "od0Lda_rows", "sep": "od0Lda_sep", "text": "od0Lda_text", "unit": "od0Lda_unit" };

// src/client/UsagePill.tsx
var import_jsx_runtime9 = require("react/jsx-runtime");
function ownedByThisProvider(directory) {
  return directory.current?.provider === PROVIDER_ID;
}
function pillWindows(usage) {
  if (usage === void 0) return [];
  const windows = [];
  for (const window2 of usage.windows) {
    if (window2.status !== "ok" || window2.percentUsed === null) continue;
    const remaining = Math.max(0, Math.min(100, Math.round(100 - window2.percentUsed)));
    windows.push({ durationSeconds: window2.durationSeconds, remaining, window: window2 });
  }
  return windows;
}
function pillLabel(windows) {
  return windows.map((row) => `${compactWindowLabel(row.durationSeconds)} ${row.remaining}%`).join(" \xB7 ");
}
function worstRemaining(windows) {
  if (windows.length === 0) return 100;
  return windows.reduce((worst, row) => row.remaining < worst ? row.remaining : worst, 100);
}
function money2(credits, creditsPerUsd) {
  if (creditsPerUsd === void 0 || creditsPerUsd <= 0) return void 0;
  const count = creditsToNumber(credits);
  if (count === null) return void 0;
  return `$${(count / creditsPerUsd).toFixed(2)}`;
}
function ComposerUsagePill({ form, directory }) {
  useUiLocale();
  const selection = (0, import_react6.useSyncExternalStore)(
    (listener) => directory.subscribe(listener),
    () => directory.getSnapshot(),
    () => directory.getSnapshot()
  );
  const snapshot = (0, import_react6.useSyncExternalStore)(
    (listener) => form.subscribe(listener),
    () => form.getSnapshot(),
    // Same reader for the server snapshot: the pill only needs the current
    // value, and supplying it keeps the component renderable outside a browser
    // (tests, and any future server-side shell).
    () => form.getSnapshot()
  );
  const value = snapshot.value;
  const usage = (0, import_react6.useMemo)(() => parseUsage(value?.usageJson), [value?.usageJson]);
  const windows = (0, import_react6.useMemo)(() => pillWindows(usage), [usage]);
  const visible = ownedByThisProvider(selection) && (value?.enabled ?? true) && (value?.composerUsage ?? true) && windows.length > 0;
  const [open, setOpen] = (0, import_react6.useState)(false);
  const [refreshingSince, setRefreshingSince] = (0, import_react6.useState)(void 0);
  const root = (0, import_react6.useRef)(null);
  const pill = (0, import_react6.useRef)(null);
  const refresh = () => {
    const at = Date.now();
    setRefreshingSince(at);
    void form.mutate([{ op: "set", path: ["refreshNonce"], value: String(at) }]).catch((error) => {
      setRefreshingSince(void 0);
      console.error("llm-opendesign-go: could not request a quota refresh", error);
    });
  };
  const usageAt = usage === void 0 ? void 0 : Date.parse(usage.attemptedAt ?? usage.asOf);
  const refreshing = refreshingSince !== void 0 && (usageAt === void 0 || usageAt < refreshingSince);
  (0, import_react6.useEffect)(() => {
    if (!refreshing) return void 0;
    const timer = setTimeout(() => {
      setRefreshingSince(void 0);
    }, 15e3);
    return () => {
      clearTimeout(timer);
    };
  }, [refreshing]);
  (0, import_react6.useEffect)(() => {
    if (!open) return void 0;
    const onPointerDown = (event) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (root.current?.contains(target) === true) return;
      setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      pill.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);
  if (!visible) return null;
  const worst = worstRemaining(windows);
  const stale = usage?.error !== void 0;
  const balance = usage?.wallet?.balanceUsd;
  const walletBalance = balance !== void 0 && Number.isFinite(Number(balance)) ? Number(balance).toFixed(2) : void 0;
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: cx(tokens_default.scope, UsagePill_default.root), ref: root, children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
      "button",
      {
        type: "button",
        ref: pill,
        className: UsagePill_default.pill,
        "aria-haspopup": "dialog",
        "aria-expanded": open,
        title: t("{name} \u989D\u5EA6", { name: DISPLAY_NAME }),
        onClick: () => {
          setOpen((was) => !was);
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: UsagePill_default.dot, style: { background: barColor(worst) }, "aria-hidden": "true" }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: UsagePill_default.text, children: pillLabel(windows) })
        ]
      }
    ),
    open && usage !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: UsagePill_default.panel, role: "dialog", "aria-label": t("{name} \u989D\u5EA6", { name: DISPLAY_NAME }), children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: UsagePill_default.panelHead, children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: UsagePill_default.panelTitle, children: t("{name} \u989D\u5EA6", { name: DISPLAY_NAME }) }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: UsagePill_default.panelStamp, children: t("\u66F4\u65B0\u4E8E {time}", { time: new Date(usage.asOf).toLocaleTimeString() }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: UsagePill_default.rows, children: windows.map((row) => {
        const left = money2(row.window.remainingCredits, usage.creditsPerUsd);
        const limit = money2(row.window.limitCredits, usage.creditsPerUsd);
        const name = windowLabel(row.durationSeconds);
        return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: UsagePill_default.rowHead, children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: UsagePill_default.rowName, children: name }),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: UsagePill_default.rowValue, children: t("\u5269\u4F59 {percent}%", { percent: row.remaining }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: UsagePill_default.rowBar, children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Bar, { percent: row.remaining, color: barColor(row.remaining), label: t("{label}\u989D\u5EA6\u5269\u4F59\u767E\u5206\u6BD4", { label: name }) }) }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: UsagePill_default.rowMeta, children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: left !== void 0 && limit !== void 0 ? t("\u5269\u4F59 {left} / {limit}", { left, limit }) : "" }),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: resetCountdown(row.window.resetsAt) })
          ] })
        ] }, row.durationSeconds);
      }) }),
      walletBalance !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: UsagePill_default.rowMeta, children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: t("\u94B1\u5305\u4F59\u989D") }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("span", { children: [
          "$",
          walletBalance
        ] })
      ] }),
      stale && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: UsagePill_default.notice, children: t("\u4E0A\u6B21\u8BFB\u53D6\u5931\u8D25\uFF0C\u663E\u793A\u7684\u662F\u66F4\u65E9\u7684\u8BFB\u6570") }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: UsagePill_default.panelFoot, children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: UsagePill_default.panelStamp, children: t("\u6BCF 5 \u5206\u949F\u81EA\u52A8\u8BFB\u53D6") }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Button2, { onClick: refresh, disabled: refreshing, children: refreshing ? t("\u8BFB\u53D6\u4E2D\u2026") : t("\u5237\u65B0\u989D\u5EA6") })
      ] })
    ] })
  ] });
}

// src/client/index.ts
var inject = ["slots", "remote"];
function apply(ctx) {
  bindUiLocale(ctx);
  const commands = accountCommands(ctx);
  const updates = updateCommands(ctx);
  ctx.inject(["configForms"], (ready) => {
    const form = ready.configForms.get(PROFILE_ENTRY_ID);
    const injected = () => ({
      form,
      execute: commands.execute,
      channelState: commands.state,
      updateFromNpm: updates.updateFromNpm,
      installFromGithub: updates.installFromGithub,
      updateState: updates.state
    });
    ready.effect(() => ready.slots.inject("settings.section", () => ready.slots.register({
      name: "settings.section",
      id: PROFILE_ENTRY_ID,
      order: 20,
      label: () => DISPLAY_NAME,
      inject: injected
    }, OpenDesignSection)));
    ready.inject(["modelDirectories"], (models) => {
      const pillInjected = (sessionId) => ({
        form,
        directory: models.modelDirectories.directoryFor(sessionId).store
      });
      models.effect(() => {
        try {
          return models.slots.inject("conversation.input.right", () => models.slots.register({
            name: "conversation.input.right",
            id: `${PROFILE_ENTRY_ID}-usage`,
            order: 100,
            label: () => DISPLAY_NAME,
            inject: pillInjected
          }, ComposerUsagePill));
        } catch (error) {
          console.error("llm-opendesign-go: could not register the composer usage pill", error);
          return () => {
          };
        }
      });
    });
  });
}

return module.exports; }, meta: () => ({ stylesheets: { "src/client/AccountsCard.module.css": { text: () => ".K5tfKW_accounts{flex-direction:column;gap:8px;margin-bottom:12px;display:flex}.K5tfKW_account{border:1px solid var(--ods-border);border-radius:var(--dsw-radius-lg,16px);background:var(--ods-surface-2,var(--dsw-alias-bg-layer-3));flex-direction:column;flex-shrink:0;gap:10px;padding:12px 14px;transition:border-color .14s,background .14s;display:flex}.K5tfKW_account:hover{border-color:var(--ods-border)}.K5tfKW_accountActive{border-color:color-mix(in srgb, var(--ods-accent) 46%, transparent);background:linear-gradient(180deg, color-mix(in srgb, var(--ods-accent) 10%, transparent), color-mix(in srgb, var(--ods-accent) 5%, transparent));box-shadow:inset 3px 0 0 var(--ods-accent)}.K5tfKW_accountTop{flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px 12px;display:flex}.K5tfKW_accountMain{align-items:center;gap:8px;min-width:0;max-width:100%;display:flex}.K5tfKW_accountText{flex-direction:column;gap:2px;min-width:0;display:flex}.K5tfKW_accountName{color:var(--ods-text);overflow-wrap:anywhere;font-size:14px;font-weight:600;line-height:1.35}.K5tfKW_accountEnv{font-family:var(--ods-mono);color:var(--ods-text-2);overflow-wrap:anywhere;font-size:12px;line-height:1.4}.K5tfKW_accountUsage{color:var(--ods-text-2);font-variant-numeric:tabular-nums;border-top:1px solid color-mix(in srgb, var(--ods-border) 55%, transparent);flex-wrap:wrap;align-items:center;gap:4px 6px;padding-top:2px;font-size:12px;line-height:1.4;display:flex}.K5tfKW_usageSep{opacity:.5}.K5tfKW_quotaBars{border-top:1px solid color-mix(in srgb, var(--ods-border) 55%, transparent);flex-direction:column;gap:5px;padding-top:4px;display:flex}.K5tfKW_quotaRow{font-variant-numeric:tabular-nums;flex-wrap:wrap;align-items:center;gap:6px 8px;font-size:12px;line-height:1.3;display:flex}.K5tfKW_quotaLabel{width:24px;font-family:var(--ods-mono);color:var(--ods-text-2);font-weight:600}.K5tfKW_quotaTrack{background:color-mix(in srgb, var(--ods-border) 70%, transparent);border-radius:999px;flex:80px;min-width:60px;height:6px;overflow:hidden}.K5tfKW_quotaFill{border-radius:999px;height:100%;transition:width .2s}.K5tfKW_quotaPct{text-align:right;min-width:34px;color:var(--ods-text);font-weight:600}.K5tfKW_quotaReset{color:var(--ods-text-2);font-size:11px}.K5tfKW_quotaError{color:var(--ods-warn,#e5a00d);overflow-wrap:anywhere;font-size:11.5px;line-height:1.4}.K5tfKW_accountActions{flex-wrap:wrap;justify-content:flex-end;gap:6px;max-width:100%;display:flex}.K5tfKW_form{border-radius:var(--dsw-radius-lg,16px);border:1px solid var(--ods-border);background:color-mix(in srgb, var(--ods-surface) 55%, transparent);flex-direction:column;gap:12px;padding:14px;display:flex}.K5tfKW_formActions{flex-wrap:wrap;gap:8px;display:flex}.K5tfKW_footerActions{flex-wrap:wrap;align-items:center;gap:8px;display:flex}.K5tfKW_error{color:var(--ods-stop);margin:10px 0 0;font-size:13px;line-height:1.5}.K5tfKW_notice{color:var(--ods-text-2);margin:10px 0 0;font-size:13px;line-height:1.5}.K5tfKW_cap{color:var(--ods-text-2);margin:8px 0 0;font-size:12px;line-height:1.5}@container (width<=560px){.K5tfKW_accountTop{flex-direction:column;align-items:flex-start}.K5tfKW_accountActions{justify-content:flex-start}}" }, "src/client/BillingCard.module.css": { text: () => ".l6_ZmG_block{border-radius:var(--dsw-radius-lg,16px);border:1px solid var(--ods-border);background:var(--ods-surface-2,var(--dsw-alias-bg-layer-3));flex-direction:column;gap:5px;padding:13px 15px;display:flex}.l6_ZmG_divider{border-top:1px solid var(--ods-border);margin-top:12px;padding-top:12px}.l6_ZmG_allowance{letter-spacing:-.01em;font-variant-numeric:tabular-nums;color:var(--ods-text);font-size:14px;font-weight:650;line-height:1.4}.l6_ZmG_note{color:var(--ods-text-3);font-variant-numeric:tabular-nums;font-size:12px;line-height:1.6}.l6_ZmG_aligned{font-variant-numeric:tabular-nums;color:var(--ods-text-2);flex-direction:column;gap:2px;font-size:13px;line-height:1.5;display:flex}.l6_ZmG_alignedAt{color:var(--ods-text-3);font-size:12px}.l6_ZmG_disclosure{border:1px solid var(--ods-border);border-radius:var(--dsw-radius-sm,8px);background:color-mix(in srgb, var(--ods-surface) 58%, transparent);color:var(--ods-text-2);font:inherit;text-align:left;cursor:pointer;align-items:center;gap:6px;padding:5px 11px;font-size:13px;font-weight:550;transition:background .14s,border-color .14s,color .14s;display:inline-flex}.l6_ZmG_disclosure:hover{color:var(--ods-text);background:color-mix(in srgb, var(--ods-surface-2) 70%, transparent);border-color:var(--ods-border)}.l6_ZmG_chevron{width:10px;color:var(--ods-text-3);font-size:10px}.l6_ZmG_cost{border-radius:var(--dsw-radius-sm,8px);border:1px solid var(--ods-border);background:color-mix(in srgb, var(--ods-surface) 55%, transparent);font-variant-numeric:tabular-nums;color:var(--ods-text-2);flex-direction:column;gap:4px;margin-top:8px;padding:10px 12px;font-size:13px;line-height:1.5;display:flex}" }, "src/client/controls.module.css": { text: () => ".UuWFJW_switch{box-sizing:border-box;corner-shape:round;background:var(--dsw-alias-border-l3,#4a4d52);cursor:pointer;border:0;border-radius:999px;flex:none;width:36px;height:20px;padding:2px;transition:background .12s;position:relative;box-shadow:inset 0 0 0 1px #ffffff1f}.UuWFJW_switch[aria-checked=true]{background:var(--dsw-alias-brand-primary,#0f1115)}.UuWFJW_switch[aria-checked=false]{background:var(--dsw-alias-border-l3,#4a4d52)}.UuWFJW_switch:disabled{cursor:default;opacity:.5}.UuWFJW_switch:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#4176e6));outline-offset:2px}.UuWFJW_thumb{corner-shape:round;background:var(--dsw-alias-label-primary-foreground,#fff);border-radius:50%;width:16px;height:16px;transition:transform .12s;display:block;box-shadow:0 1px 2px #0003}.UuWFJW_switch[aria-checked=false] .UuWFJW_thumb{background:#fff;transform:translate(0)}.UuWFJW_switch[aria-checked=true] .UuWFJW_thumb{background:var(--dsw-alias-label-primary-foreground,#fff);transform:translate(16px)}.UuWFJW_tag{corner-shape:round;white-space:normal;overflow-wrap:anywhere;box-sizing:border-box;border-radius:999px;align-items:center;max-width:100%;padding:1px 8px;font-size:11px;font-weight:500;line-height:17px;display:inline-flex}.UuWFJW_tag[data-tone=neutral]{background:var(--dsw-alias-bg-module-platform,#7f828724);color:var(--dsw-alias-label-secondary)}.UuWFJW_tag[data-tone=success]{background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 14%, transparent);color:color-mix(in srgb, var(--ods-ok) 55%, var(--ods-text))}.UuWFJW_tag[data-tone=warning]{background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 14%, transparent);color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}.UuWFJW_tag[data-tone=danger]{background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 14%, transparent);color:var(--dsw-alias-state-error-primary)}.UuWFJW_tag[data-tone=info]{background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent);color:var(--dsw-alias-state-business-primary)}.UuWFJW_button{box-sizing:border-box;border-radius:var(--dsw-radius-md,12px);corner-shape:round;cursor:pointer;white-space:normal;overflow-wrap:anywhere;max-width:100%;color:var(--dsw-alias-label-primary);background:0 0;border:0;justify-content:center;align-items:center;gap:4px;font-family:inherit;font-size:13px;font-weight:500;line-height:20px;transition:background .12s,color .12s,opacity .12s;display:inline-flex}.UuWFJW_sm{border-radius:var(--dsw-radius-sm,8px);height:auto;min-height:28px;padding:0 10px}.UuWFJW_md{height:auto;min-height:36px;padding:0 14px}.UuWFJW_button:disabled{cursor:not-allowed;opacity:.42}.UuWFJW_button:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}.UuWFJW_primary{background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary));color:var(--dsw-alias-label-primary-foreground,var(--dsw-alias-label-primary-inverted))}.UuWFJW_primary:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover,var(--dsw-alias-brand-primary))}.UuWFJW_primary[aria-pressed=false]{background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary))}.UuWFJW_ghost{color:var(--dsw-alias-label-primary);background:0 0}.UuWFJW_ghost:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,#7f828724)}.UuWFJW_outline{box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l3,#7f828766);color:var(--dsw-alias-label-primary);background:0 0}.UuWFJW_outline:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,#7f828724)}.UuWFJW_danger{color:var(--dsw-alias-state-error-primary);box-shadow:inset 0 0 0 .5px color-mix(in srgb, var(--dsw-alias-state-error-primary) 32%, transparent);background:0 0}.UuWFJW_danger:hover:not(:disabled){background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent)}@media (prefers-reduced-motion:reduce){.UuWFJW_switch,.UuWFJW_thumb,.UuWFJW_button{transition:none}}" }, "src/client/ModelsCard.module.css": { text: () => ".Afruma_toolbar{flex-direction:column;gap:8px;margin-bottom:10px;display:flex}.Afruma_searchWrap{width:100%;max-width:320px}.Afruma_vendorChips{flex-wrap:wrap;align-items:center;gap:6px;display:flex}.Afruma_vendorChip,.Afruma_vendorChipActive{appearance:none;border:.5px solid var(--ods-border);background:var(--ods-surface);color:var(--ods-text-2);cursor:pointer;border-radius:999px;align-items:center;gap:5px;padding:4px 10px;font-size:11.5px;font-weight:500;line-height:1.25;transition:background .14s,border-color .14s,color .14s;display:inline-flex}.Afruma_vendorChip:hover{border-color:color-mix(in srgb, var(--ods-accent) 45%, var(--ods-border));color:var(--ods-text)}.Afruma_vendorChipActive{border-color:color-mix(in srgb, var(--ods-accent) 60%, transparent);background:color-mix(in srgb, var(--ods-accent) 16%, transparent);color:var(--ods-accent);font-weight:600}.Afruma_vendorCount{opacity:.72;font-variant-numeric:tabular-nums;font-size:10.5px}.Afruma_empty{color:var(--ods-text-2);flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:16px 14px;font-size:12.5px;display:flex}.Afruma_list{box-sizing:border-box;border:.5px solid var(--ods-border);border-radius:var(--dsw-radius-md,12px);background:var(--ods-surface);width:100%;display:block}.Afruma_model{box-sizing:border-box;border-top:.5px solid var(--ods-border);background:0 0;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 12px;width:100%;min-width:0;padding:12px;display:grid}.Afruma_model:first-child{border-top:0}.Afruma_model:hover{background:color-mix(in srgb, var(--ods-accent) 4%, transparent)}.Afruma_rowHead,.Afruma_rowFoot{grid-column:1}.Afruma_hint,.Afruma_editor{grid-column:1/-1}.Afruma_rowHead{flex-wrap:wrap;align-items:center;gap:8px;width:100%;min-width:0;line-height:18px;display:flex}.Afruma_switchSlot{flex:none;align-items:center;line-height:0;display:inline-flex}.Afruma_modelName{letter-spacing:-.005em;min-width:0;color:var(--ods-text);flex:110px;margin:0;font-size:14px;font-weight:600;line-height:18px;display:block}.Afruma_modelOff .Afruma_modelName{color:var(--ods-text-2);font-weight:500}.Afruma_editedBadge{background:color-mix(in srgb, var(--ods-accent) 14%, transparent);color:var(--ods-accent);border-radius:999px;flex:none;padding:0 6px;font-size:10.5px;font-weight:500;line-height:17px;display:inline-block}.Afruma_rowFoot{box-sizing:border-box;flex-wrap:wrap;align-items:center;gap:4px 10px;width:100%;min-width:0;padding-left:44px;line-height:16px;display:flex}.Afruma_modelId{min-width:0;font-family:var(--ods-mono,ui-monospace, SFMono-Regular, Menlo, monospace);color:var(--ods-text-2);word-break:normal;flex-basis:100%;font-size:12px;line-height:16px}.Afruma_specs{min-width:0;color:var(--ods-text-2);font-variant-numeric:tabular-nums;text-wrap:pretty;flex:auto;font-size:12px;line-height:16px;display:inline-block}.Afruma_output{max-width:100%;display:inline-block}.Afruma_actionSlot{flex-wrap:wrap;grid-area:1/2/3;justify-content:flex-end;justify-self:end;align-items:center;gap:6px;display:inline-flex}.Afruma_headerActions{flex-wrap:wrap;align-items:center;gap:8px;display:inline-flex}.Afruma_editor{border-radius:var(--dsw-radius-md,12px);background:var(--ods-surface-2);border:.5px solid var(--ods-border);min-width:0;margin-top:8px;margin-left:44px;padding:10px 12px;display:block}.Afruma_editorRow{grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:10px;display:grid}.Afruma_editorFoot{flex-wrap:wrap;align-items:center;gap:10px;margin-top:10px;display:flex}.Afruma_cap{color:var(--ods-text-2);font-variant-numeric:tabular-nums;text-wrap:pretty;font-size:11.5px}.Afruma_error{color:var(--ods-stop);margin:8px 0 0;font-size:12px}.Afruma_notice{color:var(--ods-text-2);margin:8px 0 0;font-size:12px}.Afruma_generic{background:color-mix(in srgb, var(--ods-warn) 14%, transparent);color:var(--ods-warn);border-radius:4px;padding:0 6px;font-size:10.5px;line-height:16px;display:inline-block}.Afruma_hint{border-radius:var(--dsw-radius-sm,8px);border:.5px solid color-mix(in srgb, var(--ods-warn) 28%, transparent);border-left:2.5px solid var(--ods-warn);background:color-mix(in srgb, var(--ods-warn) 7%, transparent);color:var(--ods-text-2);margin:6px 0 0 44px;padding:8px 10px;font-size:11.5px;line-height:1.5}.Afruma_rowError,.Afruma_rowNotice{overflow-wrap:anywhere;grid-column:1/-1;margin:4px 0 0 44px;font-size:11.5px;line-height:1.45}.Afruma_rowError{color:var(--ods-stop)}.Afruma_rowNotice{color:var(--ods-accent)}@container (width<=460px){.Afruma_model{grid-template-columns:minmax(0,1fr);gap:8px}.Afruma_rowFoot{padding-left:0}.Afruma_hint,.Afruma_rowError,.Afruma_rowNotice,.Afruma_editor{margin-left:0}.Afruma_actionSlot{grid-area:auto/1;justify-self:start}}" }, "src/client/QuotaCard.module.css": { text: () => ".VzTc-W_body{flex-direction:column;gap:10px;display:flex}.VzTc-W_window{border-radius:var(--dsw-radius-lg,16px);border:1px solid var(--ods-border);background:var(--ods-surface-2,var(--dsw-alias-bg-layer-3));flex-direction:column;flex-shrink:0;gap:8px;padding:13px 15px;display:flex}.VzTc-W_windowHead{flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 12px;display:flex}.VzTc-W_windowName{color:var(--ods-text);font-size:14px;font-weight:600;line-height:1.35}.VzTc-W_windowMeta{color:var(--ods-text-3);font-variant-numeric:tabular-nums;font-size:12px;line-height:1.4}.VzTc-W_barLine{align-items:center;gap:12px;display:flex}.VzTc-W_barLine>:first-child{flex:1;min-width:0}.VzTc-W_windowPercent{text-align:right;max-width:65%;font-family:var(--ods-mono);font-variant-numeric:tabular-nums;letter-spacing:-.02em;color:var(--ods-text);font-size:14px;font-weight:600}.VzTc-W_windowFoot{color:var(--ods-text-3);font-variant-numeric:tabular-nums;flex-wrap:wrap;gap:2px 8px;font-size:12px;line-height:1.55;display:flex}.VzTc-W_missing{color:var(--ods-text-2);margin:0;font-size:13px;line-height:1.6}.VzTc-W_wallet{border-radius:var(--dsw-radius-lg,16px);border:1px solid var(--ods-border);background:color-mix(in srgb, var(--ods-surface) 58%, transparent);color:var(--ods-text-2);flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 12px;padding:12px 15px;font-size:13px;line-height:1.5;display:flex}.VzTc-W_walletValue{font-family:var(--ods-mono);font-variant-numeric:tabular-nums;color:var(--ods-text);font-size:14px;font-weight:600}.VzTc-W_spend{color:var(--ods-text-3);font-variant-numeric:tabular-nums;flex-direction:column;gap:3px;padding:2px 2px 0;font-size:12px;line-height:1.6;display:flex}.VzTc-W_stamp{color:var(--ods-text-3);font-variant-numeric:tabular-nums;font-size:12px}.VzTc-W_actions{flex-wrap:wrap;align-items:center;gap:8px;display:flex}" }, "src/client/Section.module.css": { text: () => ".wbkA9q_page{box-sizing:border-box;overflow-wrap:anywhere;white-space:normal;width:100%;min-width:0;line-height:1.5;font-family:var(--dsw-font-family,-apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif);color:var(--ods-text);flex-direction:column;flex:none;padding:8px 0 24px;display:flex}.wbkA9q_page>*{flex-shrink:0}.wbkA9q_header{flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:8px 12px;padding:4px 0 14px;display:flex}.wbkA9q_heroText{flex-direction:column;flex:220px;gap:4px;min-width:0;display:flex}.wbkA9q_title{letter-spacing:-.01em;color:var(--ods-text);margin:0;font-size:22px;font-weight:650;line-height:26px}.wbkA9q_subtitle{color:var(--ods-text-2);margin:0;font-size:13px;line-height:20px}.wbkA9q_heroChips{flex-wrap:wrap;align-items:center;gap:6px;display:flex}.wbkA9q_group{flex-direction:column;flex-shrink:0;gap:10px;min-width:0;margin-top:24px;display:flex}.wbkA9q_groupTitle{letter-spacing:0;text-transform:none;color:var(--ods-text);align-items:center;gap:9px;margin:0;font-size:16px;font-weight:600;line-height:22px;display:flex}.wbkA9q_groupTitle:before{content:\"\";background:var(--ods-accent);border-radius:4px;width:4px;height:16px}.wbkA9q_grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));align-items:start;gap:12px;min-width:0;display:grid}.wbkA9q_grid>*{flex-shrink:0;min-width:0}.wbkA9q_stack{flex-direction:column;gap:12px;min-width:0;display:flex}.wbkA9q_stack>*{flex-shrink:0}.wbkA9q_notice{border-radius:var(--dsw-radius-lg,16px);flex-direction:column;flex-shrink:0;gap:6px;margin-top:10px;padding:12px 14px;font-size:13px;line-height:1.55;display:flex}.wbkA9q_noticeWarn{border:.5px solid color-mix(in srgb, var(--ods-warn) 40%, transparent);background:color-mix(in srgb, var(--ods-warn) 8%, transparent)}.wbkA9q_noticeInfo{border:.5px solid color-mix(in srgb, var(--ods-accent) 36%, transparent);background:color-mix(in srgb, var(--ods-accent) 8%, transparent)}.wbkA9q_noticeTitle{font-size:13px;font-weight:500}.wbkA9q_noticeList{color:var(--ods-text-2);margin:0;padding-left:18px;line-height:1.65}.wbkA9q_noticeFoot{color:var(--ods-text-3);font-size:12px}.wbkA9q_inlineActions{flex-wrap:wrap;align-items:center;gap:10px;margin-top:8px;display:flex}.wbkA9q_protocolPicker{box-sizing:border-box;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-module-platform,#7f82871f);border:.5px solid var(--ods-border);gap:2px;max-width:100%;padding:2px;display:inline-flex}.wbkA9q_protocolPicker>button{box-shadow:none;border-radius:9px}.wbkA9q_routeLine{color:var(--ods-text-2);flex-wrap:wrap;align-items:center;gap:4px 8px;margin:0;font-size:12.5px;line-height:1.6;display:flex}.wbkA9q_versionBar{border:.5px solid var(--dsw-alias-settings-card-stroke,var(--ods-border));border-radius:var(--ods-radius-sm);background:var(--dsw-alias-settings-card-fill,var(--ods-surface));color:var(--ods-text-2);flex-wrap:wrap;flex-shrink:0;align-items:center;gap:4px 6px;padding:10px 14px;font-size:12px;line-height:1.6;display:flex}.wbkA9q_versionBarAlert{border-color:color-mix(in srgb, var(--ods-warn) 45%, transparent)}.wbkA9q_versionBarQuiet{color:var(--ods-text-2)}.wbkA9q_versionNumber{font-variant-numeric:tabular-nums;color:var(--ods-text)}.wbkA9q_versionState{color:var(--ods-text);font-weight:500}.wbkA9q_versionActions{flex-wrap:wrap;align-items:center;gap:8px;max-width:100%;display:inline-flex}.wbkA9q_versionMeta{flex-wrap:wrap;gap:2px 16px;width:100%;display:flex}.wbkA9q_versionFoot{color:var(--ods-text-3);font-size:12px}.wbkA9q_versionFootWarn{color:var(--ods-warn);font-size:12px}.wbkA9q_footer{border-top:.5px solid var(--ods-border);color:var(--ods-text-3);flex-wrap:wrap;flex-shrink:0;align-items:center;gap:8px 12px;margin-top:24px;padding-top:14px;font-size:12px;display:flex}.wbkA9q_link{color:var(--ods-link);text-decoration:none}.wbkA9q_link:hover{text-underline-offset:2px;text-decoration:underline}.wbkA9q_footerSep{opacity:.35}@container (width<=360px){.wbkA9q_protocolPicker{flex-direction:column;width:100%}}" }, "src/client/ui/primitives.module.css": { text: () => ".tar28W_card{box-sizing:border-box;background:var(--ods-surface,var(--dsw-alias-settings-card-fill));border:.5px solid var(--dsw-alias-settings-card-stroke,var(--ods-border));border-radius:var(--dsw-radius-xl,20px);flex-direction:column;flex-shrink:0;width:100%;min-width:0;display:flex;position:relative;box-shadow:0 2px 5px #0000000a;container-type:inline-size}.tar28W_cardHead{flex-direction:column;flex-shrink:0;align-items:stretch;gap:6px;min-width:0;padding:14px 16px 0;display:flex}.tar28W_cardHead:only-child{padding-bottom:16px}.tar28W_cardTopLine{flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px 12px;min-width:0;display:flex}.tar28W_cardHeading{flex-wrap:wrap;flex:auto;align-items:center;gap:8px;min-width:0;display:inline-flex}.tar28W_cardBadge{max-width:100%;display:inline-flex}.tar28W_cardTitle{color:var(--ods-text);margin:0;font-size:14px;font-weight:600;line-height:22px}.tar28W_cardActions{flex-wrap:wrap;align-items:center;gap:8px;min-width:0;max-width:100%;display:inline-flex}.tar28W_cardDesc{color:var(--ods-text-2);margin:0;font-size:12.5px;line-height:1.5}.tar28W_cardDesc>span{display:block}.tar28W_cardDesc>span+span{margin-top:4px}.tar28W_cardBody{flex-direction:column;flex-shrink:0;min-width:0;padding:12px 16px 16px;display:flex}.tar28W_cardBody>*{flex-shrink:0}.tar28W_cardBodyColumns{flex-direction:column;display:flex}.tar28W_row{border-bottom:.5px solid var(--ods-hairline-soft);grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:16px;min-width:0;padding:14px 0;display:grid}.tar28W_row:first-child{padding-top:4px}.tar28W_row:last-child{border-bottom:0;padding-bottom:0}.tar28W_rowTop{align-items:start}.tar28W_rowText{min-width:0}.tar28W_rowLabelWrap{min-width:0;display:block}.tar28W_rowLabel{color:var(--ods-text);font-size:14px;font-weight:500;line-height:22px}.tar28W_rowHint{color:var(--ods-text-2);margin:3px 0 0;font-size:12.5px;line-height:1.5}.tar28W_rowControl{flex-shrink:0;justify-content:flex-end;align-items:center;gap:8px;min-width:0;max-width:100%;display:inline-flex}.tar28W_hint{color:var(--ods-text-2);margin:0;font-size:12px;line-height:18px}.tar28W_divider{background:var(--ods-hairline-soft);height:.5px;margin:6px 0}.tar28W_bar{background:var(--dsw-alias-bg-module-platform,#7f828729);border-radius:999px;flex:1;min-width:40px;height:8px;overflow:hidden}.tar28W_barFill{border-radius:999px;height:100%;transition:width .2s}.tar28W_stat{flex-direction:column;gap:2px;min-width:0;display:flex}.tar28W_statLabel{color:var(--ods-text-2);font-size:12px}.tar28W_statValue{font-variant-numeric:tabular-nums;color:var(--ods-text);font-size:20px;font-weight:600}.tar28W_statHint{color:var(--ods-text-3);font-size:12px}.tar28W_field{flex-direction:column;gap:4px;min-width:0;display:flex}.tar28W_fieldLabel{color:var(--ods-text-2);font-size:12px}.tar28W_fieldHint{color:var(--ods-text-3);font-size:12px;line-height:1.5}.tar28W_input{box-sizing:border-box;width:100%;height:34px;font:inherit;color:var(--ods-text);background:var(--dsw-alias-bg-layer-3,var(--ods-sunken));border:.5px solid var(--ods-border-strong);border-radius:var(--dsw-radius-md,12px);padding:0 12px;font-size:13px}.tar28W_input::placeholder{color:var(--ods-text-3)}.tar28W_input:focus-visible{border-color:var(--dsw-alias-state-business-primary,var(--ods-accent));outline:none}@container (width<=660px){.tar28W_row:not(:has([role=switch])){grid-template-columns:minmax(0,1fr);align-items:start;gap:8px}.tar28W_rowControl:not(:has([role=switch])){flex-wrap:wrap;justify-content:flex-start;width:100%}.tar28W_cardTopLine{row-gap:5px}}@media (prefers-reduced-motion:reduce){.tar28W_barFill{transition:none}}" }, "src/client/ui/tokens.module.css": { text: () => ".V9CqZW_scope{--ods-surface:var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-layer-2,#fff));--ods-surface-2:var(--dsw-alias-bg-layer-3,#f1f3f6);--ods-surface-3:var(--dsw-alias-bg-layer-4,#e8ebef);--ods-sunken:var(--dsw-alias-bg-layer-1,#f6f7f9);--ods-border:var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2,#0000001a));--ods-border-strong:var(--dsw-alias-border-l4,#0003);--ods-text:var(--dsw-alias-label-primary,#1f2328);--ods-text-2:var(--dsw-alias-label-secondary,#5c6570);--ods-text-3:var(--dsw-alias-label-tertiary,#7d8791);--ods-accent:var(--dsw-alias-state-business-primary,#4176e6);--ods-on-accent:var(--dsw-alias-label-primary-foreground,var(--dsw-alias-label-primary-inverted,#fff));--ods-hover:var(--dsw-alias-interactive-bg-hover,#8080801a);--ods-ok:var(--dsw-alias-state-success-primary,#1a7f37);--ods-warn:var(--dsw-alias-state-warn-primary,#9a6700);--ods-stop:var(--dsw-alias-state-error-primary,#cf222e);--ods-link:var(--dsw-alias-link,#0969da);--ods-mono:var(--ds-font-family-code,ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);--ods-radius:20px;--ods-radius-md:16px;--ods-radius-sm:12px;--ods-radius-pill:999px;--ods-hairline-soft:var(--dsw-alias-border-l2,#7f828729);--ods-inset-bg:var(--dsw-alias-bg-module-platform,#7f828714);color:var(--ods-text);-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}html[data-ds-dark-theme] .V9CqZW_scope,body[data-ds-dark-theme] .V9CqZW_scope{--ods-surface:#141416;--ods-surface-2:#1c1c1f;--ods-sunken:#0e0e10;--ods-border:#ffffff21;--ods-border-strong:#ffffff38;--ods-text:#fafafa;--ods-text-2:#d4d8e0;--ods-text-3:#9ea5b1;--dsw-alias-settings-card-fill:#141416;--dsw-alias-settings-card-stroke:#ffffff21}" }, "src/client/UsageCard.module.css": { text: () => ".ePowkW_summary{color:var(--ods-text-2);font-size:12px}.ePowkW_usageRow{display:contents}.ePowkW_table{font-variant-numeric:tabular-nums;grid-template-columns:minmax(150px,1fr) auto auto auto;column-gap:14px;font-size:13px;display:grid}.ePowkW_headCell{letter-spacing:.04em;text-transform:uppercase;color:var(--ods-text-3);border-bottom:1px solid var(--ods-border);padding:0 0 8px;font-size:11.5px;font-weight:600}.ePowkW_cell{border-bottom:1px solid var(--ods-border);color:var(--ods-text-2);padding:9px 0}.ePowkW_model{text-overflow:ellipsis;white-space:nowrap;color:var(--ods-text);font-weight:600;overflow:hidden}.ePowkW_num{text-align:right}.ePowkW_recovered{border-radius:var(--dsw-radius-sm,8px);border:1px solid var(--ods-border);background:color-mix(in srgb, var(--ods-surface-2) 46%, transparent);color:var(--ods-text-3);flex-direction:column;gap:2px;padding:10px 12px;font-size:12px;line-height:1.6;display:flex}.ePowkW_foot{color:var(--ods-text-3);margin:12px 0 0;font-size:12px;line-height:1.6}@container (width<=500px){.ePowkW_table{grid-template-columns:minmax(0,1fr)}.ePowkW_headCell{display:none}.ePowkW_usageRow{border-bottom:1px solid var(--ods-border);gap:4px;padding:10px 0;display:grid}.ePowkW_cell{white-space:normal;border:0;padding:0}.ePowkW_num{justify-content:space-between;gap:8px;display:flex}.ePowkW_num:before{content:attr(data-label);text-align:left}}" }, "src/client/UsagePill.module.css": { text: () => ".od0Lda_root{display:inline-flex;position:relative}.od0Lda_pill{border:1px solid var(--ods-border);border-radius:var(--ods-radius-pill);background:var(--dsw-alias-bg-module-platform,#7f82871f);height:30px;color:var(--ods-text-2);white-space:nowrap;cursor:pointer;align-items:center;gap:7px;padding:0 12px;font-family:inherit;font-size:12.5px;font-weight:550;line-height:1;transition:background .14s,border-color .14s,color .14s;display:inline-flex}.od0Lda_pill:hover,.od0Lda_pill[aria-expanded=true]{color:var(--ods-text);background:var(--dsw-alias-interactive-bg-hover,#7f828733);border-color:color-mix(in srgb, var(--ods-text) 22%, transparent)}.od0Lda_pill:focus-visible{outline:2px solid var(--ods-accent);outline-offset:2px}.od0Lda_dot{border-radius:50%;flex:none;width:7px;height:7px}.od0Lda_text{font-variant-numeric:tabular-nums}.od0Lda_unit{opacity:.72}.od0Lda_percent{font-weight:650}.od0Lda_sep{opacity:.4}.od0Lda_panel{z-index:30;border:1px solid var(--ods-border);border-radius:var(--ods-radius);background:var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-layer-2,#fff));width:min(340px,100vw - 32px);box-shadow:var(--dsw-shadow-lv3,0 12px 32px #00000029);color:var(--ods-text);text-align:left;flex-direction:column;gap:12px;padding:16px 18px 14px;display:flex;position:absolute;bottom:calc(100% + 10px);right:0}.od0Lda_panelHead{flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 8px;display:flex}.od0Lda_panelTitle{letter-spacing:-.015em;font-size:15px;font-weight:650}.od0Lda_panelStamp{color:var(--ods-text-3);font-variant-numeric:tabular-nums;font-size:12px}.od0Lda_rows{flex-direction:column;gap:10px;display:flex}.od0Lda_rowHead{justify-content:space-between;align-items:baseline;gap:8px;font-size:13px;display:flex}.od0Lda_rowName{font-weight:600}.od0Lda_rowValue{font-family:var(--ods-mono);font-variant-numeric:tabular-nums}.od0Lda_rowMeta{color:var(--ods-text-3);font-variant-numeric:tabular-nums;justify-content:space-between;gap:8px;font-size:12px;display:flex}.od0Lda_notice{color:var(--ods-warn);font-size:12px;line-height:1.5}.od0Lda_panelFoot{border-top:1px solid var(--ods-border);justify-content:space-between;align-items:center;gap:8px;padding-top:10px;display:flex}.od0Lda_rowBar{margin:7px 0 6px}@media (prefers-reduced-motion:reduce){.od0Lda_pill{transition:none}}" } } }) });
