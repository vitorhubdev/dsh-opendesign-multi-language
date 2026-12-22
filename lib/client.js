window.__ModuleLoader__.load({ id: "dsh-opendesign-go", factory: (require) => {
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
var PLUGIN_VERSION = "0.1.28";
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
        const next = accounts.filter((account) => account.apiKeyEnv !== command.ref);
        if (next.length === 0) return "rejected";
        const first = next[0];
        if (first === void 0) return "rejected";
        const result = await writeEntry({ accounts: next, apiKeyEnv: first.apiKeyEnv });
        if (result === "applied") {
          try {
            unwrap(await credentials.unset(command.ref));
          } catch {
          }
        }
        return result;
      }
      if (command.kind === "select") {
        if (!accounts.some((account) => account.apiKeyEnv === command.ref)) return "rejected";
        return await writeEntry({ apiKeyEnv: command.ref });
      }
      if (command.kind === "rename") {
        if (!accounts.some((account) => account.apiKeyEnv === command.ref)) return "rejected";
        return await writeEntry({
          accounts: accounts.map((account) => account.apiKeyEnv === command.ref ? { ...account, name: command.name } : account)
        });
      }
      if (command.kind === "replace-key") {
        unwrap(await credentials.set(command.ref, command.key));
        return "applied";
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
var PACKAGE_NAME = "dsh-opendesign-go";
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
  // ── Section ────────────────────────────────────────────────────────────
  "\u9009\u62E9\u4F1A\u8BDD\u4E2D\u663E\u793A\u7684 OpenDesign Go \u6A21\u578B\uFF0C\u5E76\u8C03\u6574\u5176\u8BBE\u7F6E\u3002": "Choose which OpenDesign Go models appear in conversations, and adjust their settings.",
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
  "\u542F\u7528={value}": "Enabled={value}",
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
  "\u63D2\u4EF6\u6761\u76EE\u53EF\u80FD\u6CA1\u6709\u5B8C\u6574\u6CE8\u518C\uFF1Aprofile \u7684 dsh.profile.bundles \u7F3A\u5C11 dsh-opendesign-go\uFF0C\u5378\u8F7D\u540E\u91CD\u88C5\u4E00\u6B21": "The plugin entry may not be fully registered: the profile's dsh.profile.bundles is missing dsh-opendesign-go; uninstall and reinstall once",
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
  // ── Section ────────────────────────────────────────────────────────────
  "\u9009\u62E9\u4F1A\u8BDD\u4E2D\u663E\u793A\u7684 OpenDesign Go \u6A21\u578B\uFF0C\u5E76\u8C03\u6574\u5176\u8BBE\u7F6E\u3002": "Escolha os modelos OpenDesign Go exibidos nas conversas e ajuste suas configura\xE7\xF5es.",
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
  "\u26A0 \u5BBF\u4E3B\u6CA1\u6709\u6CE8\u518C\u672C\u63D2\u4EF6\u7684\u914D\u7F6E\u9879": "\u26A0 O host n\xE3o registrou a entrada de configura\xE7\xE3o deste plugin",
  "\u6700\u53EF\u80FD\u662F": "Provavelmente ",
  "\u63D2\u4EF6\u6CA1\u6709\u6FC0\u6D3B": "o plugin n\xE3o est\xE1 ativo",
  "\uFF1A\u914D\u7F6E\u503C\u4E0E\u5DF2\u88C5\u7248\u672C\u4E0D\u5339\u914D\u65F6\uFF0C\u5BBF\u4E3B\u4F1A\u62D2\u7EDD\u52A0\u8F7D\u6574\u6761\u914D\u7F6E\uFF0C\u5E76\u5728\u65E5\u5FD7\u7559\u4E0B ": ": quando a configura\xE7\xE3o n\xE3o corresponde \xE0 vers\xE3o instalada, o host recusa carregar toda a entrada e registra no log ",
  "\u672C\u7248\u672C\u652F\u6301\u7684\u534F\u8BAE\u503C\u662F ": "Os valores de protocolo aceitos por esta vers\xE3o s\xE3o ",
  "\uFF0C\u53EF\u4E0E profile \u91CC\u7684 ": ", que podem ser comparados com ",
  " \u6BD4\u5BF9\u3002": " no profile.",
  "\u63D2\u4EF6\u521A\u88C5\u5B8C\u8FD8\u6CA1\u91CD\u542F\u684C\u9762\u7AEF\u2014\u2014\u5237\u65B0\u754C\u9762\u4E0D\u751F\u6548\u3002": "O plugin acabou de ser instalado e o app desktop ainda n\xE3o foi reiniciado \u2014 atualizar a interface n\xE3o resolve.",
  "profile \u7684": "O",
  "\u7F3A\u5C11": "do profile n\xE3o cont\xE9m",
  "\u3002": ". ",
  "\uFF0C\u6216\u8BE5\u6761\u76EE\u88AB\u7981\u7528\u3002": ", ou essa entrada est\xE1 desativada.",
  "\u786E\u8BA4\u65B9\u6CD5\uFF1A\u5728\u5BBF\u4E3B\u65E5\u5FD7\uFF08": "Para confirmar, procure no log do host (",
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
  "\u88C5\u8FC7\u5E76\u767B\u5F55\u8FC7 OpenDesign \u684C\u9762\u7AEF\u65F6\uFF0C\u52FE\u9009\u5373\u53EF\u8BFB\u5230\u771F\u5B9E\u989D\u5EA6\uFF0C\u65E0\u9700\u518D\u586B\u51ED\u636E\u3002\u53EA\u7528 API Key \u5C31\u4FDD\u6301\u5173\u95ED\u3002": "Se voc\xEA instalou e fez login no app desktop do OpenDesign, ative para ler a cota real sem preencher credenciais. Deixe desligado se usa apenas a API Key.",
  "\u8BFB\u53D6\u65B9\u5F0F\uFF1A\u8C03\u7528 OpenDesign \u684C\u9762\u7AEF\u81EA\u5E26\u7684 vela \u547D\u4EE4\u884C\u3002\u8BE5\u547D\u4EE4\u662F\u5B98\u65B9\u79C1\u6709\u63A5\u53E3\uFF0C\u82E5 OpenDesign \u5347\u7EA7\u540E\u683C\u5F0F\u53D8\u5316\uFF0C\u8FD9\u91CC\u4F1A\u663E\u793A\u5931\u8D25\u539F\u56E0\u800C\u4E0D\u662F\u7ED9\u51FA\u9519\u8BEF\u6570\u5B57\u3002": "Como l\xEA: chama a ferramenta de linha de comando vela inclu\xEDda no app desktop do OpenDesign. Esse comando \xE9 uma interface oficial privada; se o formato mudar ap\xF3s uma atualiza\xE7\xE3o do OpenDesign, esta p\xE1gina mostra o motivo da falha em vez de n\xFAmeros errados.",
  "\u8DEF\u7531\u72B6\u6001": "Status da rota",
  "\u672C\u63D2\u4EF6\u5728\u5BBF\u4E3B\u91CC\u7684\u6CE8\u518C\u7ED3\u679C\uFF0C\u4E0E\u989D\u5EA6\u65E0\u5173\u3002": "Resultado do registro deste plugin no host; n\xE3o tem rela\xE7\xE3o com a cota.",
  "\u5DF2\u6CE8\u518C": "Registrado",
  "\u672A\u6CE8\u518C": "N\xE3o registrado",
  "\u5BBF\u4E3B\u5C1A\u672A\u4E0A\u62A5\u8DEF\u7531\u72B6\u6001\u3002\u91CD\u542F\u540E\u82E5\u4ECD\u4E3A\u7A7A\uFF0C\u8BF4\u660E\u63D2\u4EF6\u672A\u5B8C\u6210\u6FC0\u6D3B\u3002": "O host ainda n\xE3o informou o status da rota. Se continuar vazio ap\xF3s reiniciar, o plugin n\xE3o concluiu a ativa\xE7\xE3o.",
  "\u542F\u7528={value}": "Ativado={value}",
  "\u51ED\u636E={state}\uFF08{ref}\uFF09": "Credenciais={state} ({ref})",
  "\u5DF2\u89E3\u6790": "resolvida",
  "\u672A\u89E3\u6790": "n\xE3o resolvida",
  "\u65E0": "nenhuma",
  "\u58F0\u660E\u6A21\u578B {count} \u4E2A": "{count} modelos declarados",
  "\u5931\u8D25\uFF1A{error}": "Falha: {error}",
  "\u5BBF\u4E3B\u7F13\u5B58\u7684\u662F {cached} \u4E2A\uFF0C\u4E0E\u672C\u7248\u672C\u7684 {live} \u4E2A\u4E0D\u4E00\u81F4\u3002\u7F13\u5B58\u53EA\u5728\u5199\u56DE\u6210\u529F\u65F6\u5237\u65B0\uFF0C\u800C\u5199\u56DE\u8981\u62A2 profile \u7684\u5199\u9501\uFF1B\u4E0A\u9762\u7684\u6570\u5B57\u4EE5\u672C\u7248\u672C\u76EE\u5F55\u4E3A\u51C6\u3002": "O host tem {cached} em cache, diferente dos {live} desta vers\xE3o. O cache s\xF3 \xE9 atualizado quando a grava\xE7\xE3o funciona, e gravar exige o lock do profile; o n\xFAmero acima segue o cat\xE1logo desta vers\xE3o.",
  "GitHub \u4ED3\u5E93 \xB7 \u6B22\u8FCE Star \u2605": "Reposit\xF3rio no GitHub \xB7 Stars s\xE3o bem-vindas \u2605",
  "\u6587\u6863": "Documenta\xE7\xE3o",
  "\u53CD\u9988\u95EE\u9898": "Relatar um problema",
  // ── AccountsCard ───────────────────────────────────────────────────────
  "\u5BBF\u4E3B\u62D2\u7EDD\u4E86\u8FD9\u6B21\u4FEE\u6539\uFF0C\u8BF7\u68C0\u67E5\u586B\u5199\u5185\u5BB9": "O host rejeitou esta altera\xE7\xE3o; verifique os dados preenchidos",
  "\u672A\u80FD\u786E\u8BA4\u5199\u5165\u7ED3\u679C\uFF1A\u901A\u9053\u53EF\u80FD\u672A\u5C31\u7EEA\uFF0C\u8BF7\u5237\u65B0\u540E\u6838\u5BF9\u8D26\u53F7\u5217\u8868": "N\xE3o foi poss\xEDvel confirmar a grava\xE7\xE3o: o canal pode n\xE3o estar pronto; atualize e confira a lista de contas",
  "{message}\uFF08\u901A\u9053\u72B6\u6001\uFF1A{state}\uFF09": "{message} (estado do canal: {state})",
  "\u8BF7\u8F93\u5165\u8D26\u53F7\u540D\u79F0": "Digite um nome para a conta",
  "\u8BF7\u8F93\u5165 API Key": "Digite uma API Key",
  "\u5DF2\u6DFB\u52A0\u8D26\u53F7\uFF0C\u8BF7\u786E\u8BA4\u5DF2\u4FDD\u5B58": "Conta adicionada; confirme se foi salva",
  "\u8BF7\u8F93\u5165\u65B0\u7684 API Key": "Digite a nova API Key",
  "\u5DF2\u66F4\u65B0 Key": "Key atualizada",
  "\u8D26\u53F7": "Contas",
  "\u6BCF\u4E2A\u8D26\u53F7\u662F\u4E00\u4EFD\u72EC\u7ACB\u7684 OpenDesign \u8BA2\u9605\u3002\u540C\u4E00\u5DE5\u4F5C\u7A7A\u95F4\u5185\u7684\u591A\u4E2A Key \u5171\u4EAB\u540C\u4E00\u4EFD\u989D\u5EA6\uFF0C\u56E0\u6B64\u591A\u8D26\u53F7\u7684\u610F\u4E49\u662F\u300C\u591A\u4E70\u51E0\u4EFD Go\u300D\uFF0C\u800C\u4E0D\u662F\u300C\u4E00\u4E2A\u8BA2\u9605\u62C6\u6210\u51E0\u628A\u94A5\u5319\u300D\u3002": "Cada conta \xE9 uma assinatura OpenDesign independente. V\xE1rias Keys no mesmo workspace compartilham a mesma cota, ent\xE3o v\xE1rias contas significam \u201Ccomprar mais planos Go\u201D, e n\xE3o \u201Cdividir uma assinatura em v\xE1rias chaves\u201D.",
  "{count} \u4E2A \xB7 \u5F53\u524D {name}": "{count} no total \xB7 atual: {name}",
  "\u672A\u914D\u7F6E": "n\xE3o configurado",
  "\u5F53\u524D": "Atual",
  "\u8BBE\u4E3A\u5F53\u524D": "Definir como atual",
  "\u53D6\u6D88": "Cancelar",
  "\u66F4\u6362 Key": "Trocar Key",
  "\u79FB\u9664": "Remover",
  "\u65B0\u7684 API Key": "Nova API Key",
  "\u4FDD\u5B58 Key": "Salvar Key",
  "\u8D26\u53F7\u540D\u79F0": "Nome da conta",
  "\u4F8B\u5982\uFF1A\u4E3B\u8D26\u53F7": "Ex.: Conta principal",
  "\u5DE5\u4F5C\u7A7A\u95F4 ID\uFF08\u53EF\u9009\uFF0C\u4EC5\u7528\u4E8E\u4EE5\u540E\u8BFB\u53D6\u989D\u5EA6\uFF09": "ID do workspace (opcional, usado apenas para ler a cota depois)",
  "Key \u7531\u5BBF\u4E3B\u51ED\u636E\u670D\u52A1\u4FDD\u5B58\uFF0C\u9875\u9762\u4E0D\u4F1A\u56DE\u663E\u5DF2\u4FDD\u5B58\u7684\u5BC6\u94A5\uFF1B\u5F15\u7528\u540D\u7531\u63D2\u4EF6\u81EA\u52A8\u5206\u914D\u3002": "A Key \xE9 guardada pelo servi\xE7o de credenciais do host; esta p\xE1gina nunca exibe chaves salvas. O nome de refer\xEAncia \xE9 atribu\xEDdo automaticamente pelo plugin.",
  "\u4FDD\u5B58\u4E2D\u2026": "Salvando\u2026",
  "\u786E\u8BA4": "Confirmar",
  "\u6DFB\u52A0\u8D26\u53F7": "Adicionar conta",
  "\u5DF2\u8FBE {max} \u4E2A\u8D26\u53F7\u4E0A\u9650": "Limite de {max} contas atingido",
  // ── ModelsCard ─────────────────────────────────────────────────────────
  "\u5BBF\u4E3B\u62D2\u7EDD\u4E86\u8FD9\u6B21\u4FEE\u6539": "O host rejeitou esta altera\xE7\xE3o",
  "\u5DF2\u542F\u7528 {model}": "{model} ativado",
  "\u5DF2\u505C\u7528 {model}": "{model} desativado",
  "\u4E0A\u4E0B\u6587\u7A97\u53E3\u9700\u4E3A {min}\u2013{max} \u4E4B\u95F4\u7684\u6574\u6570": "A janela de contexto deve ser um inteiro entre {min} e {max}",
  "\u8F93\u51FA\u4E0A\u9650\u9700\u4E3A {min}\u2013{max} \u4E4B\u95F4\u7684\u6574\u6570": "O limite de sa\xEDda deve ser um inteiro entre {min} e {max}",
  "\u5DF2\u6062\u590D {model} \u7684\u5B98\u65B9\u53C2\u6570": "Par\xE2metros oficiais de {model} restaurados",
  "\u5DF2\u4FDD\u5B58 {model} \u7684\u53C2\u6570": "Par\xE2metros de {model} salvos",
  "\u53EF\u7528\u6A21\u578B": "Modelos dispon\xEDveis",
  "{count} \u4E2A": "{count} modelos",
  "\u5173\u95ED\u540E\u8BE5\u6A21\u578B\u4E0D\u518D\u51FA\u73B0\u5728\u4F1A\u8BDD\u7684\u6A21\u578B\u9009\u62E9\u5668\u91CC\uFF0C\u4F46\u4ECD\u53EF\u7528 API \u76F4\u63A5\u8C03\u7528\u3002\u53C2\u6570\u9ED8\u8BA4\u503C\u53D6\u81EA\u5404\u5382\u5546\u516C\u5E03\u7684\u6A21\u578B\u89C4\u683C\uFF0C\u7559\u7A7A\u5373\u6CBF\u7528\u3002": "Quando desativado, o modelo deixa de aparecer no seletor de modelos das conversas, mas ainda pode ser chamado diretamente pela API. Os par\xE2metros padr\xE3o v\xEAm das especifica\xE7\xF5es publicadas por cada fabricante; deixe em branco para us\xE1-los.",
  "\u53EF\u7528\u8F93\u5165 = \u4E0A\u4E0B\u6587 \u2212 min(\u8F93\u51FA\u4E0A\u9650, \u4E0A\u4E0B\u6587/4)\u3002\u7F51\u5173\u6309\u300C\u8F93\u5165 + max_tokens \u2264 \u4E0A\u4E0B\u6587\u300D\u5224\u8D85\u9650\uFF0C\u800C\u4F1A\u8BDD\u754C\u9762\u53EA\u91CF\u8F93\u5165\uFF0C\u628A\u8FD9\u4E2A\u5DEE\u989D\u7B97\u8FDB\u53BB\u624D\u4E0D\u4F1A\u5728\u957F\u5BF9\u8BDD\u91CC\u7A81\u7136\u88AB\u62D2\u3002": "Entrada utiliz\xE1vel = contexto \u2212 min(limite de sa\xEDda, contexto/4). O gateway recusa quando \u201Centrada + max_tokens > contexto\u201D, mas a interface da conversa s\xF3 mede a entrada; considerar essa diferen\xE7a evita recusas repentinas em conversas longas.",
  "\u5728\u6A21\u578B\u5217\u8868\u4E2D\u505C\u7528 {model}": "Desativar {model} na lista de modelos",
  "\u5728\u6A21\u578B\u5217\u8868\u4E2D\u542F\u7528 {model}": "Ativar {model} na lista de modelos",
  "\u4E0A\u4E0B\u6587 {value}": "Contexto {value}",
  "\uFF08\u53EF\u7528\u8F93\u5165 {value}\uFF09": " (entrada utiliz\xE1vel {value})",
  "\u8F93\u51FA {value}": "sa\xEDda {value}",
  "\uFF08\u5DF2\u6539\uFF09": "(alterado)",
  "\u53C2\u6570\u672A\u6536\u5F55": "par\xE2metros n\xE3o catalogados",
  "\u6539\u53C2\u6570": "Editar par\xE2metros",
  "\u63D2\u4EF6\u672A\u6536\u5F55\u8BE5\u6A21\u578B\u7684\u5B98\u65B9\u89C4\u683C\uFF0C\u4E0A\u9762\u662F\u901A\u7528\u9ED8\u8BA4\u503C\uFF08\u4E0A\u4E0B\u6587 1M\u3001\u8F93\u51FA 128K\u3001\u5168\u90E8\u601D\u8003\u6863\u4F4D\uFF09\u3002\u8BF7\u6309\u5382\u5546\u6587\u6863\u6838\u5BF9\u540E\u70B9\u300C\u6539\u53C2\u6570\u300D\u4FEE\u6539\uFF1B\u6539\u8FC7\u7684\u503C\u4E0D\u518D\u663E\u793A\u6B64\u63D0\u793A\u3002": "Este plugin n\xE3o tem as especifica\xE7\xF5es oficiais deste modelo; os valores acima s\xE3o padr\xF5es gen\xE9ricos (contexto 1M, sa\xEDda 128K, todos os n\xEDveis de racioc\xEDnio). Confira a documenta\xE7\xE3o do fabricante e clique em \u201CEditar par\xE2metros\u201D; valores alterados n\xE3o exibem mais este aviso.",
  "\u4E0A\u4E0B\u6587\u7A97\u53E3": "Janela de contexto",
  "\u8F93\u51FA\u4E0A\u9650 max_tokens": "Limite de sa\xEDda (max_tokens)",
  "\u4FDD\u5B58": "Salvar",
  "\u4E24\u9879\u90FD\u7559\u7A7A = \u6062\u590D\u5B98\u65B9\u503C": "Deixe os dois em branco = restaurar valores oficiais",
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
  "\u672C\u5468\u671F\u5DF2\u6263 {usd} \u7F8E\u5143\uFF08\u6309 {rate} credits = $1 \u6298\u7B97\uFF09": "Cobrado neste per\xEDodo: ${usd} (convertido a {rate} credits = $1)",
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
  "\u6708\u603B\u989D\u5EA6\u53D6\u5B98\u65B9\u9875\u7684\u5BA3\u4F20\u503C\uFF1B\u7A97\u53E3\u8BFB\u6570\u6309 10,000 credits/\u7F8E\u5143\u6298\u7B97\uFF0C\u4E24\u8005\u76F8\u5DEE\u7EA6 3.7 \u500D\uFF0C\u53E3\u5F84\u4EE5\u7A97\u53E3\u4E3A\u51C6\uFF08\u89C1 docs/quota.md\uFF09": "A franquia mensal usa o valor anunciado na p\xE1gina oficial; as leituras das janelas s\xE3o convertidas a 10.000 credits por d\xF3lar, cerca de 3,7\xD7 de diferen\xE7a \u2014 vale o que a janela mostra (veja docs/quota.md)",
  "\u5BF9\u9F50\u5F53\u524D\u5468\u671F": "Alinhar per\xEDodo atual",
  "\u7B49\u4EF7 API \u6210\u672C\uFF08\u4EC5\u4F9B\u53C2\u8003\uFF09": "Custo equivalente de API (apenas refer\xEAncia)",
  "\u5B9E\u6D4B {value}": "Medido {value}",
  "\u6682\u65E0\u6570\u636E": "Sem dados",
  "\u6309\u5404\u5382\u5546\u516C\u5F00\u5355\u4EF7\u4F30\u7B97\uFF1B\u5957\u9910\u6309 credits \u8BA1\u8D39\u4E14\u7F13\u5B58\u8F93\u5165\u5360\u6BD4\u4E0D\u540C\uFF0C\u6B64\u503C\u4EC5\u4F9B\u53C2\u8003\uFF0C\u4E0D\u4EE3\u8868\u8D26\u5355\u3002": "Estimado pelos pre\xE7os p\xFAblicos de cada fabricante; o plano \xE9 cobrado em credits e a propor\xE7\xE3o de entrada em cache varia, ent\xE3o este valor \xE9 apenas refer\xEAncia e n\xE3o representa a fatura.",
  "\u81EA {at} \u8D77\u7684\u589E\u91CF": "Aumento desde {at}",
  "\u5957\u9910 {plan} \xB7 \u5B9E\u6D4B {measured}": "Plano {plan} \xB7 medido {measured}",
  " \xB7 \u6BD4\u503C {ratio}": " \xB7 propor\xE7\xE3o {ratio}",
  "{month}\u6708{day}\u65E5 {hour}:{minute}": "{day}/{month} {hour}:{minute}",
  // ── UsageCard ──────────────────────────────────────────────────────────
  "\u672C\u5730\u7528\u91CF": "Uso local",
  "\u8FD8\u6CA1\u6709\u901A\u8FC7\u672C\u63D2\u4EF6\u53D1\u51FA\u7684\u8BF7\u6C42\u3002\u8FD9\u91CC\u53EA\u7EDF\u8BA1\u7ECF\u672C\u63D2\u4EF6\u8DEF\u7531\u7684\u8C03\u7528\uFF0C\u5176\u4ED6 provider \u4E0E OpenDesign \u5B98\u65B9\u5BA2\u6237\u7AEF\u7684\u7528\u91CF\u4E0D\u8BA1\u5165\u3002": "Ainda n\xE3o h\xE1 requisi\xE7\xF5es feitas por este plugin. Aqui s\xF3 contam as chamadas roteadas por este plugin; o uso de outros provedores e do cliente oficial do OpenDesign n\xE3o entra.",
  "\u672C\u5730\u7528\u91CF \xB7 \u8FD1 30 \u5929": "Uso local \xB7 \xFAltimos 30 dias",
  "\u672C\u6B21\u6709 {count} \u6B21\u8BF7\u6C42\u672A\u8BA1\u5165\u91D1\u989D\u3002": "{count} requisi\xE7\xF5es deste relat\xF3rio ficaram sem valor.",
  "{count} \u6B21\u8BF7\u6C42 \xB7 \u4F30\u7B97 {cost}": "{count} requisi\xE7\xF5es \xB7 estimado {cost}",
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
  "\u51ED\u636E {ref} \u6CA1\u6709\u89E3\u6790\u5230\uFF0C\u68C0\u67E5 API Key \u662F\u5426\u5DF2\u4FDD\u5B58": "As credenciais {ref} n\xE3o foram resolvidas; verifique se a API Key foi salva",
  "\uFF08\u672A\u914D\u7F6E\uFF09": "(n\xE3o configurado)",
  "\u63D2\u4EF6\u6761\u76EE\u53EF\u80FD\u6CA1\u6709\u5B8C\u6574\u6CE8\u518C\uFF1Aprofile \u7684 dsh.profile.bundles \u7F3A\u5C11 dsh-opendesign-go\uFF0C\u5378\u8F7D\u540E\u91CD\u88C5\u4E00\u6B21": "A entrada do plugin pode n\xE3o estar totalmente registrada: o dsh.profile.bundles do profile n\xE3o tem dsh-opendesign-go; desinstale e reinstale uma vez",
  "\u5BBF\u4E3B\u62A5\u544A\uFF1A{error}": "O host informa: {error}",
  "\u6A21\u578B\u6CA1\u6709\u6CE8\u518C\uFF0C\u4F1A\u8BDD\u7684\u6A21\u578B\u9009\u62E9\u5668\u91CC\u770B\u4E0D\u5230\u5B83\u4EEC": "Os modelos n\xE3o est\xE3o registrados e n\xE3o aparecem no seletor de modelos das conversas",
  // ── update-controller ──────────────────────────────────────────────────
  "\u8BE5\u7248\u672C\u8981\u6C42\u7684 DSH \u7248\u672C\u9AD8\u4E8E\u5F53\u524D\u8FD0\u884C\u7248\u672C": "Esta vers\xE3o exige um DSH mais novo que o atual",
  "\u5BBF\u4E3B\u4E0D\u5141\u8BB8\u672C\u9875\u9762\u7BA1\u7406\u8FD9\u4E2A\u5305": "O host n\xE3o permite que esta p\xE1gina gerencie este pacote",
  "\u5BBF\u4E3B\u8BA4\u4E3A\u8FD9\u4E2A\u5305\u4E0D\u80FD\u79FB\u9664": "O host considera este pacote n\xE3o remov\xEDvel",
  "\u8FD9\u4E2A\u7248\u672C\u521A\u53D1\u5E03\uFF0C\u5C1A\u672A\u901A\u8FC7 pnpm \u7684\u6700\u77ED\u53D1\u5E03\u65F6\u957F\u68C0\u67E5\uFF1B\u7B49\u51E0\u5C0F\u65F6\u540E\u518D\u8BD5": "Esta vers\xE3o acabou de ser publicada e ainda n\xE3o passou da verifica\xE7\xE3o de idade m\xEDnima do pnpm; tente novamente em algumas horas",
  "\u5BBF\u4E3B\u62D2\u7EDD\uFF1A{code}": "Host recusou: {code}",
  "\u5BBF\u4E3B\u672A\u8BF4\u660E\u539F\u56E0": "O host n\xE3o informou o motivo",
  "\u5DF2\u88C5\u597D {version}\uFF0C\u91CD\u542F DSH \u540E\u751F\u6548": "Instalado {version}; reinicie o DSH para aplicar",
  "\u5DF2\u66F4\u65B0\u5230 {version}": "Atualizado para {version}",
  "\u88C5\u4E0D\u4E0A {to}\uFF1A{reason}": "N\xE3o foi poss\xEDvel instalar {to}: {reason}",
  "\u5378\u8F7D {from} \u5931\u8D25\uFF0C\u672A\u505A\u6539\u52A8\uFF1A{reason}": "Falha ao remover {from}; nada foi alterado: {reason}",
  "\u66F4\u65B0\u5230 {to} \u5931\u8D25\uFF0C\u5DF2\u6062\u590D {from}\uFF1A{reason}": "Falha ao atualizar para {to}; {from} foi restaurado: {reason}",
  "\u5BBF\u4E3B\u672A\u63D0\u4F9B\u63D2\u4EF6\u7BA1\u7406\u5668\uFF08remote.pluginManager\uFF09": "O host n\xE3o forneceu o gerenciador de plugins (remote.pluginManager)",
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
  "\u91CD\u7F6E\u65F6\u95F4\u672A\u77E5": "Hor\xE1rio de reset desconhecido",
  "\u5373\u5C06\u91CD\u7F6E": "Reseta em breve",
  "{days}\u5929 {hours}\u5C0F\u65F6\u540E\u91CD\u7F6E": "Reseta em {days}d {hours}h",
  "{hours}\u5C0F\u65F6 {rest}\u5206\u540E\u91CD\u7F6E": "Reseta em {hours}h {rest}min",
  "{rest}\u5206\u949F\u540E\u91CD\u7F6E": "Reseta em {rest} min",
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
  if (Number.isInteger(days) && days >= 1) return t("{days} \u5929", { days });
  const hours = durationSeconds / 3600;
  if (Number.isInteger(hours) && hours >= 1) return t("{hours} \u5C0F\u65F6", { hours });
  return t("{minutes} \u5206\u949F", { minutes: Math.round(durationSeconds / 60) });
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
  if (minutes < 60) return t("{minutes} \u5206\u949F\u524D", { minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t("{hours} \u5C0F\u65F6\u524D", { hours });
  return t("{days} \u5929\u524D", { days: Math.floor(hours / 24) });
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
var MAX_MAX_TOKENS = 1e6;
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
  return parsed.filter((id10) => typeof id10 === "string" && id10.length > 0);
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
function displayNameOf(id10) {
  const known = GO_DESIGN_PLAN_MODELS.find((model) => model.id === id10);
  if (known !== void 0) return known.name;
  if (id10.length === 0) return "";
  return id10.split("-").map((part) => {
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
  const clean = ids.filter((id10) => typeof id10 === "string" && id10.length > 0);
  const rawImages = row.imageIds;
  const images = Array.isArray(rawImages) ? rawImages.filter((id10) => typeof id10 === "string" && clean.includes(id10)) : [];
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
  return snapshot.ids.map((id10) => {
    const row = { id: id10, name: displayNameOf(id10) };
    return images.has(id10) ? { ...row, imageGeneration: true } : row;
  });
}

// css-module:src/client/ui/primitives.module.css
var css = '.GyRWfa_card{background:var(--ods-glass-bg);border:1px solid var(--ods-glass-border);border-radius:var(--ods-radius);box-shadow:var(--ods-glass-shadow), var(--ods-glass-inset);backdrop-filter:blur(var(--ods-glass-blur)) saturate(180%);flex-direction:column;transition:box-shadow .26s,border-color .26s,transform .26s;display:flex;position:relative;overflow:hidden}.GyRWfa_card:before{content:"";background:linear-gradient(90deg, transparent, var(--ods-glass-specular) 20%, var(--ods-glass-specular) 80%, transparent);opacity:.75;pointer-events:none;height:1px;position:absolute;inset:0 0 auto}@media (hover:hover) and (prefers-reduced-motion:no-preference){.GyRWfa_card:hover{box-shadow:var(--ods-glass-shadow-hover), var(--ods-glass-inset);border-color:var(--ods-glass-border-strong);transform:translateY(-1px)}}.GyRWfa_cardHead{grid-template-columns:1fr auto;align-items:start;gap:2px 12px;padding:17px 20px 0;display:grid}.GyRWfa_cardHeading{align-items:center;gap:8px;min-width:0;display:flex}.GyRWfa_cardBadge{flex-shrink:0;display:inline-flex}.GyRWfa_cardTitle{letter-spacing:-.02em;color:var(--ods-text);margin:0;font-size:15px;font-weight:650}.GyRWfa_cardActions{justify-self:end;align-items:center;gap:8px;display:flex}.GyRWfa_cardDesc{color:var(--ods-text-2);grid-column:1/-1;margin:5px 0 0;font-size:12px;line-height:1.6}.GyRWfa_cardBody{padding:14px 20px 20px}.GyRWfa_cardBodyColumns{flex-direction:column;display:flex}.GyRWfa_row{grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:16px;padding:12px 0;display:grid}.GyRWfa_row+.GyRWfa_row,.GyRWfa_divider+.GyRWfa_row,.GyRWfa_row+.GyRWfa_divider{border-top:1px solid var(--ods-glass-hairline)}.GyRWfa_rowTop{align-items:start}.GyRWfa_rowText{min-width:0}.GyRWfa_rowLabelWrap{min-width:0;cursor:inherit}.GyRWfa_rowLabel{color:var(--ods-text);font-size:13px;font-weight:550}.GyRWfa_rowHint{color:var(--ods-text-2);margin:4px 0 0;font-size:12px;line-height:1.6}.GyRWfa_rowControl{justify-self:end;align-items:center;gap:8px;min-width:0;display:flex}.GyRWfa_badge{border-radius:var(--ods-radius-pill);border:1px solid color-mix(in srgb, currentColor 18%, transparent);letter-spacing:.01em;white-space:nowrap;align-items:center;gap:5px;padding:2px 9px;font-size:11px;font-weight:600;line-height:1.65;display:inline-flex;box-shadow:inset 0 1px #ffffff47}.GyRWfa_badgeNeutral{color:var(--ods-text-2);background:color-mix(in srgb, var(--ods-text-2) 9%, transparent)}.GyRWfa_badgeOk{color:var(--ods-ok);background:color-mix(in srgb, var(--ods-ok) 13%, transparent)}.GyRWfa_badgeWarn{color:var(--ods-warn);background:color-mix(in srgb, var(--ods-warn) 15%, transparent)}.GyRWfa_badgeStop{color:var(--ods-stop);background:color-mix(in srgb, var(--ods-stop) 13%, transparent)}.GyRWfa_hint{color:var(--ods-text-2);margin:0;font-size:12px;line-height:1.6}.GyRWfa_divider{background:var(--ods-glass-hairline);height:1px;margin:8px 0}.GyRWfa_switch{border:1px solid color-mix(in srgb, var(--ods-text) 10%, transparent);border-radius:var(--ods-radius-pill);background:color-mix(in srgb, var(--ods-surface-3) 78%, transparent);cursor:pointer;flex-shrink:0;width:44px;height:26px;padding:0;transition:background .18s,border-color .18s,box-shadow .18s;position:relative;box-shadow:inset 0 1px 3px #00000024,inset 0 0 0 1px #ffffff14}.GyRWfa_switch:disabled{opacity:.45;cursor:not-allowed}.GyRWfa_switchOn{background:var(--ods-accent-grad);box-shadow:var(--ods-accent-glow), inset 0 1px 0 #ffffff59;border-color:#0000}.GyRWfa_switchThumb{border-radius:var(--ods-radius-pill);background:linear-gradient(#fff,#f1f3f8);width:20px;height:20px;transition:transform .2s cubic-bezier(.34,1.4,.64,1);position:absolute;top:2px;left:2px;box-shadow:0 1px 3px #0000004d,0 4px 10px -4px #00000040}.GyRWfa_switchOn .GyRWfa_switchThumb{transform:translate(18px)}.GyRWfa_btn{border-radius:var(--ods-radius-pill);border:1px solid var(--ods-glass-border);background:color-mix(in srgb, var(--ods-surface) 55%, transparent);color:var(--ods-text);font:inherit;cursor:pointer;white-space:nowrap;justify-content:center;align-items:center;gap:6px;padding:6px 14px;font-size:12px;font-weight:550;line-height:1.5;transition:background .16s,border-color .16s,box-shadow .16s,transform .12s,opacity .16s;display:inline-flex;box-shadow:inset 0 1px #ffffff4d,0 1px 2px #00000014}.GyRWfa_btn:hover:not(:disabled){background:color-mix(in srgb, var(--ods-surface) 82%, transparent);border-color:var(--ods-glass-border-strong);box-shadow:inset 0 1px #fff6,0 6px 16px -10px #00000059}.GyRWfa_btn:active:not(:disabled){transform:scale(.97)}.GyRWfa_btn:focus-visible{outline:2px solid var(--ods-accent);outline-offset:2px}.GyRWfa_btn:disabled{opacity:.45;cursor:default}.GyRWfa_btnPrimary{background:var(--ods-accent-grad);color:var(--ods-on-accent);box-shadow:var(--ods-accent-glow), inset 0 1px 0 #fff6;border-color:#0000}.GyRWfa_btnPrimary:hover:not(:disabled){background:var(--ods-accent-grad);filter:brightness(1.06);box-shadow:var(--ods-accent-glow), 0 14px 30px -12px color-mix(in srgb, var(--ods-accent) 75%, transparent), inset 0 1px 0 #ffffff73;border-color:#0000}.GyRWfa_btnDanger{color:var(--ods-stop);border-color:color-mix(in srgb, var(--ods-stop) 32%, transparent)}.GyRWfa_btnDanger:hover:not(:disabled){background:color-mix(in srgb, var(--ods-stop) 12%, transparent);border-color:color-mix(in srgb, var(--ods-stop) 45%, transparent)}.GyRWfa_bar{border-radius:var(--ods-radius-pill);background:color-mix(in srgb, var(--ods-text) 9%, transparent);flex:1;height:10px;overflow:hidden;box-shadow:inset 0 1px 2px #0000002e,inset 0 0 0 1px #ffffff0f}.GyRWfa_barFill{border-radius:var(--ods-radius-pill);height:100%;transition:width .42s cubic-bezier(.22,1,.36,1);position:relative;box-shadow:inset 0 1px #ffffff73}.GyRWfa_barFill:after{content:"";border-radius:inherit;pointer-events:none;background:linear-gradient(#ffffff80 0%,#ffffff14 45%,#0000001f 100%);position:absolute;inset:0}.GyRWfa_stat{flex-direction:column;gap:2px;min-width:0;display:flex}.GyRWfa_statLabel{color:var(--ods-text-2);font-size:11px}.GyRWfa_statValue{font-variant-numeric:tabular-nums;letter-spacing:-.03em;color:var(--ods-text);font-size:20px;font-weight:650}.GyRWfa_statHint{color:var(--ods-text-3);font-size:11px}.GyRWfa_field{flex-direction:column;gap:5px;display:flex}.GyRWfa_fieldLabel{color:var(--ods-text-2);font-size:11px;font-weight:550}.GyRWfa_fieldHint{color:var(--ods-text-3);font-size:11px;line-height:1.5}.GyRWfa_input{box-sizing:border-box;width:100%;font:inherit;color:var(--ods-text);background:color-mix(in srgb, var(--ods-sunken) 70%, transparent);border:1px solid var(--ods-glass-border);border-radius:var(--ods-radius-sm);padding:8px 12px;font-size:12px;transition:border-color .16s,box-shadow .16s,background .16s;box-shadow:inset 0 1px 2px #00000014}.GyRWfa_input::placeholder{color:var(--ods-text-3)}.GyRWfa_input:focus-visible{border-color:color-mix(in srgb, var(--ods-accent) 60%, transparent);background:color-mix(in srgb, var(--ods-surface) 85%, transparent);box-shadow:0 0 0 3px color-mix(in srgb, var(--ods-accent) 22%, transparent);outline:none}.GyRWfa_cardDesc>span{display:block}.GyRWfa_cardDesc>span+span{margin-top:5px}@media (prefers-reduced-motion:reduce){.GyRWfa_card,.GyRWfa_card:hover,.GyRWfa_btn,.GyRWfa_btn:active,.GyRWfa_switch,.GyRWfa_switchThumb,.GyRWfa_barFill{transition:none;transform:none}}';
var id = "src/client/ui/primitives.module.css";
var attr = "data-plugin-css";
if (typeof document !== "undefined" && document.querySelector("style[" + attr + '="' + id + '"]') === null) {
  const tag = document.createElement("style");
  tag.setAttribute("data-plugin", "dsh-opendesign-go");
  tag.setAttribute(attr, id);
  tag.textContent = css;
  (document.head || document.documentElement).appendChild(tag);
}
var primitives_default = { "badge": "GyRWfa_badge", "badgeNeutral": "GyRWfa_badgeNeutral", "badgeOk": "GyRWfa_badgeOk", "badgeStop": "GyRWfa_badgeStop", "badgeWarn": "GyRWfa_badgeWarn", "bar": "GyRWfa_bar", "barFill": "GyRWfa_barFill", "btn": "GyRWfa_btn", "btnDanger": "GyRWfa_btnDanger", "btnPrimary": "GyRWfa_btnPrimary", "card": "GyRWfa_card", "cardActions": "GyRWfa_cardActions", "cardBadge": "GyRWfa_cardBadge", "cardBody": "GyRWfa_cardBody", "cardBodyColumns": "GyRWfa_cardBodyColumns", "cardDesc": "GyRWfa_cardDesc", "cardHead": "GyRWfa_cardHead", "cardHeading": "GyRWfa_cardHeading", "cardTitle": "GyRWfa_cardTitle", "divider": "GyRWfa_divider", "field": "GyRWfa_field", "fieldHint": "GyRWfa_fieldHint", "fieldLabel": "GyRWfa_fieldLabel", "hint": "GyRWfa_hint", "input": "GyRWfa_input", "row": "GyRWfa_row", "rowControl": "GyRWfa_rowControl", "rowHint": "GyRWfa_rowHint", "rowLabel": "GyRWfa_rowLabel", "rowLabelWrap": "GyRWfa_rowLabelWrap", "rowText": "GyRWfa_rowText", "rowTop": "GyRWfa_rowTop", "stat": "GyRWfa_stat", "statHint": "GyRWfa_statHint", "statLabel": "GyRWfa_statLabel", "statValue": "GyRWfa_statValue", "switch": "GyRWfa_switch", "switchOn": "GyRWfa_switchOn", "switchThumb": "GyRWfa_switchThumb" };

// src/client/ui/primitives.tsx
var import_jsx_runtime = require("react/jsx-runtime");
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
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: primitives_default.card, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: primitives_default.cardHead, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: primitives_default.cardHeading, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: primitives_default.cardTitle, children: title }),
        badge !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: primitives_default.cardBadge, children: badge })
      ] }),
      actions !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: primitives_default.cardActions, children: actions }),
      description !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: primitives_default.cardDesc, children: description })
    ] }),
    children !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cx(primitives_default.cardBody, columns === true && primitives_default.cardBodyColumns), children })
  ] });
}
function Row({ label, hint, children, htmlFor, align }) {
  const heading = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: primitives_default.rowText, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: primitives_default.rowLabel, children: label }),
    hint !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: primitives_default.rowHint, children: hint })
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: cx(primitives_default.row, align === "top" && primitives_default.rowTop), children: [
    htmlFor === void 0 ? heading : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor, className: primitives_default.rowLabelWrap, children: heading }),
    children !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: primitives_default.rowControl, children })
  ] });
}
function Badge({ tone = "neutral", children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: cx(primitives_default.badge, badgeTone[tone]), children });
}
function Switch({ checked, onChange, label, disabled }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "button",
    {
      type: "button",
      role: "switch",
      "aria-checked": checked,
      "aria-label": label,
      title: label,
      disabled: disabled === true,
      className: cx(primitives_default.switch, checked && primitives_default.switchOn),
      onClick: () => {
        onChange(!checked);
      },
      children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: primitives_default.switchThumb })
    }
  );
}
function Button({ children, onClick, variant = "ghost", disabled, title, type = "button" }) {
  const weight = variant === "primary" ? primitives_default.btnPrimary : variant === "danger" ? primitives_default.btnDanger : primitives_default.btnGhost;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "button",
    {
      type,
      onClick,
      disabled: disabled === true,
      title,
      className: cx(primitives_default.btn, weight),
      children
    }
  );
}
function Bar({ percent, color, label }) {
  const clamped = Math.max(0, Math.min(100, percent));
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "div",
    {
      className: primitives_default.bar,
      role: "progressbar",
      "aria-valuenow": clamped,
      "aria-valuemin": 0,
      "aria-valuemax": 100,
      "aria-label": label,
      children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: primitives_default.barFill, style: { width: `${clamped}%`, background: color } })
    }
  );
}
function Field({ label, hint, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: primitives_default.field, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: primitives_default.fieldLabel, children: label }),
    children,
    hint !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: primitives_default.fieldHint, children: hint })
  ] });
}
function Input({ value, onChange, placeholder, type = "text" }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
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
var css2 = ".ye3fHq_body{flex-direction:column;gap:12px;display:flex}.ye3fHq_window{border-radius:var(--ods-radius-md);border:1px solid var(--ods-glass-hairline);background:var(--ods-glass-inset-bg);flex-direction:column;gap:8px;padding:14px 16px;display:flex;box-shadow:inset 0 1px #ffffff38}.ye3fHq_windowHead{justify-content:space-between;align-items:baseline;gap:12px;display:flex}.ye3fHq_windowName{letter-spacing:-.01em;color:var(--ods-text);font-size:13px;font-weight:600}.ye3fHq_windowMeta{color:var(--ods-text-3);font-variant-numeric:tabular-nums;font-size:11px}.ye3fHq_barLine{align-items:center;gap:12px;display:flex}.ye3fHq_barLine>:first-child{flex:1}.ye3fHq_windowPercent{text-align:right;font-variant-numeric:tabular-nums;letter-spacing:-.02em;min-width:72px;color:var(--ods-text);font-size:15px;font-weight:700}.ye3fHq_windowFoot{color:var(--ods-text-3);font-variant-numeric:tabular-nums;flex-wrap:wrap;gap:6px;font-size:11px;line-height:1.6;display:flex}.ye3fHq_missing{color:var(--ods-text-2);margin:0;font-size:12px;line-height:1.6}.ye3fHq_wallet{border-radius:var(--ods-radius-md);border:1px solid var(--ods-glass-hairline);background:color-mix(in srgb, var(--ods-surface) 46%, transparent);color:var(--ods-text-2);flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:8px;padding:12px 16px;font-size:12px;display:flex;box-shadow:inset 0 1px #fff3}.ye3fHq_walletValue{font-variant-numeric:tabular-nums;letter-spacing:-.02em;color:var(--ods-text);font-size:14px;font-weight:700}.ye3fHq_spend{color:var(--ods-text-3);font-variant-numeric:tabular-nums;flex-direction:column;gap:3px;padding:2px 4px 0;font-size:11px;line-height:1.6;display:flex}.ye3fHq_stamp{color:var(--ods-text-3);font-variant-numeric:tabular-nums;font-size:11px}.ye3fHq_actions{align-items:center;gap:8px;display:flex}";
var id2 = "src/client/QuotaCard.module.css";
var attr2 = "data-plugin-css";
if (typeof document !== "undefined" && document.querySelector("style[" + attr2 + '="' + id2 + '"]') === null) {
  const tag = document.createElement("style");
  tag.setAttribute("data-plugin", "dsh-opendesign-go");
  tag.setAttribute(attr2, id2);
  tag.textContent = css2;
  (document.head || document.documentElement).appendChild(tag);
}
var QuotaCard_default = { "actions": "ye3fHq_actions", "barLine": "ye3fHq_barLine", "body": "ye3fHq_body", "missing": "ye3fHq_missing", "spend": "ye3fHq_spend", "stamp": "ye3fHq_stamp", "wallet": "ye3fHq_wallet", "walletValue": "ye3fHq_walletValue", "window": "ye3fHq_window", "windowFoot": "ye3fHq_windowFoot", "windowHead": "ye3fHq_windowHead", "windowMeta": "ye3fHq_windowMeta", "windowName": "ye3fHq_windowName", "windowPercent": "ye3fHq_windowPercent" };

// src/client/QuotaCard.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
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
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: QuotaCard_default.window, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: QuotaCard_default.windowHead, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: QuotaCard_default.windowName, children: t("{label}\u989D\u5EA6", { label }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: QuotaCard_default.windowMeta, children: resetCountdown(window2.resetsAt) })
    ] }),
    remaining === null ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: QuotaCard_default.missing, children: t("\u6B64\u7A97\u53E3\u672A\u8FD4\u56DE\u53EF\u7528\u9650\u989D\uFF08\u5DF2\u7528 {used} / \u9650\u989D {limit}\uFF09", { used: window2.usedCredits, limit: window2.limitCredits }) }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: QuotaCard_default.barLine, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Bar, { percent: remaining, color: barColor(remaining), label: t("{label}\u989D\u5EA6\u5269\u4F59\u767E\u5206\u6BD4", { label }) }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: QuotaCard_default.windowPercent, children: t("\u5269\u4F59 {percent}%", { percent: remaining }) })
      ] }),
      remainingUsd !== void 0 && limitUsd !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: QuotaCard_default.windowFoot, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: t("\u5269\u4F59 {left} / {limit}", { left: remainingUsd, limit: limitUsd }) }),
        usedUsd !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: t("\uFF08\u5DF2\u7528 {used}\uFF09", { used: usedUsd }) }),
        exhaust !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: t("\xB7 \u7167\u6B64\u901F\u7387\u7EA6 {days} \u5929\u7528\u5B8C", { days: exhaust < 1 ? t("\u4E0D\u8DB3 1") : exhaust.toFixed(1) }) })
      ] })
    ] })
  ] });
}
function QuotaCard({ snapshot, loading, ledgerCostUsd, onRefresh, refreshing }) {
  useUiLocale();
  if (loading && snapshot === void 0) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Card, { title: t("\u8BA2\u9605\u989D\u5EA6"), children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: QuotaCard_default.missing, children: t("\u6B63\u5728\u8BFB\u53D6\u989D\u5EA6\u2026") }) });
  }
  if (snapshot === void 0) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Card, { title: t("\u8BA2\u9605\u989D\u5EA6"), description: t("\u52FE\u9009\u4E0B\u65B9\u300C\u4F7F\u7528\u672C\u673A OpenDesign \u7684\u767B\u5F55\u51ED\u8BC1\u300D\u540E\u5373\u53EF\u663E\u793A\u771F\u5B9E\u7684 5 \u5C0F\u65F6 / 7 \u5929\u989D\u5EA6\u3002"), children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: QuotaCard_default.missing, children: t("\u5C1A\u672A\u8BFB\u53D6\u3002") }) });
  }
  if (snapshot.error !== void 0 && snapshot.windows.length === 0) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Card, { title: t("\u8BA2\u9605\u989D\u5EA6"), badge: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Badge, { tone: "stop", children: t("\u8BFB\u53D6\u5931\u8D25") }), children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: QuotaCard_default.missing, children: snapshot.error }) });
  }
  const period = snapshot.wallet === void 0 ? "" : snapshot.wallet.subscriptionPeriodEnd === void 0 ? t(" \xB7 \u989D\u5EA6\u7528\u5C3D\u540E\u6309\u91CF\u4ED8\u8D39") : t(" \xB7 \u5468\u671F\u81F3 {date}", { date: new Date(snapshot.wallet.subscriptionPeriodEnd).toLocaleDateString() });
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    Card,
    {
      title: t("\u8BA2\u9605\u989D\u5EA6"),
      description: snapshot.error === void 0 ? void 0 : t("\u90E8\u5206\u6570\u636E\u7F3A\u5931\uFF1A{error}", { error: snapshot.error }),
      actions: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: QuotaCard_default.actions, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: QuotaCard_default.stamp, children: t("\u8BFB\u53D6\u4E8E {time}", { time: new Date(snapshot.asOf).toLocaleTimeString() }) }),
        onRefresh !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          Button,
          {
            onClick: onRefresh,
            disabled: refreshing === true,
            title: t("\u7ACB\u5373\u8BFB\u53D6\u4E00\u6B21\u989D\u5EA6\uFF08\u7EA6\u9700 2 \u79D2\uFF09"),
            children: refreshing === true ? t("\u8BFB\u53D6\u4E2D\u2026") : t("\u5237\u65B0")
          }
        )
      ] }),
      children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: QuotaCard_default.body, children: [
        snapshot.windows.map((window2) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(WindowRow, { window: window2, creditsPerUsd: snapshot.creditsPerUsd }, window2.durationSeconds)),
        snapshot.wallet !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: QuotaCard_default.wallet, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
            t("\u94B1\u5305\u4F59\u989D"),
            " ",
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: QuotaCard_default.walletValue, children: [
              "$",
              snapshot.wallet.balanceUsd
            ] }),
            period
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: QuotaCard_default.windowMeta, children: t("\u5E76\u53D1 10\uFF08\u6309 2026-10-19 \u5B98\u65B9\u53E3\u5F84\uFF09") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(PlanSpendComparison, { snapshot, ledgerCostUsd })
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
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: QuotaCard_default.spend, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: t("\u672C\u5468\u671F\u5DF2\u6263 {usd} \u7F8E\u5143\uFF08\u6309 {rate} credits = $1 \u6298\u7B97\uFF09", { usd: planSpent.toFixed(2), rate }) }),
    measured !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: t("\u7ECF\u672C\u63D2\u4EF6 {usd} \u7F8E\u5143\uFF08\u6309\u5382\u5546\u5355\u4EF7\u4F30\u7B97\uFF0C\u4E0D\u542B\u5B98\u65B9\u5BA2\u6237\u7AEF\u4E0E\u5176\u4ED6\u5DE5\u5177\uFF09", { usd: measured.toFixed(4) }) })
  ] });
}

// src/client/BillingCard.tsx
var import_react2 = require("react");

// css-module:src/client/BillingCard.module.css
var css3 = ".nWBkHq_block{border-radius:var(--ods-radius-md);border:1px solid var(--ods-glass-hairline);background:var(--ods-glass-inset-bg);flex-direction:column;gap:5px;padding:12px 14px;display:flex;box-shadow:inset 0 1px #fff3}.nWBkHq_divider{border-top:1px solid var(--ods-glass-hairline);margin-top:12px;padding-top:12px}.nWBkHq_allowance{letter-spacing:-.015em;font-variant-numeric:tabular-nums;color:var(--ods-text);font-size:14px;font-weight:650}.nWBkHq_note{color:var(--ods-text-3);font-variant-numeric:tabular-nums;font-size:11px;line-height:1.6}.nWBkHq_aligned{font-variant-numeric:tabular-nums;color:var(--ods-text-2);flex-direction:column;gap:2px;font-size:12px;display:flex}.nWBkHq_alignedAt{color:var(--ods-text-3);font-size:11px}.nWBkHq_disclosure{border:1px solid var(--ods-glass-hairline);border-radius:var(--ods-radius-pill);background:color-mix(in srgb, var(--ods-surface) 46%, transparent);color:var(--ods-text-2);font:inherit;text-align:left;cursor:pointer;align-items:center;gap:6px;padding:5px 12px;font-size:12px;font-weight:550;transition:background .16s,border-color .16s,color .16s;display:inline-flex;box-shadow:inset 0 1px #ffffff38}.nWBkHq_disclosure:hover{color:var(--ods-text);background:color-mix(in srgb, var(--ods-surface-2) 60%, transparent);border-color:var(--ods-glass-border)}.nWBkHq_chevron{width:12px;color:var(--ods-text-3);font-size:10px}.nWBkHq_cost{border-radius:var(--ods-radius-sm);border:1px solid var(--ods-glass-hairline);background:color-mix(in srgb, var(--ods-surface) 40%, transparent);font-variant-numeric:tabular-nums;color:var(--ods-text-2);flex-direction:column;gap:4px;margin-top:8px;padding:10px 12px;font-size:12px;display:flex}";
var id3 = "src/client/BillingCard.module.css";
var attr3 = "data-plugin-css";
if (typeof document !== "undefined" && document.querySelector("style[" + attr3 + '="' + id3 + '"]') === null) {
  const tag = document.createElement("style");
  tag.setAttribute("data-plugin", "dsh-opendesign-go");
  tag.setAttribute(attr3, id3);
  tag.textContent = css3;
  (document.head || document.documentElement).appendChild(tag);
}
var BillingCard_default = { "aligned": "nWBkHq_aligned", "alignedAt": "nWBkHq_alignedAt", "allowance": "nWBkHq_allowance", "block": "nWBkHq_block", "chevron": "nWBkHq_chevron", "cost": "nWBkHq_cost", "disclosure": "nWBkHq_disclosure", "divider": "nWBkHq_divider", "note": "nWBkHq_note" };

// src/client/BillingCard.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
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
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Card, { title: t("\u5957\u9910\u5BF9\u8D26"), children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: BillingCard_default.note, children: t("\u5C1A\u672A\u8BFB\u53D6\u989D\u5EA6\uFF0C\u65E0\u6CD5\u5BF9\u8D26\u3002") }) });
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
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
    Card,
    {
      title: t("\u5957\u9910\u5BF9\u8D26"),
      description: t("\u5B98\u65B9\u5BA3\u4F20\u989D\u5EA6\u4E0E\u63D2\u4EF6\u5B9E\u6D4B\u6210\u672C\u5206\u5F00\u5217\uFF0C\u4E8C\u8005\u53E3\u5F84\u4E0D\u540C\u3002"),
      children: [
        plan !== void 0 && monthly !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: BillingCard_default.block, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: BillingCard_default.allowance, children: [
            t("\u6708\u603B\u989D\u5EA6 {spent} / {cap}", { spent: usd(monthlySpent), cap: usd(plan.monthlyCapUsd) }),
            percent !== void 0 && t("\uFF08{percent}%\uFF09", { percent })
          ] }),
          projected !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: BillingCard_default.note, children: [
            t("\u6309\u5F53\u524D\u901F\u7387\u5916\u63A8\uFF0C\u6574\u6708\u7EA6 {usd}", { usd: usd(projected) }),
            plan.monthlyCapUsd > 0 && t("\uFF08\u76F8\u5F53\u4E8E\u6708\u989D\u5EA6\u7684 {percent}%\uFF09", { percent: Math.round(projected / plan.monthlyCapUsd * 100) }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { style: { opacity: 0.85 }, children: [
              " ",
              t("\u2014 \u5916\u63A8\u503C\uFF0C\u4EC5\u4F5C\u53C2\u8003")
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: BillingCard_default.note, children: t("\u6708\u603B\u989D\u5EA6\u53D6\u5B98\u65B9\u9875\u7684\u5BA3\u4F20\u503C\uFF1B\u7A97\u53E3\u8BFB\u6570\u6309 10,000 credits/\u7F8E\u5143\u6298\u7B97\uFF0C\u4E24\u8005\u76F8\u5DEE\u7EA6 3.7 \u500D\uFF0C\u53E3\u5F84\u4EE5\u7A97\u53E3\u4E3A\u51C6\uFF08\u89C1 docs/quota.md\uFF09") })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: BillingCard_default.divider, children: baseline === void 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Button,
          {
            disabled: onAlign === void 0 || !editable,
            onClick: onAlign === void 0 ? void 0 : () => onAlign(),
            children: t("\u5BF9\u9F50\u5F53\u524D\u5468\u671F")
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(AlignmentSummary, { baseline, monthly, snapshot, measuredUsd }) }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: BillingCard_default.divider, children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: BillingCard_default.disclosure, onClick: () => setCostOpen((open) => !open), "aria-expanded": costOpen, children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: BillingCard_default.chevron, children: costOpen ? "\u25BE" : "\u25B8" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: t("\u7B49\u4EF7 API \u6210\u672C\uFF08\u4EC5\u4F9B\u53C2\u8003\uFF09") })
          ] }),
          costOpen && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: BillingCard_default.cost, children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: t("\u5B9E\u6D4B {value}", { value: measuredUsd === void 0 ? t("\u6682\u65E0\u6570\u636E") : `$${measuredUsd.toFixed(4)}` }) }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: BillingCard_default.note, children: t("\u6309\u5404\u5382\u5546\u516C\u5F00\u5355\u4EF7\u4F30\u7B97\uFF1B\u5957\u9910\u6309 credits \u8BA1\u8D39\u4E14\u7F13\u5B58\u8F93\u5165\u5360\u6BD4\u4E0D\u540C\uFF0C\u6B64\u503C\u4EC5\u4F9B\u53C2\u8003\uFF0C\u4E0D\u4EE3\u8868\u8D26\u5355\u3002") })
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
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: BillingCard_default.aligned, children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: BillingCard_default.alignedAt, children: t("\u81EA {at} \u8D77\u7684\u589E\u91CF", { at: alignedAtText(baseline.at) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
      t("\u5957\u9910 {plan} \xB7 \u5B9E\u6D4B {measured}", { plan: usd(planUsd), measured: usd(measuredDelta) }),
      ratio !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: BillingCard_default.alignedAt, children: t(" \xB7 \u6BD4\u503C {ratio}", { ratio: ratio.toFixed(1) }) })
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
      text: t("\u63D2\u4EF6\u6761\u76EE\u53EF\u80FD\u6CA1\u6709\u5B8C\u6574\u6CE8\u518C\uFF1Aprofile \u7684 dsh.profile.bundles \u7F3A\u5C11 dsh-opendesign-go\uFF0C\u5378\u8F7D\u540E\u91CD\u88C5\u4E00\u6B21")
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
var css4 = ".i1mdTW_table{font-variant-numeric:tabular-nums;grid-template-columns:minmax(0,1fr) auto auto auto;gap:0;font-size:12px;display:grid}.i1mdTW_headCell{letter-spacing:.05em;text-transform:uppercase;color:var(--ods-text-3);border-bottom:1px solid var(--ods-glass-hairline);padding:0 0 8px;font-size:10.5px;font-weight:650}.i1mdTW_cell{border-bottom:1px solid var(--ods-glass-hairline);color:var(--ods-text-2);padding:9px 0}.i1mdTW_headCell:not(:last-child),.i1mdTW_cell:not(:last-child){padding-right:14px}.i1mdTW_model{text-overflow:ellipsis;white-space:nowrap;color:var(--ods-text);font-weight:600;overflow:hidden}.i1mdTW_num{text-align:right}.i1mdTW_recovered{border-radius:var(--ods-radius-sm);border:1px solid var(--ods-glass-hairline);background:color-mix(in srgb, var(--ods-surface) 42%, transparent);color:var(--ods-text-3);flex-direction:column;gap:2px;padding:10px 12px;font-size:11px;line-height:1.6;display:flex}.i1mdTW_foot{color:var(--ods-text-3);margin:12px 0 0;font-size:11px;line-height:1.6}";
var id4 = "src/client/UsageCard.module.css";
var attr4 = "data-plugin-css";
if (typeof document !== "undefined" && document.querySelector("style[" + attr4 + '="' + id4 + '"]') === null) {
  const tag = document.createElement("style");
  tag.setAttribute("data-plugin", "dsh-opendesign-go");
  tag.setAttribute(attr4, id4);
  tag.textContent = css4;
  (document.head || document.documentElement).appendChild(tag);
}
var UsageCard_default = { "cell": "i1mdTW_cell", "foot": "i1mdTW_foot", "headCell": "i1mdTW_headCell", "model": "i1mdTW_model", "num": "i1mdTW_num", "recovered": "i1mdTW_recovered", "table": "i1mdTW_table" };

// src/client/UsageCard.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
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
    return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
      Card,
      {
        title: t("\u672C\u5730\u7528\u91CF"),
        description: t("\u8FD8\u6CA1\u6709\u901A\u8FC7\u672C\u63D2\u4EF6\u53D1\u51FA\u7684\u8BF7\u6C42\u3002\u8FD9\u91CC\u53EA\u7EDF\u8BA1\u7ECF\u672C\u63D2\u4EF6\u8DEF\u7531\u7684\u8C03\u7528\uFF0C\u5176\u4ED6 provider \u4E0E OpenDesign \u5B98\u65B9\u5BA2\u6237\u7AEF\u7684\u7528\u91CF\u4E0D\u8BA1\u5165\u3002")
      }
    );
  }
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
    Card,
    {
      title: t("\u672C\u5730\u7528\u91CF \xB7 \u8FD1 30 \u5929"),
      description: report.unpricedCalls > 0 ? t("\u672C\u6B21\u6709 {count} \u6B21\u8BF7\u6C42\u672A\u8BA1\u5165\u91D1\u989D\u3002", { count: report.unpricedCalls }) : void 0,
      actions: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: UsageCard_default.headCell, children: t("{count} \u6B21\u8BF7\u6C42 \xB7 \u4F30\u7B97 {cost}", { count: report.calls, cost: money(report.costUsd) }) }),
      children: [
        report.recovered !== void 0 && report.recovered.calls > 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: UsageCard_default.recovered, children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: t("\u53E6\u6709 {count} \u6B21\u5386\u53F2\u8C03\u7528\uFF08{cost}\uFF09\u672A\u7ECF\u8FC7\u672C\u63D2\u4EF6\uFF0C\u4ECE\u4F1A\u8BDD\u65E5\u5FD7\u8865\u7B97\u3002", { count: report.recovered.calls, cost: money(report.recovered.costUsd) }) }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: t("\u8FD9\u4E9B\u662F\u63D2\u4EF6\u505A\u51FA\u6765\u4E4B\u524D\uFF0C\u7528 DSH \u81EA\u5B9A\u4E49\u6A21\u578B\u76F4\u8FDE OpenDesign \u7684\u6D88\u8017\uFF1B\u7F13\u5B58\u8BFB {k}k token \u5DF2\u8BA1\u5165\u3002", { k: Math.round(report.recovered.cacheReadTokens / 1e3) }) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: UsageCard_default.table, children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: UsageCard_default.headCell, children: t("\u6A21\u578B") }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: cx(UsageCard_default.headCell, UsageCard_default.num), children: t("\u8F93\u5165 / \u8F93\u51FA") }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: cx(UsageCard_default.headCell, UsageCard_default.num), children: t("\u8BF7\u6C42") }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: cx(UsageCard_default.headCell, UsageCard_default.num), children: t("\u4F30\u7B97") }),
          report.models.map((row) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { style: { display: "contents" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: cx(UsageCard_default.cell, UsageCard_default.model), title: row.model, children: row.model }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: cx(UsageCard_default.cell, UsageCard_default.num), children: [
              tokens(row.inputTokens),
              " / ",
              tokens(row.outputTokens)
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: cx(UsageCard_default.cell, UsageCard_default.num), children: row.calls }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: cx(UsageCard_default.cell, UsageCard_default.num), children: row.unpricedCalls === row.calls ? t("\u672A\u5B9A\u4EF7") : money(row.costUsd) })
          ] }, row.model))
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("p", { className: UsageCard_default.foot, children: [
          t("\u91D1\u989D\u6309\u5B98\u65B9\u516C\u5F00\u4EF7\u76EE\u8868\u7684"),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("b", { children: t("\u57FA\u7840\u6863") }),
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
var css5 = "._2EIiaa_accounts{flex-direction:column;gap:10px;display:flex}._2EIiaa_account{border:1px solid var(--ods-glass-hairline);border-radius:var(--ods-radius-md);background:var(--ods-glass-inset-bg);flex-direction:column;gap:10px;padding:12px 14px;transition:border-color .2s,background .2s,box-shadow .2s;display:flex;position:relative;box-shadow:inset 0 1px #fff3}._2EIiaa_account:hover{border-color:var(--ods-glass-border);background:color-mix(in srgb, var(--ods-surface-2) 62%, transparent)}._2EIiaa_accountActive{border-color:color-mix(in srgb, var(--ods-accent) 45%, transparent);background:linear-gradient(125deg, color-mix(in srgb, var(--ods-accent) 15%, transparent) 0%, color-mix(in srgb, var(--ods-accent) 4%, transparent) 70%);box-shadow:0 0 0 1px color-mix(in srgb, var(--ods-accent) 18%, transparent), 0 14px 30px -22px color-mix(in srgb, var(--ods-accent) 75%, transparent), inset 0 1px 0 #ffffff47}._2EIiaa_accountTop{justify-content:space-between;align-items:center;gap:12px;display:flex}._2EIiaa_accountMain{align-items:center;gap:8px;min-width:0;display:flex}._2EIiaa_accountText{flex-direction:column;gap:1px;min-width:0;display:flex}._2EIiaa_accountName{letter-spacing:-.01em;color:var(--ods-text);text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:600;overflow:hidden}._2EIiaa_accountEnv{color:var(--ods-text-3);font-variant-numeric:tabular-nums;text-overflow:ellipsis;white-space:nowrap;font-size:11px;overflow:hidden}._2EIiaa_accountActions{flex-wrap:wrap;flex-shrink:0;justify-content:flex-end;gap:6px;display:flex}._2EIiaa_form{border-radius:var(--ods-radius-md);border:1px solid var(--ods-glass-hairline);background:color-mix(in srgb, var(--ods-surface) 40%, transparent);flex-direction:column;gap:12px;padding:14px;display:flex;box-shadow:inset 0 1px #ffffff2e}._2EIiaa_formActions{flex-wrap:wrap;gap:8px;display:flex}._2EIiaa_error{color:var(--ods-stop);margin:0;font-size:12px}._2EIiaa_notice{color:var(--ods-text-2);margin:0;font-size:12px}._2EIiaa_cap{color:var(--ods-text-3);margin:0;font-size:11px}";
var id5 = "src/client/AccountsCard.module.css";
var attr5 = "data-plugin-css";
if (typeof document !== "undefined" && document.querySelector("style[" + attr5 + '="' + id5 + '"]') === null) {
  const tag = document.createElement("style");
  tag.setAttribute("data-plugin", "dsh-opendesign-go");
  tag.setAttribute(attr5, id5);
  tag.textContent = css5;
  (document.head || document.documentElement).appendChild(tag);
}
var AccountsCard_default = { "account": "_2EIiaa_account", "accountActions": "_2EIiaa_accountActions", "accountActive": "_2EIiaa_accountActive", "accountEnv": "_2EIiaa_accountEnv", "accountMain": "_2EIiaa_accountMain", "accountName": "_2EIiaa_accountName", "accountText": "_2EIiaa_accountText", "accountTop": "_2EIiaa_accountTop", "accounts": "_2EIiaa_accounts", "cap": "_2EIiaa_cap", "error": "_2EIiaa_error", "form": "_2EIiaa_form", "formActions": "_2EIiaa_formActions", "notice": "_2EIiaa_notice" };

// src/client/AccountsCard.tsx
var import_jsx_runtime5 = require("react/jsx-runtime");
function outcomeMessage(result) {
  if (result === "applied") return void 0;
  if (result === "rejected") return t("\u5BBF\u4E3B\u62D2\u7EDD\u4E86\u8FD9\u6B21\u4FEE\u6539\uFF0C\u8BF7\u68C0\u67E5\u586B\u5199\u5185\u5BB9");
  return t("\u672A\u80FD\u786E\u8BA4\u5199\u5165\u7ED3\u679C\uFF1A\u901A\u9053\u53EF\u80FD\u672A\u5C31\u7EEA\uFF0C\u8BF7\u5237\u65B0\u540E\u6838\u5BF9\u8D26\u53F7\u5217\u8868");
}
function AccountsCard({ form, config, editable, execute, channelState }) {
  useUiLocale();
  const [adding, setAdding] = (0, import_react3.useState)(false);
  const [replacing, setReplacing] = (0, import_react3.useState)(void 0);
  const [draftName, setDraftName] = (0, import_react3.useState)("");
  const [draftKey, setDraftKey] = (0, import_react3.useState)("");
  const [draftWorkspace, setDraftWorkspace] = (0, import_react3.useState)("");
  const [busy, setBusy] = (0, import_react3.useState)(false);
  const [error, setError] = (0, import_react3.useState)(void 0);
  const [notice, setNotice] = (0, import_react3.useState)(void 0);
  const accounts = accountsOf({
    apiKeyEnv: config?.apiKeyEnv ?? "",
    accounts: config?.accounts ?? null
  });
  const atCap = accounts.length >= MAX_ACCOUNTS;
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
      setError(result === "unknown" ? t("{message}\uFF08\u901A\u9053\u72B6\u6001\uFF1A{state}\uFF09", { message, state: channelState() }) : message);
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
  const remove = (ref) => {
    run({ kind: "remove", ref });
  };
  const select = (ref) => {
    run({ kind: "select", ref });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
    Card,
    {
      title: t("\u8D26\u53F7"),
      description: t("\u6BCF\u4E2A\u8D26\u53F7\u662F\u4E00\u4EFD\u72EC\u7ACB\u7684 OpenDesign \u8BA2\u9605\u3002\u540C\u4E00\u5DE5\u4F5C\u7A7A\u95F4\u5185\u7684\u591A\u4E2A Key \u5171\u4EAB\u540C\u4E00\u4EFD\u989D\u5EA6\uFF0C\u56E0\u6B64\u591A\u8D26\u53F7\u7684\u610F\u4E49\u662F\u300C\u591A\u4E70\u51E0\u4EFD Go\u300D\uFF0C\u800C\u4E0D\u662F\u300C\u4E00\u4E2A\u8BA2\u9605\u62C6\u6210\u51E0\u628A\u94A5\u5319\u300D\u3002"),
      actions: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: AccountsCard_default.accountEnv, children: t("{count} \u4E2A \xB7 \u5F53\u524D {name}", { count: accounts.length, name: accounts[0]?.name || accounts[0]?.apiKeyEnv || t("\u672A\u914D\u7F6E") }) }),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: AccountsCard_default.accounts, children: accounts.map((account, index) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: cx(AccountsCard_default.account, index === 0 && AccountsCard_default.accountActive), children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: AccountsCard_default.accountTop, children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: AccountsCard_default.accountMain, children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: AccountsCard_default.accountText, children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: AccountsCard_default.accountName, children: account.name || account.apiKeyEnv }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: AccountsCard_default.accountEnv, children: account.apiKeyEnv })
              ] }),
              index === 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Badge, { tone: "ok", children: t("\u5F53\u524D") })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: AccountsCard_default.accountActions, children: [
              index !== 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { disabled: !editable || busy, onClick: () => {
                select(account.apiKeyEnv);
              }, children: t("\u8BBE\u4E3A\u5F53\u524D") }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                Button,
                {
                  disabled: !editable || busy,
                  onClick: () => {
                    setReplacing(replacing === account.apiKeyEnv ? void 0 : account.apiKeyEnv);
                    setDraftKey("");
                    setError(void 0);
                  },
                  children: replacing === account.apiKeyEnv ? t("\u53D6\u6D88") : t("\u66F4\u6362 Key")
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { variant: "danger", disabled: !editable || busy, onClick: () => {
                remove(account.apiKeyEnv);
              }, children: t("\u79FB\u9664") })
            ] })
          ] }),
          replacing === account.apiKeyEnv && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: AccountsCard_default.form, children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Field, { label: t("\u65B0\u7684 API Key"), children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Input, { type: "password", value: draftKey, onChange: setDraftKey, placeholder: "sk-..." }) }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: AccountsCard_default.formActions, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { variant: "primary", disabled: busy, onClick: () => {
              replaceKey(account.apiKeyEnv);
            }, children: t("\u4FDD\u5B58 Key") }) })
          ] })
        ] }, account.id)) }),
        adding ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: AccountsCard_default.form, children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Field, { label: t("\u8D26\u53F7\u540D\u79F0"), children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Input, { value: draftName, onChange: setDraftName, placeholder: t("\u4F8B\u5982\uFF1A\u4E3B\u8D26\u53F7") }) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Field, { label: "API Key", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Input, { type: "password", value: draftKey, onChange: setDraftKey, placeholder: "sk-..." }) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Field, { label: t("\u5DE5\u4F5C\u7A7A\u95F4 ID\uFF08\u53EF\u9009\uFF0C\u4EC5\u7528\u4E8E\u4EE5\u540E\u8BFB\u53D6\u989D\u5EA6\uFF09"), children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Input, { value: draftWorkspace, onChange: setDraftWorkspace, placeholder: "workspaceId" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: AccountsCard_default.cap, children: t("Key \u7531\u5BBF\u4E3B\u51ED\u636E\u670D\u52A1\u4FDD\u5B58\uFF0C\u9875\u9762\u4E0D\u4F1A\u56DE\u663E\u5DF2\u4FDD\u5B58\u7684\u5BC6\u94A5\uFF1B\u5F15\u7528\u540D\u7531\u63D2\u4EF6\u81EA\u52A8\u5206\u914D\u3002") }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: AccountsCard_default.formActions, children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { variant: "primary", disabled: busy, onClick: add, children: busy ? t("\u4FDD\u5B58\u4E2D\u2026") : t("\u786E\u8BA4") }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { onClick: () => {
              setAdding(false);
              setDraftKey("");
              setError(void 0);
            }, children: t("\u53D6\u6D88") })
          ] })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { disabled: !editable || atCap, onClick: () => {
            setAdding(true);
            setNotice(void 0);
          }, children: t("\u6DFB\u52A0\u8D26\u53F7") }),
          atCap && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: AccountsCard_default.cap, children: t("\u5DF2\u8FBE {max} \u4E2A\u8D26\u53F7\u4E0A\u9650", { max: MAX_ACCOUNTS }) })
        ] }),
        error !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: AccountsCard_default.error, children: error }),
        notice !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: AccountsCard_default.notice, children: notice })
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

// css-module:src/client/ModelsCard.module.css
var css6 = "._3Z8f7a_list{flex-direction:column;gap:4px;display:flex}._3Z8f7a_model{border-radius:var(--ods-radius-sm);border:1px solid #0000;flex-direction:column;gap:6px;padding:11px 12px;transition:background .18s,border-color .18s;display:flex}._3Z8f7a_model:hover{background:color-mix(in srgb, var(--ods-surface-2) 52%, transparent);border-color:var(--ods-glass-hairline)}._3Z8f7a_modelTop{justify-content:space-between;align-items:flex-start;gap:12px;display:flex}._3Z8f7a_modelMain{align-items:flex-start;gap:10px;min-width:0;display:flex}._3Z8f7a_modelText{flex-direction:column;gap:1px;min-width:0;display:flex}._3Z8f7a_modelName{letter-spacing:-.01em;color:var(--ods-text);font-size:13px;font-weight:600}._3Z8f7a_modelOff ._3Z8f7a_modelName{color:var(--ods-text-3)}._3Z8f7a_modelId{color:var(--ods-text-3);font-variant-numeric:tabular-nums;font-size:11px}._3Z8f7a_modelSide{flex-wrap:wrap;flex-shrink:0;justify-content:flex-end;align-items:center;gap:10px;display:flex}._3Z8f7a_modelMeta{border-radius:var(--ods-radius-pill);border:1px solid var(--ods-glass-hairline);background:color-mix(in srgb, var(--ods-surface) 45%, transparent);color:var(--ods-text-2);font-variant-numeric:tabular-nums;flex-wrap:wrap;align-items:center;gap:4px;padding:4px 10px;font-size:11px;display:inline-flex;box-shadow:inset 0 1px #ffffff2e}._3Z8f7a_edited{color:var(--ods-warn);font-weight:600}._3Z8f7a_editor{border-radius:var(--ods-radius-sm);border:1px solid var(--ods-glass-hairline);background:color-mix(in srgb, var(--ods-surface) 42%, transparent);flex-direction:column;gap:10px;margin:2px 0;padding:12px 14px;display:flex;box-shadow:inset 0 1px #ffffff2e}._3Z8f7a_editorRow{grid-template-columns:1fr 1fr;gap:10px;display:grid}._3Z8f7a_editorFoot{flex-wrap:wrap;align-items:center;gap:10px;display:flex}._3Z8f7a_cap{color:var(--ods-text-3);font-size:11px}._3Z8f7a_error{color:var(--ods-stop);margin:0;font-size:12px}._3Z8f7a_notice{color:var(--ods-text-2);margin:0;font-size:12px}._3Z8f7a_generic{border-radius:var(--ods-radius-pill);border:1px solid color-mix(in srgb, var(--ods-warn) 50%, transparent);background:color-mix(in srgb, var(--ods-warn) 12%, transparent);color:var(--ods-warn);white-space:nowrap;padding:1px 7px;font-size:11px}._3Z8f7a_hint{color:var(--ods-text-3);margin:4px 0 0;font-size:11px;line-height:1.6}";
var id6 = "src/client/ModelsCard.module.css";
var attr6 = "data-plugin-css";
if (typeof document !== "undefined" && document.querySelector("style[" + attr6 + '="' + id6 + '"]') === null) {
  const tag = document.createElement("style");
  tag.setAttribute("data-plugin", "dsh-opendesign-go");
  tag.setAttribute(attr6, id6);
  tag.textContent = css6;
  (document.head || document.documentElement).appendChild(tag);
}
var ModelsCard_default = { "cap": "_3Z8f7a_cap", "edited": "_3Z8f7a_edited", "editor": "_3Z8f7a_editor", "editorFoot": "_3Z8f7a_editorFoot", "editorRow": "_3Z8f7a_editorRow", "error": "_3Z8f7a_error", "generic": "_3Z8f7a_generic", "hint": "_3Z8f7a_hint", "list": "_3Z8f7a_list", "model": "_3Z8f7a_model", "modelId": "_3Z8f7a_modelId", "modelMain": "_3Z8f7a_modelMain", "modelMeta": "_3Z8f7a_modelMeta", "modelName": "_3Z8f7a_modelName", "modelOff": "_3Z8f7a_modelOff", "modelSide": "_3Z8f7a_modelSide", "modelText": "_3Z8f7a_modelText", "modelTop": "_3Z8f7a_modelTop", "notice": "_3Z8f7a_notice" };

// src/client/ModelsCard.tsx
var import_jsx_runtime6 = require("react/jsx-runtime");
function tokens2(value) {
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `${Math.round(value / 1e3)}k`;
  return String(value);
}
function ModelsCard({ form, config, editable }) {
  useUiLocale();
  const overrides = (0, import_react4.useMemo)(
    () => parseModelParams(config?.modelParamsJson),
    [config?.modelParamsJson]
  );
  const catalog = (0, import_react4.useMemo)(() => parseCatalog(config?.catalogJson), [config?.catalogJson]);
  const rows = (0, import_react4.useMemo)(() => catalogRowsOf(catalog), [catalog]);
  const stored = (0, import_react4.useMemo)(() => parseEnabledModels(config?.enabledModelsJson), [config?.enabledModelsJson]);
  const [pending, setPending] = (0, import_react4.useState)(void 0);
  const enabled = pending ?? stored;
  const [editing, setEditing] = (0, import_react4.useState)(void 0);
  const [draftContext, setDraftContext] = (0, import_react4.useState)("");
  const [draftMax, setDraftMax] = (0, import_react4.useState)("");
  const [error, setError] = (0, import_react4.useState)(void 0);
  const [notice, setNotice] = (0, import_react4.useState)(void 0);
  const toggle = (model) => {
    setError(void 0);
    setNotice(void 0);
    const current = enabled.length === 0 ? rows.map((row) => row.id) : [...enabled];
    const next = current.includes(model) ? current.filter((id10) => id10 !== model) : [...current, model];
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
    const next = { ...overrides };
    if (entry.contextWindow === void 0 && entry.maxTokens === void 0) delete next[model];
    else next[model] = entry;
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
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
    Card,
    {
      title: t("\u53EF\u7528\u6A21\u578B"),
      actions: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: ModelsCard_default.cap, children: t("{count} \u4E2A", { count: rows.length }) }),
      description: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: t("\u5173\u95ED\u540E\u8BE5\u6A21\u578B\u4E0D\u518D\u51FA\u73B0\u5728\u4F1A\u8BDD\u7684\u6A21\u578B\u9009\u62E9\u5668\u91CC\uFF0C\u4F46\u4ECD\u53EF\u7528 API \u76F4\u63A5\u8C03\u7528\u3002\u53C2\u6570\u9ED8\u8BA4\u503C\u53D6\u81EA\u5404\u5382\u5546\u516C\u5E03\u7684\u6A21\u578B\u89C4\u683C\uFF0C\u7559\u7A7A\u5373\u6CBF\u7528\u3002") }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: t("\u53EF\u7528\u8F93\u5165 = \u4E0A\u4E0B\u6587 \u2212 min(\u8F93\u51FA\u4E0A\u9650, \u4E0A\u4E0B\u6587/4)\u3002\u7F51\u5173\u6309\u300C\u8F93\u5165 + max_tokens \u2264 \u4E0A\u4E0B\u6587\u300D\u5224\u8D85\u9650\uFF0C\u800C\u4F1A\u8BDD\u754C\u9762\u53EA\u91CF\u8F93\u5165\uFF0C\u628A\u8FD9\u4E2A\u5DEE\u989D\u7B97\u8FDB\u53BB\u624D\u4E0D\u4F1A\u5728\u957F\u5BF9\u8BDD\u91CC\u7A81\u7136\u88AB\u62D2\u3002") })
      ] }),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: ModelsCard_default.list, children: rows.map((model) => {
          const base = MODEL_DEFAULTS[model.id];
          const undocumented = base === void 0;
          const effective = base ?? GENERIC_DEFAULTS;
          const override = overrides[model.id];
          const context = override?.contextWindow ?? effective.contextWindow;
          const max = override?.maxTokens ?? effective.maxTokens;
          const isEditing = editing === model.id;
          const on = isModelEnabled(model.id, enabled);
          return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: cx(ModelsCard_default.model, !on && ModelsCard_default.modelOff), children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: ModelsCard_default.modelTop, children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: ModelsCard_default.modelMain, children: [
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Switch, { checked: on, disabled: !editable, onChange: () => {
                  toggle(model.id);
                }, label: on ? t("\u5728\u6A21\u578B\u5217\u8868\u4E2D\u505C\u7528 {model}", { model: model.name }) : t("\u5728\u6A21\u578B\u5217\u8868\u4E2D\u542F\u7528 {model}", { model: model.name }) }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: ModelsCard_default.modelText, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: ModelsCard_default.modelName, children: model.name }),
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: ModelsCard_default.modelId, children: model.id })
                ] })
              ] }),
              model.imageGeneration !== true && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: ModelsCard_default.modelSide, children: [
                /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: ModelsCard_default.modelMeta, children: [
                  t("\u4E0A\u4E0B\u6587 {value}", { value: context === void 0 ? t("\u672A\u77E5") : tokens2(context) }),
                  context !== void 0 && max !== void 0 ? t("\uFF08\u53EF\u7528\u8F93\u5165 {value}\uFF09", { value: tokens2(usableInputTokens(context, max)) }) : "",
                  " \xB7 ",
                  t("\u8F93\u51FA {value}", { value: max === void 0 ? t("\u672A\u77E5") : tokens2(max) }),
                  override !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: ModelsCard_default.edited, children: t("\uFF08\u5DF2\u6539\uFF09") }),
                  undocumented && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: ModelsCard_default.generic, children: t("\u53C2\u6570\u672A\u6536\u5F55") })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                  Button,
                  {
                    disabled: !editable,
                    onClick: () => {
                      if (isEditing) {
                        setEditing(void 0);
                        return;
                      }
                      setDraftContext(String(override?.contextWindow ?? effective.contextWindow));
                      setDraftMax(String(override?.maxTokens ?? effective.maxTokens));
                      setError(void 0);
                      setNotice(void 0);
                      setEditing(model.id);
                    },
                    children: isEditing ? t("\u53D6\u6D88") : t("\u6539\u53C2\u6570")
                  }
                )
              ] })
            ] }),
            model.imageGeneration !== true && undocumented && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: ModelsCard_default.hint, children: t("\u63D2\u4EF6\u672A\u6536\u5F55\u8BE5\u6A21\u578B\u7684\u5B98\u65B9\u89C4\u683C\uFF0C\u4E0A\u9762\u662F\u901A\u7528\u9ED8\u8BA4\u503C\uFF08\u4E0A\u4E0B\u6587 1M\u3001\u8F93\u51FA 128K\u3001\u5168\u90E8\u601D\u8003\u6863\u4F4D\uFF09\u3002\u8BF7\u6309\u5382\u5546\u6587\u6863\u6838\u5BF9\u540E\u70B9\u300C\u6539\u53C2\u6570\u300D\u4FEE\u6539\uFF1B\u6539\u8FC7\u7684\u503C\u4E0D\u518D\u663E\u793A\u6B64\u63D0\u793A\u3002") }),
            model.imageGeneration !== true && isEditing && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: ModelsCard_default.editor, children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: ModelsCard_default.editorRow, children: [
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Field, { label: t("\u4E0A\u4E0B\u6587\u7A97\u53E3"), children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                  Input,
                  {
                    type: "number",
                    value: draftContext,
                    placeholder: String(effective.contextWindow),
                    onChange: setDraftContext
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Field, { label: t("\u8F93\u51FA\u4E0A\u9650 max_tokens"), children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                  Input,
                  {
                    type: "number",
                    value: draftMax,
                    placeholder: String(effective.maxTokens),
                    onChange: setDraftMax
                  }
                ) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: ModelsCard_default.editorFoot, children: [
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Button, { variant: "primary", onClick: () => {
                  save(model.id);
                }, children: t("\u4FDD\u5B58") }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: ModelsCard_default.cap, children: t("\u4E24\u9879\u90FD\u7559\u7A7A = \u6062\u590D\u5B98\u65B9\u503C") })
              ] })
            ] })
          ] }, model.id);
        }) }),
        error !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: ModelsCard_default.error, children: error }),
        notice !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: ModelsCard_default.notice, children: notice })
      ]
    }
  );
}

// css-module:src/client/ui/tokens.module.css
var css7 = ".r2wuVq_scope{--ods-surface:var(--dsw-alias-bg-layer-2,#fff);--ods-surface-2:var(--dsw-alias-bg-layer-3,#f1f3f6);--ods-surface-3:var(--dsw-alias-bg-layer-4,#e8ebef);--ods-sunken:var(--dsw-alias-bg-layer-1,#f6f7f9);--ods-border:var(--dsw-alias-border-l2,#0000001a);--ods-border-strong:var(--dsw-alias-border-l4,#0003);--ods-text:var(--dsw-alias-label-primary,#1f2328);--ods-text-2:var(--dsw-alias-label-secondary,#6e7781);--ods-text-3:var(--dsw-alias-label-tertiary,#98a1ab);--ods-accent:var(--dsw-alias-brand-primary,#4f6bed);--ods-on-accent:var(--dsw-alias-label-primary-inverted,#fff);--ods-hover:var(--dsw-alias-interactive-bg-hover,#8080801a);--ods-ok:var(--dsw-alias-state-success-primary,#1a7f37);--ods-warn:var(--dsw-alias-state-warn-primary,#9a6700);--ods-stop:var(--dsw-alias-state-error-primary,#cf222e);--ods-link:var(--dsw-alias-link,#0969da);--ods-radius:24px;--ods-radius-sm:12px;--ods-radius-md:16px;--ods-radius-pill:999px;--ods-glass-bg:linear-gradient(150deg, color-mix(in srgb, var(--ods-surface) 82%, transparent) 0%, color-mix(in srgb, var(--ods-surface-2) 60%, transparent) 100%);--ods-glass-bg-deep:linear-gradient(155deg, color-mix(in srgb, var(--ods-surface) 92%, transparent) 0%, color-mix(in srgb, var(--ods-surface-2) 82%, transparent) 100%);--ods-glass-inset-bg:color-mix(in srgb, var(--ods-surface-2) 46%, transparent);--ods-glass-border:color-mix(in srgb, var(--ods-text) 12%, transparent);--ods-glass-border-strong:color-mix(in srgb, var(--ods-text) 20%, transparent);--ods-glass-hairline:color-mix(in srgb, var(--ods-text) 8%, transparent);--ods-glass-specular:#ffffff8c;--ods-glass-specular-soft:#ffffff38;--ods-glass-blur:26px;--ods-glass-shadow:0 24px 60px -34px #0000008c, 0 2px 10px -4px #00000029;--ods-glass-shadow-hover:0 32px 74px -32px #0009, 0 4px 18px -6px #0003;--ods-glass-inset:inset 0 1px 0 #ffffff4d, inset 0 -1px 0 #0000000a;--ods-glass-inset-deep:inset 0 1px 1px #fff6, inset 0 -10px 22px -18px #00000029;--ods-accent-grad:linear-gradient(135deg, color-mix(in srgb, var(--ods-accent) 78%, #fff) 0%, var(--ods-accent) 52%, color-mix(in srgb, var(--ods-accent) 76%, #6c5ce7) 100%);--ods-accent-glow:0 10px 26px -10px color-mix(in srgb, var(--ods-accent) 72%, transparent);color:var(--ods-text);-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}";
var id7 = "src/client/ui/tokens.module.css";
var attr7 = "data-plugin-css";
if (typeof document !== "undefined" && document.querySelector("style[" + attr7 + '="' + id7 + '"]') === null) {
  const tag = document.createElement("style");
  tag.setAttribute("data-plugin", "dsh-opendesign-go");
  tag.setAttribute(attr7, id7);
  tag.textContent = css7;
  (document.head || document.documentElement).appendChild(tag);
}
var tokens_default = { "scope": "r2wuVq_scope" };

// css-module:src/client/Section.module.css
var css8 = '.YMi-ca_page{isolation:isolate;flex-direction:column;gap:18px;padding:6px 2px 32px;display:flex;position:relative}.YMi-ca_page:before,.YMi-ca_page:after{content:"";z-index:-1;pointer-events:none;filter:blur(70px);border-radius:50%;position:absolute}.YMi-ca_page:before{opacity:.38;background:radial-gradient(circle at 35% 35%,#6ea8ffb3,#0000 68%);width:440px;height:340px;top:-80px;left:-90px}.YMi-ca_page:after{opacity:.3;background:radial-gradient(circle,#a06bffad,#0000 68%);width:420px;height:380px;top:300px;right:-120px}.YMi-ca_header{background:linear-gradient(135deg, color-mix(in srgb, var(--ods-surface) 84%, transparent) 0%, color-mix(in srgb, var(--ods-surface-2) 58%, transparent) 100%);border:1px solid var(--ods-glass-border);box-shadow:var(--ods-glass-shadow), var(--ods-glass-inset);backdrop-filter:blur(28px)saturate(185%);border-radius:26px;flex-wrap:wrap;align-items:center;gap:16px;padding:20px 22px;display:flex;position:relative;overflow:hidden}.YMi-ca_header:before{content:"";opacity:.8;pointer-events:none;background:radial-gradient(120% 150% at 10% -10%,#ffffff57,#0000 48%);position:absolute;inset:0}.YMi-ca_header:after{content:"";filter:blur(8px);pointer-events:none;background:radial-gradient(circle at 35% 35%,#7fb6ff9e,#a06bff6b 46%,#0000 70%);border-radius:50%;width:260px;height:260px;position:absolute;top:-110px;right:-70px}.YMi-ca_brandMark{z-index:1;color:#fff;background:linear-gradient(140deg,#7fb6ff 0%,#6c8cff 42%,#a06bff 100%);border-radius:17px;flex:none;place-items:center;width:52px;height:52px;display:grid;position:relative;box-shadow:10px 14px 26px -10px #6070ffb3,inset 0 1px #ffffff8c,inset 0 -10px 16px -10px #00000040}.YMi-ca_brandMark svg{filter:drop-shadow(0 1px 2px #00000040);width:26px;height:26px;display:block}.YMi-ca_heroText{z-index:1;flex-direction:column;flex:240px;gap:4px;min-width:0;display:flex;position:relative}.YMi-ca_heroChips{z-index:1;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:8px;display:flex;position:relative}.YMi-ca_chip{border-radius:var(--ods-radius-pill);white-space:nowrap;color:var(--ods-text-2);background:color-mix(in srgb, var(--ods-surface) 52%, transparent);border:1px solid var(--ods-glass-border);backdrop-filter:blur(14px)saturate(160%);align-items:center;gap:7px;padding:5px 12px;font-size:11.5px;font-weight:600;line-height:1.5;display:inline-flex;box-shadow:inset 0 1px #ffffff4d,0 2px 8px -4px #0003}.YMi-ca_chipDot{background:var(--ods-text-3);width:7px;height:7px;box-shadow:0 0 0 3px color-mix(in srgb, var(--ods-text-3) 22%, transparent);border-radius:50%}.YMi-ca_chipOk .YMi-ca_chipDot{background:#34c759;box-shadow:0 0 0 3px #34c75938,0 0 10px #34c7598c}.YMi-ca_chipWarn .YMi-ca_chipDot{background:#ff9f0a;box-shadow:0 0 0 3px #ff9f0a38,0 0 10px #ff9f0a80}.YMi-ca_title{letter-spacing:-.035em;color:var(--ods-text);margin:0;font-size:26px;font-weight:700;line-height:1.1}.YMi-ca_subtitle{color:var(--ods-text-2);margin:0;font-size:13px;line-height:1.6}.YMi-ca_notice{border-radius:var(--ods-radius-md);backdrop-filter:blur(18px)saturate(160%);flex-direction:column;gap:6px;padding:14px 16px;font-size:12px;line-height:1.6;display:flex;box-shadow:inset 0 1px #ffffff38}.YMi-ca_noticeWarn{border:1px solid color-mix(in srgb, var(--ods-warn) 42%, transparent);background:color-mix(in srgb, var(--ods-warn) 10%, transparent)}.YMi-ca_noticeInfo{border:1px solid color-mix(in srgb, var(--ods-accent) 38%, transparent);background:color-mix(in srgb, var(--ods-accent) 9%, transparent)}.YMi-ca_noticeTitle{font-size:13px;font-weight:600}.YMi-ca_noticeList{color:var(--ods-text-2);margin:0;padding-left:18px;line-height:1.7}.YMi-ca_noticeFoot{color:var(--ods-text-3);font-size:11px}.YMi-ca_inlineActions{flex-wrap:wrap;align-items:center;gap:10px;display:flex}.YMi-ca_protocolPicker{border-radius:var(--ods-radius-pill);background:color-mix(in srgb, var(--ods-text) 8%, transparent);border:1px solid var(--ods-glass-hairline);gap:2px;padding:3px;display:inline-flex;box-shadow:inset 0 1px 2px #00000029}.YMi-ca_protocolPicker>*{box-shadow:none;background:0 0;border:1px solid #0000}.YMi-ca_routeLine{color:var(--ods-text-2);flex-wrap:wrap;align-items:center;gap:6px;margin:0;font-size:12px;line-height:1.6;display:flex}.YMi-ca_versionBar{border-radius:var(--ods-radius-md);border:1px solid var(--ods-glass-border);background:color-mix(in srgb, var(--ods-surface) 46%, transparent);backdrop-filter:blur(18px)saturate(160%);color:var(--ods-text-2);flex-wrap:wrap;align-items:center;gap:6px;padding:10px 16px;font-size:12px;line-height:1.6;display:flex;box-shadow:inset 0 1px #ffffff42,0 8px 22px -18px #0006}.YMi-ca_versionBarAlert{border-color:color-mix(in srgb, var(--ods-warn) 45%, transparent);background:color-mix(in srgb, var(--ods-warn) 10%, transparent)}.YMi-ca_versionBarQuiet{opacity:.85}.YMi-ca_versionNumber{font-variant-numeric:tabular-nums;color:var(--ods-text);font-weight:600}.YMi-ca_versionState{color:var(--ods-text);font-weight:650}.YMi-ca_versionActions{align-items:center;gap:8px;margin-left:4px;display:inline-flex}.YMi-ca_versionFoot{width:100%;color:var(--ods-text-3);font-size:11px}.YMi-ca_versionFootWarn{width:100%;color:var(--ods-warn);font-size:11px}.YMi-ca_footer{border-top:1px solid var(--ods-glass-hairline);color:var(--ods-text-3);flex-wrap:wrap;align-items:center;gap:10px;margin-top:6px;padding-top:18px;font-size:12px;display:flex}.YMi-ca_link{color:var(--ods-link);font-weight:550;text-decoration:none;transition:opacity .16s}.YMi-ca_link:hover{opacity:.75;text-decoration:underline}.YMi-ca_footerSep{opacity:.35}@media (width<=560px){.YMi-ca_header{padding:18px}.YMi-ca_heroChips{justify-content:flex-start;width:100%}}@media (prefers-reduced-motion:reduce){.YMi-ca_link{transition:none}}';
var id8 = "src/client/Section.module.css";
var attr8 = "data-plugin-css";
if (typeof document !== "undefined" && document.querySelector("style[" + attr8 + '="' + id8 + '"]') === null) {
  const tag = document.createElement("style");
  tag.setAttribute("data-plugin", "dsh-opendesign-go");
  tag.setAttribute(attr8, id8);
  tag.textContent = css8;
  (document.head || document.documentElement).appendChild(tag);
}
var Section_default = { "brandMark": "YMi-ca_brandMark", "chip": "YMi-ca_chip", "chipDot": "YMi-ca_chipDot", "chipOk": "YMi-ca_chipOk", "chipWarn": "YMi-ca_chipWarn", "footer": "YMi-ca_footer", "footerSep": "YMi-ca_footerSep", "header": "YMi-ca_header", "heroChips": "YMi-ca_heroChips", "heroText": "YMi-ca_heroText", "inlineActions": "YMi-ca_inlineActions", "link": "YMi-ca_link", "notice": "YMi-ca_notice", "noticeFoot": "YMi-ca_noticeFoot", "noticeInfo": "YMi-ca_noticeInfo", "noticeList": "YMi-ca_noticeList", "noticeTitle": "YMi-ca_noticeTitle", "noticeWarn": "YMi-ca_noticeWarn", "page": "YMi-ca_page", "protocolPicker": "YMi-ca_protocolPicker", "routeLine": "YMi-ca_routeLine", "subtitle": "YMi-ca_subtitle", "title": "YMi-ca_title", "versionActions": "YMi-ca_versionActions", "versionBar": "YMi-ca_versionBar", "versionBarAlert": "YMi-ca_versionBarAlert", "versionBarQuiet": "YMi-ca_versionBarQuiet", "versionFoot": "YMi-ca_versionFoot", "versionFootWarn": "YMi-ca_versionFootWarn", "versionNumber": "YMi-ca_versionNumber", "versionState": "YMi-ca_versionState" };

// src/client/Section.tsx
var import_jsx_runtime7 = require("react/jsx-runtime");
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
  const routeProblem = (0, import_react5.useMemo)(() => explainRouteProblem(routeState), [routeState]);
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
  const toggle = (next) => {
    void form.set("enabled", next).catch((error) => {
      console.error("llm-opendesign-go: could not save the enable switch", error);
    });
  };
  const pickProtocol = (next) => {
    void form.set("protocol", next).catch((error) => {
      console.error("llm-opendesign-go: could not save the protocol choice", error);
    });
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
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: cx(tokens_default.scope, Section_default.page), children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("header", { className: Section_default.header, children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: Section_default.brandMark, "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("path", { d: "M12 3.2 19 7.4v7.8l-7 4.6-7-4.6V7.4L12 3.2Z" }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("circle", { cx: "12", cy: "11.2", r: "3.1" }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("path", { d: "M12 8.1v6.2M8.9 11.2h6.2" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: Section_default.heroText, children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("h1", { className: Section_default.title, children: "OpenDesign Go" }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: Section_default.subtitle, children: t("\u9009\u62E9\u4F1A\u8BDD\u4E2D\u663E\u793A\u7684 OpenDesign Go \u6A21\u578B\uFF0C\u5E76\u8C03\u6574\u5176\u8BBE\u7F6E\u3002") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: Section_default.heroChips, children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: cx(Section_default.chip, routeState === void 0 ? void 0 : routeState.registered ? Section_default.chipOk : Section_default.chipWarn), children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: Section_default.chipDot, "aria-hidden": "true" }),
          routeState === void 0 ? t("\u672A\u77E5") : routeState.registered ? t("\u5DF2\u6CE8\u518C") : t("\u672A\u6CE8\u518C")
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: Section_default.chip, children: t("\u58F0\u660E\u6A21\u578B {count} \u4E2A", { count: modelCount.count }) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: cx(
      Section_default.versionBar,
      versionState === "outdated" && Section_default.versionBarAlert,
      versionState === "unknown" && Section_default.versionBarQuiet
    ), children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: Section_default.versionNumber, children: t("\u672C\u673A {version}", { version: versionLine.current }) }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: Section_default.footerSep, children: "\xB7" }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { children: [
        "GitHub ",
        versionLine.github === void 0 ? t("\u672A\u77E5") : `v${versionLine.github}`
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: Section_default.footerSep, children: "\xB7" }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { children: [
        "npm ",
        versionLine.npm ?? t("\u672A\u77E5")
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: Section_default.footerSep, children: "\xB7" }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: Section_default.versionState, children: versionState === "outdated" ? t("\u6709\u65B0\u7248\u672C") : versionState === "current" ? t("\u5DF2\u662F\u6700\u65B0") : t("\u65E0\u6CD5\u68C0\u67E5\u66F4\u65B0") }),
      versionState === "outdated" && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: Section_default.versionActions, children: [
        versionLine.aheadOf.includes("npm") && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          Button,
          {
            variant: "primary",
            disabled: updating !== void 0,
            onClick: () => {
              runUpdate("npm", updateFromNpm, versionLine.npm ?? versionLine.current);
            },
            children: updating === "npm" ? t("\u66F4\u65B0\u4E2D\u2026") : t("\u4E00\u952E\u66F4\u65B0")
          }
        ),
        versionLine.aheadOf.includes("github") && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          Button,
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
      outcome !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: Section_default.versionFoot, children: outcome.message }),
      versionLine.stale && versionLine.writtenBy !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: Section_default.versionFoot, children: t("\u5FEB\u7167\u7531 {by} \u5199\u5165\uFF0C\u8FDC\u7AEF\u6570\u5B57\u6682\u4E0D\u53EF\u7528", { by: versionLine.writtenBy }) }),
      checkedAgo !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: checkedStale ? Section_default.versionFootWarn : Section_default.versionFoot, children: t("\u4E0A\u6B21\u68C0\u67E5\uFF1A{ago}", { ago: checkedAgo }) }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: Section_default.versionFoot, children: t("\u66F4\u65B0\u901A\u9053\uFF1A{state}", { state: updateState() }) })
    ] }),
    snapshot.status === "loading" && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: Section_default.inlineActions, children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: Section_default.subtitle, children: t("\u6B63\u5728\u8BFB\u53D6\u914D\u7F6E\u2026") }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Button, { onClick: retry, children: t("\u91CD\u65B0\u52A0\u8F7D") })
    ] }),
    snapshot.status === "unavailable" && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: cx(Section_default.notice, Section_default.noticeWarn), children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: Section_default.noticeTitle, children: t("\u26A0 \u5BBF\u4E3B\u6CA1\u6709\u6CE8\u518C\u672C\u63D2\u4EF6\u7684\u914D\u7F6E\u9879") }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("ul", { className: Section_default.noticeList, children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("li", { children: [
          t("\u6700\u53EF\u80FD\u662F"),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("b", { children: t("\u63D2\u4EF6\u6CA1\u6709\u6FC0\u6D3B") }),
          t("\uFF1A\u914D\u7F6E\u503C\u4E0E\u5DF2\u88C5\u7248\u672C\u4E0D\u5339\u914D\u65F6\uFF0C\u5BBF\u4E3B\u4F1A\u62D2\u7EDD\u52A0\u8F7D\u6574\u6761\u914D\u7F6E\uFF0C\u5E76\u5728\u65E5\u5FD7\u7559\u4E0B "),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("code", { children: "ValidationError: invalid config" }),
          t("\u3002"),
          t("\u672C\u7248\u672C\u652F\u6301\u7684\u534F\u8BAE\u503C\u662F "),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("code", { children: PROTOCOL_IDS.join(" / ") }),
          t("\uFF0C\u53EF\u4E0E profile \u91CC\u7684 "),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("code", { children: "protocol" }),
          t(" \u6BD4\u5BF9\u3002")
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("li", { children: t("\u63D2\u4EF6\u521A\u88C5\u5B8C\u8FD8\u6CA1\u91CD\u542F\u684C\u9762\u7AEF\u2014\u2014\u5237\u65B0\u754C\u9762\u4E0D\u751F\u6548\u3002") }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("li", { children: [
          t("profile \u7684"),
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("code", { children: "dsh.profile.bundles" }),
          " ",
          t("\u7F3A\u5C11"),
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("code", { children: "dsh-opendesign-go" }),
          t("\uFF0C\u6216\u8BE5\u6761\u76EE\u88AB\u7981\u7528\u3002")
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: Section_default.noticeFoot, children: [
        t("\u786E\u8BA4\u65B9\u6CD5\uFF1A\u5728\u5BBF\u4E3B\u65E5\u5FD7\uFF08"),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("code", { children: "~/.dsh/logs/desktop-next.log" }),
        t("\uFF09\u91CC\u641C"),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("code", { children: "opendesign-go" }),
        " ",
        t("\u4E0E"),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("code", { children: "invalid config" }),
        t("\u3002\u8BCA\u65AD\uFF1A"),
        snapshot.status,
        " / namespace=",
        PROFILE_ENTRY_ID,
        " / revision=",
        String(snapshot.revision),
        " / writable=",
        String(snapshot.writable)
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: Section_default.inlineActions, children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Button, { onClick: retry, children: t("\u91CD\u65B0\u52A0\u8F7D") }) })
    ] }),
    routeProblem !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: cx(Section_default.notice, Section_default.noticeWarn), children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: Section_default.noticeTitle, children: [
        "\u26A0 ",
        routeProblem.title
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("ul", { className: Section_default.noticeList, children: routeProblem.causes.map((cause) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("li", { children: cause.text }, cause.text)) }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: Section_default.noticeFoot, children: t("\u6700\u65B0\u72B6\u6001\u89C1\u9875\u9762\u4E0B\u65B9\u7684\u300C\u8DEF\u7531\u72B6\u6001\u300D\u3002") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
      Card,
      {
        title: t("\u542F\u7528 OpenDesign Go"),
        description: t("\u5173\u95ED\u540E\uFF0C\u672C\u63D2\u4EF6\u63D0\u4F9B\u7684\u6A21\u578B\u4F1A\u4ECE\u4F1A\u8BDD\u9009\u62E9\u5668\u4E2D\u79FB\u9664\u3002"),
        actions: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          Switch,
          {
            checked: enabled,
            disabled: !editable,
            label: t("\u542F\u7528 OpenDesign Go"),
            onChange: toggle
          }
        ),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            Row,
            {
              label: t("\u5728\u8F93\u5165\u6846\u65C1\u663E\u793A\u989D\u5EA6"),
              hint: t("\u59CB\u7EC8\u663E\u793A 5 \u5C0F\u65F6\u4E0E 7 \u5929\u7684\u5269\u4F59\u989D\u5EA6\uFF0C\u70B9\u5F00\u53EF\u770B\u6BCF\u6761\u7A97\u53E3\u7684\u660E\u7EC6\u4E0E\u94B1\u5305\u4F59\u989D\u3002"),
              children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                Switch,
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
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            Row,
            {
              label: t("\u63A5\u53E3\u534F\u8BAE"),
              hint: t("\u4E09\u6761\u534F\u8BAE\u7531\u540C\u4E00\u7F51\u5173\u63D0\u4F9B\u3001\u8BA1\u8D39\u76F8\u540C\u3002Chat Completions \u4E0E Anthropic \u90FD\u8FD4\u56DE\u6A21\u578B\u81EA\u5DF1\u7684\u5B8C\u6574\u601D\u7EF4\u94FE\uFF1BResponses \u53EA\u8FD4\u56DE\u88AB\u6539\u5199\u7684\u6458\u8981\uFF0C\u4E14\u9884\u7B97\u7D27\u5F20\u65F6\u7A7A\u56DE\u7B54\u7565\u591A\u3002"),
              children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: Section_default.protocolPicker, children: PROTOCOL_IDS.map((id10) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                Button,
                {
                  variant: (value?.protocol ?? "chat") === id10 ? "primary" : "ghost",
                  disabled: !editable,
                  onClick: () => {
                    pickProtocol(id10);
                  },
                  children: PROTOCOL_LABELS[id10]
                },
                id10
              )) })
            }
          )
        ]
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(AccountsCard, { form, config: value, editable, execute, channelState }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(ModelsCard, { form, config: value, editable }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
      QuotaCard,
      {
        snapshot: usage,
        loading: false,
        ledgerCostUsd: report?.costUsd,
        onRefresh: editable ? refreshQuota : void 0,
        refreshing
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
      BillingCard,
      {
        snapshot: usage,
        plan,
        measuredUsd: report?.costUsd,
        baseline,
        onAlign: usage === void 0 ? void 0 : align,
        editable
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(UsageCard, { report }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
      Card,
      {
        title: t("\u989D\u5EA6\u6765\u6E90"),
        description: t("\u51B3\u5B9A 5 \u5C0F\u65F6 / 7 \u5929\u989D\u5EA6\u4ECE\u54EA\u91CC\u8BFB\u53D6\u3002"),
        badge: useVela ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Badge, { tone: "ok", children: t("\u672C\u673A\u767B\u5F55") }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Badge, { children: t("\u4F1A\u8BDD\u51ED\u636E") }),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            Row,
            {
              label: t("\u4F7F\u7528\u672C\u673A OpenDesign \u7684\u767B\u5F55\u51ED\u8BC1"),
              hint: t("\u88C5\u8FC7\u5E76\u767B\u5F55\u8FC7 OpenDesign \u684C\u9762\u7AEF\u65F6\uFF0C\u52FE\u9009\u5373\u53EF\u8BFB\u5230\u771F\u5B9E\u989D\u5EA6\uFF0C\u65E0\u9700\u518D\u586B\u51ED\u636E\u3002\u53EA\u7528 API Key \u5C31\u4FDD\u6301\u5173\u95ED\u3002"),
              children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                Switch,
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
          useVela && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: Section_default.routeLine, children: t("\u8BFB\u53D6\u65B9\u5F0F\uFF1A\u8C03\u7528 OpenDesign \u684C\u9762\u7AEF\u81EA\u5E26\u7684 vela \u547D\u4EE4\u884C\u3002\u8BE5\u547D\u4EE4\u662F\u5B98\u65B9\u79C1\u6709\u63A5\u53E3\uFF0C\u82E5 OpenDesign \u5347\u7EA7\u540E\u683C\u5F0F\u53D8\u5316\uFF0C\u8FD9\u91CC\u4F1A\u663E\u793A\u5931\u8D25\u539F\u56E0\u800C\u4E0D\u662F\u7ED9\u51FA\u9519\u8BEF\u6570\u5B57\u3002") })
        ]
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
      Card,
      {
        title: t("\u8DEF\u7531\u72B6\u6001"),
        description: t("\u672C\u63D2\u4EF6\u5728\u5BBF\u4E3B\u91CC\u7684\u6CE8\u518C\u7ED3\u679C\uFF0C\u4E0E\u989D\u5EA6\u65E0\u5173\u3002"),
        badge: routeState === void 0 ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Badge, { children: t("\u672A\u77E5") }) : routeState.registered ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Badge, { tone: "ok", children: t("\u5DF2\u6CE8\u518C") }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Badge, { tone: "warn", children: t("\u672A\u6CE8\u518C") }),
        children: routeState === void 0 ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: Section_default.routeLine, children: t("\u5BBF\u4E3B\u5C1A\u672A\u4E0A\u62A5\u8DEF\u7531\u72B6\u6001\u3002\u91CD\u542F\u540E\u82E5\u4ECD\u4E3A\u7A7A\uFF0C\u8BF4\u660E\u63D2\u4EF6\u672A\u5B8C\u6210\u6FC0\u6D3B\u3002") }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("p", { className: Section_default.routeLine, children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: t("\u542F\u7528={value}", { value: String(routeState.enabled) }) }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: Section_default.footerSep, children: "\xB7" }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: t("\u51ED\u636E={state}\uFF08{ref}\uFF09", { state: routeState.credentialResolved ? t("\u5DF2\u89E3\u6790") : t("\u672A\u89E3\u6790"), ref: routeState.triedRef || t("\u65E0") }) }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: Section_default.footerSep, children: "\xB7" }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: t("\u58F0\u660E\u6A21\u578B {count} \u4E2A", { count: modelCount.count }) }),
            routeState.lastError !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: Section_default.footerSep, children: "\xB7" }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: t("\u5931\u8D25\uFF1A{error}", { error: routeState.lastError }) })
            ] })
          ] }),
          modelCount.stale && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: Section_default.routeLine, children: t("\u5BBF\u4E3B\u7F13\u5B58\u7684\u662F {cached} \u4E2A\uFF0C\u4E0E\u672C\u7248\u672C\u7684 {live} \u4E2A\u4E0D\u4E00\u81F4\u3002\u7F13\u5B58\u53EA\u5728\u5199\u56DE\u6210\u529F\u65F6\u5237\u65B0\uFF0C\u800C\u5199\u56DE\u8981\u62A2 profile \u7684\u5199\u9501\uFF1B\u4E0A\u9762\u7684\u6570\u5B57\u4EE5\u672C\u7248\u672C\u76EE\u5F55\u4E3A\u51C6\u3002", { cached: routeState.modelCount, live: modelCount.count }) })
        ] })
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: Section_default.footer, children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("a", { className: Section_default.link, href: `https://github.com/${GITHUB_OWNER}/dsh-opendesign-go`, target: "_blank", rel: "noreferrer noopener", children: t("GitHub \u4ED3\u5E93 \xB7 \u6B22\u8FCE Star \u2605") }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: Section_default.footerSep, children: "|" }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("a", { className: Section_default.link, href: `https://github.com/${GITHUB_OWNER}/dsh-opendesign-go#readme`, target: "_blank", rel: "noreferrer noopener", children: t("\u6587\u6863") }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: Section_default.footerSep, children: "|" }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("a", { className: Section_default.link, href: `https://github.com/${GITHUB_OWNER}/dsh-opendesign-go/issues`, target: "_blank", rel: "noreferrer noopener", children: t("\u53CD\u9988\u95EE\u9898") })
    ] })
  ] });
}

// src/client/UsagePill.tsx
var import_react6 = require("react");

// css-module:src/client/UsagePill.module.css
var css9 = '.EI62HG_root{display:inline-flex;position:relative}.EI62HG_pill{border:1px solid var(--ods-glass-border);border-radius:var(--ods-radius-pill);background:linear-gradient(140deg, color-mix(in srgb, var(--ods-surface) 62%, transparent), color-mix(in srgb, var(--ods-surface-2) 42%, transparent));backdrop-filter:blur(18px)saturate(180%);height:30px;color:var(--ods-text-2);font:inherit;white-space:nowrap;cursor:pointer;align-items:center;gap:7px;padding:0 13px;font-size:12px;font-weight:550;line-height:1;transition:background .16s,border-color .16s,color .16s,box-shadow .16s,transform .14s;display:inline-flex;box-shadow:inset 0 1px #ffffff61,0 4px 14px -8px #0006}.EI62HG_pill:hover,.EI62HG_pill[aria-expanded=true]{color:var(--ods-text);border-color:var(--ods-glass-border-strong);transform:translateY(-1px);box-shadow:inset 0 1px #ffffff80,0 8px 22px -10px #00000073}.EI62HG_pill:active{transform:scale(.97)}.EI62HG_pill:focus-visible{outline:2px solid var(--ods-accent);outline-offset:2px}.EI62HG_dot{border-radius:50%;flex:none;width:7px;height:7px;box-shadow:0 0 8px}.EI62HG_text{font-variant-numeric:tabular-nums}.EI62HG_unit{opacity:.72}.EI62HG_percent{font-weight:700}.EI62HG_sep{opacity:.4}.EI62HG_panel{z-index:30;border:1px solid var(--ods-glass-border);background:var(--ods-glass-bg-deep);backdrop-filter:blur(34px)saturate(190%);width:340px;color:var(--ods-text);text-align:left;border-radius:22px;flex-direction:column;gap:12px;padding:16px 18px 14px;display:flex;position:absolute;bottom:calc(100% + 10px);right:0;overflow:hidden;box-shadow:0 30px 70px -22px #0009,0 6px 18px -8px #0000004d,inset 0 1px #ffffff5c}.EI62HG_panel:before{content:"";pointer-events:none;background:radial-gradient(120% 130% at 12% 0,#ffffff38,#0000 60%);height:70px;position:absolute;inset:0 0 auto}.EI62HG_panel>*{position:relative}.EI62HG_panelHead{justify-content:space-between;align-items:baseline;gap:8px;display:flex}.EI62HG_panelTitle{letter-spacing:-.02em;font-size:14px;font-weight:700}.EI62HG_panelStamp{color:var(--ods-text-3);font-variant-numeric:tabular-nums;font-size:11px}.EI62HG_rows{flex-direction:column;gap:10px;display:flex}.EI62HG_rowHead{justify-content:space-between;align-items:baseline;gap:8px;font-size:12px;display:flex}.EI62HG_rowName{font-weight:600}.EI62HG_rowValue{font-variant-numeric:tabular-nums;font-weight:650}.EI62HG_rowMeta{color:var(--ods-text-3);font-variant-numeric:tabular-nums;justify-content:space-between;gap:8px;font-size:11px;display:flex}.EI62HG_notice{color:var(--ods-warn);font-size:11px}.EI62HG_panelFoot{border-top:1px solid var(--ods-glass-hairline);justify-content:space-between;align-items:center;gap:8px;padding-top:10px;display:flex}.EI62HG_rowBar{margin:7px 0 6px}@media (prefers-reduced-motion:reduce){.EI62HG_pill,.EI62HG_pill:hover,.EI62HG_pill:active{transition:none;transform:none}}';
var id9 = "src/client/UsagePill.module.css";
var attr9 = "data-plugin-css";
if (typeof document !== "undefined" && document.querySelector("style[" + attr9 + '="' + id9 + '"]') === null) {
  const tag = document.createElement("style");
  tag.setAttribute("data-plugin", "dsh-opendesign-go");
  tag.setAttribute(attr9, id9);
  tag.textContent = css9;
  (document.head || document.documentElement).appendChild(tag);
}
var UsagePill_default = { "dot": "EI62HG_dot", "notice": "EI62HG_notice", "panel": "EI62HG_panel", "panelFoot": "EI62HG_panelFoot", "panelHead": "EI62HG_panelHead", "panelStamp": "EI62HG_panelStamp", "panelTitle": "EI62HG_panelTitle", "percent": "EI62HG_percent", "pill": "EI62HG_pill", "root": "EI62HG_root", "rowBar": "EI62HG_rowBar", "rowHead": "EI62HG_rowHead", "rowMeta": "EI62HG_rowMeta", "rowName": "EI62HG_rowName", "rowValue": "EI62HG_rowValue", "rows": "EI62HG_rows", "sep": "EI62HG_sep", "text": "EI62HG_text", "unit": "EI62HG_unit" };

// src/client/UsagePill.tsx
var import_jsx_runtime8 = require("react/jsx-runtime");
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
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: cx(tokens_default.scope, UsagePill_default.root), ref: root, children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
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
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: UsagePill_default.dot, style: { background: barColor(worst) }, "aria-hidden": "true" }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: UsagePill_default.text, children: pillLabel(windows) })
        ]
      }
    ),
    open && usage !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: UsagePill_default.panel, role: "dialog", "aria-label": t("{name} \u989D\u5EA6", { name: DISPLAY_NAME }), children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: UsagePill_default.panelHead, children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: UsagePill_default.panelTitle, children: t("{name} \u989D\u5EA6", { name: DISPLAY_NAME }) }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: UsagePill_default.panelStamp, children: t("\u66F4\u65B0\u4E8E {time}", { time: new Date(usage.asOf).toLocaleTimeString() }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: UsagePill_default.rows, children: windows.map((row) => {
        const left = money2(row.window.remainingCredits, usage.creditsPerUsd);
        const limit = money2(row.window.limitCredits, usage.creditsPerUsd);
        const name = windowLabel(row.durationSeconds);
        return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: UsagePill_default.rowHead, children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: UsagePill_default.rowName, children: name }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: UsagePill_default.rowValue, children: t("\u5269\u4F59 {percent}%", { percent: row.remaining }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: UsagePill_default.rowBar, children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Bar, { percent: row.remaining, color: barColor(row.remaining), label: t("{label}\u989D\u5EA6\u5269\u4F59\u767E\u5206\u6BD4", { label: name }) }) }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: UsagePill_default.rowMeta, children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { children: left !== void 0 && limit !== void 0 ? t("\u5269\u4F59 {left} / {limit}", { left, limit }) : "" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { children: resetCountdown(row.window.resetsAt) })
          ] })
        ] }, row.durationSeconds);
      }) }),
      walletBalance !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: UsagePill_default.rowMeta, children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { children: t("\u94B1\u5305\u4F59\u989D") }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { children: [
          "$",
          walletBalance
        ] })
      ] }),
      stale && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: UsagePill_default.notice, children: t("\u4E0A\u6B21\u8BFB\u53D6\u5931\u8D25\uFF0C\u663E\u793A\u7684\u662F\u66F4\u65E9\u7684\u8BFB\u6570") }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: UsagePill_default.panelFoot, children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: UsagePill_default.panelStamp, children: t("\u6BCF 5 \u5206\u949F\u81EA\u52A8\u8BFB\u53D6") }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Button, { onClick: refresh, disabled: refreshing, children: refreshing ? t("\u8BFB\u53D6\u4E2D\u2026") : t("\u5237\u65B0\u989D\u5EA6") })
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

return module.exports; } });
