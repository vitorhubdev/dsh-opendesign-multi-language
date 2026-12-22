# OpenDesign Go for DSH

**English** · [Português (Brasil)](README.pt-BR.md) · [简体中文](README.zh-CN.md)

> **Community fork — vitorhubdev**
>
> This fork builds on the last upstream release (`0.1.25`, MIT) and adds **Brazilian Portuguese (pt-BR)** and **English** to the settings panel and the plugin's messages, following the active DSH language (`Settings → General → Language`). Chinese stays available and is the default/source copy.
>
> Installation (DSH desktop, plugin manager): remove the upstream version and install `github:vitorhubdev/dsh-opendesign-multi-language` (or `github:vitorhubdev/dsh-opendesign-multi-language#v0.2.2`). Non-desktop profiles: `dsh plugin --profile web add github:vitorhubdev/dsh-opendesign-multi-language`. The fork now ships as `dsh-opendesign-multi-language`; because its provider id and profile entry id stay compatible with the upstream, remove the old `dsh-opendesign-go` copy before installing. In this fork, the **Install from GitHub** button points to `vitorhubdev/dsh-opendesign-multi-language`; the npm route still points to the upstream package (untranslated).
>
> Language selection: the panel follows the DSH language automatically (`zh` → Chinese, `pt`/`pt-BR` → Portuguese, anything else → English). There is no separate selector inside the plugin. Both the settings panel and the messages produced by the host (account validation and vela readings) follow that language. Without a stored preference the host follows the OS locale, like the panel. **0.2.0** renames the package to `dsh-opendesign-multi-language`, redesigns the panel for legibility and responsiveness (quiet glass, a single accent, labelled groups and two-column grids on wide panes) and fixes account fallback/selection bugs. Visual direction inspired by [Duskriver/dsh-opencode-go](https://github.com/Duskriver/dsh-opencode-go).


> **Upgrading from `dsh-opendesign-go` (important):** if `~/.dsh/profiles/desktop/cordis.patch.yml` still contains an item `- id: opendesign-go` with `name: dsh-opendesign-go`, change `name` to `dsh-opendesign-multi-language` (or delete that block) and restart DSH. DSH skips patches whose `name` no longer matches, which otherwise prevents switches on this page from saving.

> **Upstream maintenance status: discontinued (2026-12-12).**
>
> I've been busy lately and no longer have the energy to maintain and develop this plugin. Future host-version compatibility, bug fixes, and new features will not be pursued; `0.1.25` is the last release.
>
> It still installs and works for now, but it will not change anymore. If you still need it, please fork it and maintain it yourself: MIT license, change whatever you want and release it or not without asking me.
>
> `0.1.25` is a wrap-up release: it brings `assertUsableApiKey` — removed from `@deepseek-ai/dsh-llm` starting with `0.2.3-alpha.2` — back into the plugin itself ([PR #11](https://github.com/EliteOtaku/dsh-opendesign-go/pull/11), by StillMi), so the plugin now also loads on DSH `0.2.3-alpha.2` and `0.3.x`.
>
> To everyone who filed an issue / PR and is still waiting for a reply, sorry for the long wait. Replies are in the respective threads; thank you for your support.

Use the models included in your OpenDesign subscription inside DSH (14 on Go, more on Plus / Pro / Max): inference goes through the OpenAI-style `chat/completions` or `responses` endpoints, and quota, usage, and multiple accounts all live in the settings page.

![OpenDesign Go settings panel with the Liquid Glass redesign — light theme](docs/images/liquid-glass-light.png)

![OpenDesign Go settings panel with the Liquid Glass redesign — dark theme](docs/images/liquid-glass-dark.png)

## About the author

A trader who writes tools as a hobby. This plugin grew out of my own need to use DeepSeek for quantitative strategy research and trade reviews.

| Platform | Address |
| --- | --- |
| Zhihu | [勇者别嚣张](https://www.zhihu.com/people/yong-zhe-bie-xiao-zhang) |
| YouTube | [@valortrader](https://www.youtube.com/@valortrader) |
| Bilibili | [勇者别嚣张的交易室](https://space.bilibili.com/10323235) |
| WeChat Official Account | 勇者别嚣张的交易室 |

## Features

| Feature | Description |
| --- | --- |
| Go plan access | Registers a `dsh-opendesign-go` provider offering the 14 Design Plan models |
| Three API protocols | Switch between `chat/completions`, `responses`, and Anthropic `messages` on the same gateway; the first is the default. Responses only returns a rewritten thinking summary |
| One-click update | The settings page calls the plugin's own update channel: the main route goes through the npm registry, with "Install from GitHub" as a fallback |
| Usage statistics | Records every request sent through this plugin, aggregates input/output/cache tokens per model, and estimates cost using each vendor's published unit prices |
| Quota reading | When enabled, calls the `vela` CLI bundled with the local OpenDesign desktop app to read the real 5-hour / 7-day quota windows |
| Composer quota pill | When a model from this plugin is selected, a pill appears next to the chat composer showing the **remaining** percentage for the 5-hour and 7-day windows; click it to see countdowns, wallet balance, and refresh |
| Multiple accounts | Each account corresponds to a separate OpenDesign subscription, each with its own API Key; automatic failover can be enabled |
| Per-model parameters | Override the context window and `max_tokens` limit for an individual model |
| Model toggles | Unchecked models do not appear in the chat model selector |
| Image input | Models that declare the `image` modality can receive images; text-only models receive placeholder text |
| Image resizing | Each image is turned into a request version according to the route's declared size and byte limits (2048² / 1 MiB) instead of resending the original upload; over budget, it retries in degraded mode via the host's `IMAGE_OFFLOAD_REQUIRED` contract instead of hitting 413 |
| Image generation models | Image generation models in the gateway catalog (`gpt-image-2`, `seedream-5.0`, etc.) are called by the `opendesign_generate_image` tool via `/images/generations`, and images come back to the conversation as tool results; they do not appear in the chat model selector because image generation has no text to stream back |
| Tool image reading | Images read by `read_image` are sent to the model with the request, not just a path string |

All usage figures state their basis. Costs are estimated from the **base tier** of the official published price list, so long-context requests that cross tier thresholds are underestimated; this is not a bill — actual charges are determined by the OpenDesign console.

Key point about multiple accounts: each account corresponds to **a separate subscription**. Multiple Keys in the same workspace share one quota, so the point of multiple accounts is to "buy several Go plans", not to split one subscription into several keys.

## Compatibility and verification

The conclusions below all have corresponding measurement records; they are not "should work according to the docs".

| Item | Conclusion | How it was verified |
| --- | --- | --- |
| Host versions | All five versions pass: `0.2.0-rc.1`, `0.2.0-rc.2`, `0.2.1-rc.2`, `0.2.2-alpha.2`, `0.3.0-rc.1` | `npm run test:hosts`: for each version, install all 13 peers in a temp directory, then check symbols / types / mounting |
| Gateway context | Real window of 1,048,576 tokens, not reduced | Binary search: 1,036,038 tokens returns 200; 1,053,038 returns 400 |
| Image input | All 12 models that declare `image` accept images and recognize them correctly | Send the same solid-color PNG per model, once directly and once through the middleware |
| Three protocols | `chat/completions`, `responses`, and Anthropic `messages` all stream, support tools, and accept images; only Responses returns rewritten thinking summaries | Run the same set of prompts through each, comparing event shapes and `reasoning_tokens`; for Anthropic, also check the `x-api-key`/`anthropic-version` headers and the `thinking` toggle |
| Parameter table | Context windows and output limits for the 14 models match vendor docs line by line; `deepseek-v4.1-flash-eco` and `minimax-m3.1-flash` have no vendor-documented output limit and are based on measurements | Sources listed per item in [docs/models.md](docs/models.md) |
| Quota basis | credits to USD = 10,000 : 1; 50,000 per 5 hours, 150,000 per 7 days | Cross-checked by converting both windows independently, consistent with `vela` output; also cross-checked five times using the credit delta of DeepSeek calls, landing between 10,067 and 11,880 |
| Images from tools | Images are now carried by the immediately following `user` message and reach the model both directly and through the middleware | Compare the same tool result model by model under both routes |
| Composer slot | All three host versions provide `conversation.input.right` (list type, session scope) | Unpacked `dsh-client-ui-conversation`'s `slots.d.ts` for each version and checked |

The three layers of the host compatibility matrix are progressive; missing one lets a class of failures through: **symbols** catch exports renamed or removed (the import itself doesn't fail; it only blows up on first call), **types** catch symbols that still exist but whose signatures drifted, and **mounting** checks whether the real Cordis runtime accepts the entry. Negative checks were also run — injecting a nonexistent export into the build reports `thisExportDoesNotExist`, and writing a type error into the source reports `TS2322`, so it doesn't pass unconditionally.

CI has five jobs: Node 24 and 22.19 on Windows and Ubuntu each, plus a separate `hosts` job; all currently green.

## Recently fixed bugs

These are issues that were actually hit and traced to their root cause, recorded here one by one because their symptoms easily lead to wrong conclusions.

| Version | Symptom | Real cause |
| --- | --- | --- |
| 0.1.19 | Long conversations always hit 413, compaction always fails, regardless of the model | Images in the request body were resent in their **original** byte size every turn: a measured session had 28 images, 41.30 MB raw, 55.06 MB after base64, exceeding the nginx acceptance limit in front of the gateway |
| 0.1.19 | Image generation models appear in the list but error when selected | The gateway mixes chat and image generation models in one catalog with only IDs, so the plugin treated them all as chat models and sent `/chat/completions`, while they only accept `/images/generations`; moreover, image generation has no text to stream back, so it cannot be a chat turn in the first place |
| 0.1.9 | Only 30% of the context used, yet the request is rejected as too long | The gateway's criterion is `input + max_tokens ≤ window`, while the plugin sent the model's published maximum output (384,000) verbatim every time; the host only measures input and does not subtract the output reservation |
| 0.1.8 | The model says it "can't see" images read by tools | Middleware on the request path rebuilt `tool` messages in the common shape, flattening content to a string and silently dropping `image_url` parts |
| 0.1.7 | Same as above: the model says it "can't see the image" | Our own `tool` role handling passed `undefined` as the image parser, so every image was replaced with placeholder text |
| 0.1.7 | Plugin marketplace installation waits a long time or even times out | Every call unconditionally ran `settings.update`; the host locks the profile root and rewrites the whole composition document, then recomputes the plugin tree |
| 0.1.6 | All models are judged unable to read images | The modality field was read from the wrong table: the host reads the static catalog in `catalog.ts`, which only has id and name |
| 0.1.5 | History replay double-counts on some Node 24 builds | The session log has one event per frame, and the old reader assumed "one decode returns only the first frame"; some builds also return subsequent frames |

The corresponding fixes:

- **Image request resizing** (0.1.19). First declare the size and byte limits this route wants via the host-defined `imageRequestTarget`, then fetch the resized request version with `attachments.readImageRequest` — 2048² / 1 MiB, same as `dsh-llm-deepseek` and `dsh-llm-pi-ai`. In the measured session, the request body dropped from 55.06 MB to 30.48 MB; 11 of the 28 images got smaller, and all images remained. Whatever resizing cannot solve is handed to `dsh-compaction-image-offload` via the `IMAGE_OFFLOAD_REQUIRED` contract: throw an error with `offloadImages: N`, and the host records an `image/offload` event and retries. We don't drop images ourselves because an unrecorded projection would make the session log disagree with what was actually sent — the log would say that turn included images when the model never saw them. The budget is 20 MiB / 60 images, advancing in whole blocks of 8 MiB and 20 images to avoid dropping one extra image per turn and breaking the prompt cache. Only images in `user` and `tool` messages are counted: images in `assistant` messages are neither sent nor offloadable, and counting them would demand an operation that can never complete.
- **Image generation models** (0.1.19). The catalog snapshot additionally records `imageIds` to mark which IDs are image generation models; they are called by the `opendesign_generate_image` tool, which goes through `POST /images/generations`, and the returned base64 is turned into a persistent reference via `attachments.saveImage`, returning to the conversation **as a tool result**. Making it a tool instead of embedding it in an assistant message is required by all three constraints: the two official adapters reject assistant images as `UNSUPPORTED_CONTENT`, the host's offload only scans `user`/`tool` events, and images counted in the budget but not offloadable would leave the session stuck in an unfixable state. Tool results satisfy all three — the model can see the image, the session can offload when it grows large, and the gallery renders as usual. They do not appear in the chat model selector (`listModels` filters them out) because image generation has no text to stream back; the settings page still lists them from the catalog, just without extra labeling — the row has no context/output parameters and no "Edit parameters" button, which already shows it is not a chat model.
- **Output reservation** (0.1.9, corrected in 0.1.25). What is reported to the host is the **published window**, and the output reservation is reported separately as `min(output limit, window/2)`; the host then computes the compaction threshold as `window − reservation − 65,536`. In 0.1.9, the window was first reduced to an "input budget" before reporting, and the host subtracted the reservation again, so a model with 1M context + 384K output triggered compaction at 434,464; after the fix it is 550,464. The settings page's "Available input" is still labeled `window − min(output limit, window/4)`, used only for display and no longer sent to the host. The actual `max_tokens` sent is clamped to the actual input of this request; when input fills the window, the field is omitted. Images count as 1,024 tokens each — computing by base64 length would overestimate by three orders of magnitude. Tool declarations are counted too: the real local tool set is 326 declarations, about 163K tokens, 15.6% of the window.
- **Images on the tool side** (0.1.7 → 0.1.8). First we let `tool` messages go through the image parser too, then found there is no consensus on the `tool` role carrying non-text parts — the Chat Completions spec does not define it, and each implementation reconstructs it differently. Now `tool` messages send text only, and images are extracted into the immediately following `user` message, marked with the sentence `(Image content from the preceding tool result.)`.
- **Config writes** (0.1.7). Before writing, read the entry's current value; if equal, return immediately. The short-circuit is inside the retry loop, re-reading before each rewrite, so the `revision` fence semantics are unchanged. Failed writes no longer retry 12 times blindly; only `SETTINGS_CONFLICT` is worth retrying once. With 5-minute throttling added, measured writes dropped from about 1814 + 1440 per day to 288 per day each.
- **Source of modalities** (0.1.6). Removed the modality field in `catalog.ts` that could drift; the chat selector, parameter parsing, and request gating now all read `MODEL_DEFAULTS`. Tests force the 14 models into two groups, "image-capable" and "text-only", and require their union to equal the full set; omitting one fails.
- **Frame decompression** (0.1.5). Changed to slice at frame boundaries, one slice per frame, regardless of whether the runtime concatenates frames. The local zstd does not concatenate frames and cannot reproduce this, so the decoder was made injectable, and tests verify with a mock decoder that does concatenate frames.

## Screenshots

The quota pill in the chat composer: appears when a model from this plugin is selected, shows the **remaining** percentages for the 5-hour and 7-day windows, colored by the worse window; click to open the details panel.

![Composer quota pill](docs/images/composer-usage.png)

Subscription quota card: remaining percentage, remaining amount, used amount, and extrapolated days for each of the two rolling windows (5 hours and 7 days), with the wallet balance and two reconciliation bases for the current period at the bottom:

![Quota card](docs/images/quota.png)

Available model list: once disabled, a model no longer appears in the chat model selector (it is still reachable via API); "Edit parameters" on the right lets you override the context window and output limit item by item:

![Available models](docs/images/models.png)

## Installation

This is a DSH plugin and requires DSH desktop `>= 0.2.0-rc.1` (see `engines` in `package.json`).

> **Fork installation:** the npm package still points to the upstream release (without the translations). This fork keeps the same package name, `dsh-opendesign-go`, so the host will not hold both versions at once: **remove the upstream copy first**, then install from GitHub: `github:vitorhubdev/dsh-opendesign-multi-language` (or pin a release with `github:vitorhubdev/dsh-opendesign-multi-language#v0.2.2`).

**Install from GitHub in the DSH desktop plugin manager** (in this fork, the **Install from GitHub** button already targets `vitorhubdev/dsh-opendesign-multi-language`):

```
github:vitorhubdev/dsh-opendesign-multi-language
```

After installing, restart the desktop app and enable the "OpenDesign Go" section in Settings.

**Non-desktop profiles** (such as `web`) can also use the command line:

```bash
dsh plugin --profile web add github:vitorhubdev/dsh-opendesign-multi-language
```

To upgrade to the latest fork version, reinstall from GitHub:

```bash
dsh plugin --profile web add github:vitorhubdev/dsh-opendesign-multi-language
```

The settings page also has two update buttons (see [Updates](#updates)), so you don't have to remember commands.

### Why npm is recommended over GitHub

The npm package pins the build output together with the dependency versions. The GitHub route also works (upstream: `github:EliteOtaku/dsh-opendesign-go`), but has two costs:

- **Dependencies are slower and more exposed to upstream changes**: GitHub installs resolve through git and get the default branch HEAD, not a pinned version.
- **Since npm v12, git dependencies are no longer resolved by default**. Starting with npm 12, `--allow-git` defaults to `none`; unless explicitly allowed, `github:` dependencies are skipped. The npm package is not affected by this restriction.

The build output `lib/` is committed to the repository as well, so neither route requires a local build.

**In this fork**, GitHub is the installation route, because the npm package `dsh-opendesign-go` still points to the upstream release (without the pt-BR/English UI translations). To use the fork, remove the upstream copy first, then install `github:vitorhubdev/dsh-opendesign-multi-language`; the package name remains `dsh-opendesign-go`, so the host cannot keep both versions side by side.

> The desktop app's `desktop` profile is managed exclusively by the Electron app: dependencies and `dsh.profile.bundles` entries are written separately, and the command-line `dsh plugin add` only writes some of them, usually leaving a half-installation (startup reports `cannot resolve profile bundle`, or the plugin silently fails to load). So for the desktop profile, use the plugin manager UI, not the command line.

## Configuration

Configuration lives under the plugin's own profile entry `opendesign-go`, with namespace `llm-opendesign-go`. All fields are `volatile()` references, so changes take effect immediately without a restart.

The following can be changed directly in the settings page: the enable switch, API protocol, composer quota pill toggle, quota source, account list (including each account's `workspaceId`), model toggles, per-model parameters, and reconciliation baseline. The remaining fields (`apiKeyEnv`, `baseURL`, `requestTimeoutMs`, `streamIdleTimeoutMs`, `autoSwitch`, `sessionRef`, `workspaceId`, `planOverrides`, `recoveredEnabled`, `recoveredProviders`, `chatReplayReasoning`) currently require editing the config block of the profile entry.

| Option | Default | Purpose |
| --- | --- | --- |
| `enabled` | `true` | When disabled, the models provided by the plugin are removed from the chat selector |
| `protocol` | `chat` | Which API the request uses: `chat` is `POST {baseURL}/chat/completions`, `responses` is `POST {baseURL}/responses`. Defaults to `chat` because it is the only one that returns the model's full chain of thought |
| `chatReplayReasoning` | `false` | Whether to replay previous turns' thinking content back into the request as `reasoning_content`. Off by default: this field is not part of the OpenAI-compatible protocol and strictly validating gateways reject it. When enabled, tool-call turns can reuse the previous turn's thinking |
| `apiKeyEnv` | `OPENDESIGN_API_KEY` | Credential reference name. The plugin looks up the API Key under this name in the DSH credential service (or the startup environment); no plaintext secrets in the config |
| `accounts` | `[]` | Account list; each item has `id`, `name`, `apiKeyEnv`, and optional `workspaceId`. The first item is the current account, and the order is the failover order; up to 20 |
| `autoSwitch` | `false` | When enabled, if the current account hits a rejected credential or exhausted quota, try the next account in list order |
| `composerUsage` | `true` | Show the 5-hour / 7-day quota pill next to the chat composer. Display only; turning it off does not affect reading |
| `useVelaCredential` | `false` | Use the local OpenDesign desktop app's login state to read quota, with no separate credential needed |
| `sessionRef` | `''` | Credential reference name when using a console session to read quota (`OPENDESIGN_SESSION`). Only fill in when not using `vela` and the console channel is needed |
| `workspaceId` | `''` | Workspace ID for the console channel; the `vela` channel auto-detects it, so usually leave empty |
| `baseURL` | `https://amr-link.open-design.ai/v1` | Inference gateway base URL. Must not contain a query string or fragment; a trailing slash is stripped |
| `requestTimeoutMs` | `1800000` | Total timeout for a single request (30 minutes) |
| `streamIdleTimeoutMs` | `300000` | Declared idle timeout value for streaming reads. The current implementation only uses `requestTimeoutMs` to determine timeouts |
| `enabledModelsJson` | `''` | Array of enabled model IDs (JSON string). Empty means all enabled |
| `modelParamsJson` | `''` | Per-model parameter overrides (JSON string), e.g. `{"kimi-k2.7-code":{"contextWindow":262144,"maxTokens":131072}}` |
| `planOverrides` | `''` | Plan quota overrides, format `go:150,plus:200`. Only changes quota limits, not monthly fees |
| `alignBaselineJson` | `''` | Reconciliation baseline (JSON), written by "Align to current cycle" in the settings page |
| `recoveredEnabled` | `false` | Whether to backfill OpenDesign calls made outside this plugin from local session logs |
| `recoveredProviders` | `''` | Provider names included in backfilling, comma-separated; empty uses `opendesign,dsh-opendesign-go` |

The other four fields, `usageJson`, `reportJson`, `diagnosticsJson`, and `updateJson`, are cache and diagnostic data written by the plugin; they are read-only in the settings page and should not be edited by hand. Writing them back requires acquiring the profile write lock; if refused, the first two heal on the next polling round, while the latter two (written once per process) retry three times with 3 s / 12 s / 30 s backoff.

Full field semantics, value constraints, and examples are in [docs/configuration.md](docs/configuration.md).

### Credentials

API Keys are stored in the DSH credential service; the settings page only shows reference names and never echoes saved keys. There are two ways to get started:

- Add an account in the "Accounts" card on the settings page; the plugin assigns a reference name automatically (`OPENDESIGN_ACCOUNT_<n>`);
- Or set `OPENDESIGN_API_KEY` in the startup environment and use the default reference name.

### Reading quota

After enabling "Use the local OpenDesign login credential to read quota", the plugin looks for the `vela` CLI bundled with the local OpenDesign desktop app:

- Windows: `%LOCALAPPDATA%\Programs\Open Design\resources\open-design\bin\vela.exe`
- macOS: `/Applications/Open Design.app/Contents/Resources/open-design/bin/vela`
- Linux: `~/.local/share/open-design/bin/vela`

The `OPENDESIGN_VELA_PATH` environment variable is also supported for specifying a path. The lookup order is: environment variable → official install directory → `PATH`. The official install directory takes priority over `PATH` because only it shares the desktop app's login state.

`vela` is an official private CLI, not a public contract. The plugin validates every field it outputs: if the format changes, it shows the failure reason instead of presenting a plausible-looking wrong number.

The quota read does not only appear on the settings page: there is also a pill next to the chat composer showing `5h 62% · 7d 88%` (the one in [Screenshots](#screenshots) above); click it for details. It reads the snapshot the host has already written into the configuration and makes no extra requests, so it does not slow down the conversation.

The pill **only appears when a model from this plugin is currently selected**. Other providers spend a different quota, so putting your own numbers next to someone else's request would be misleading; the same spot may also be occupied by other plugins, and two unrelated balances should not be shown side by side.

See [docs/quota.md](docs/quota.md) for details.

## API protocols

The same gateway offers three APIs, switchable in the "Enable OpenDesign Go" card on the settings page; the default is `chat`:

| Protocol | Endpoint | Thinking content |
| --- | --- | --- |
| Chat Completions | `POST {baseURL}/chat/completions` | `reasoning_content` is the model's own full chain of thought |
| Responses | `POST {baseURL}/responses` | Only `summary`, a truncated and rewritten summary |
| Anthropic Messages | `POST {baseURL}/messages` | `thinking_delta` is the model's own full chain of thought |

All three use the same quota and the same pricing; they differ only in wire format.

**Anthropic's wire format differs from OpenAI's in four places you must follow** (all tested; using the official SDK's default behavior will fail):

- Authentication uses `x-api-key`, not `Authorization: Bearer`; omitting the `anthropic-version` header returns 400 immediately. The plugin pins both in the request headers.
- Thinking is controlled by `thinking: {type:'disabled'}`. `reasoning_effort` is **completely ineffective** on this API — across all six levels, the measured thinking length falls in the same 1000–1700 character range, while `thinking: disabled` actually removes the thinking block. So the plugin maps: reasoning level "off" → sends `disabled`; any other level → `enabled` (the gateway's `budget_tokens` is just decoration — giving 512 still produces 1117 characters of thinking).
- `max_tokens` is required. Omitting it on the other two protocols lets the server choose, but not here, so even when the window is full a minimum value is still sent.
- The usage accounting differs: here `input_tokens` **does not include cache reads**; cache is reported separately in `cache_read_input_tokens`. Measured with a repeated long prompt: cold start 2677; second time 245 input + 2432 cache read, and the sum equals the cold-start value exactly — direct evidence of separate counting. The two OpenAI surfaces fold it into the total, so they cannot share the same conversion.

On the claim that "switching to Anthropic bypasses the double-segment tool argument error": that problem comes from **text emitted by the model** (two consecutive `{…}{…}` segments in one tool call), which the host's strict JSON parser rejects, regardless of which path the request takes. The plugin layer cannot fix it. However, the Anthropic API is indeed the workaround reported by the community and the only alternative that gets the raw chain of thought, so it was made a selectable protocol; switch to it and try when you hit the error, but don't expect it to never happen again.

Three measured conclusions determined the defaults:

- **Billing and quota consumption are identical**; all three paths go through the same model and the same quota.
- **Switching to Responses degrades thinking display**: `/responses` streams thinking as deltas like text, but the delta content is a **rewritten summary** of the reasoning process, not the raw chain of thought. The plugin renders thinking blocks to the user, so losing this is a visible quality loss. Anthropic returns the raw chain of thought just like Chat.
- **The quota-saving issue is the same across APIs**: under a tight budget, empty responses come from thinking tokens consuming all of `max_tokens`, regardless of protocol (same set of English prompts, budget 24: chat 7/12 empty, responses 9/12 empty).

The real reason to need Responses is its truncation signal: it gives `status: "incomplete"` + `incomplete_details.reason`, while Chat only has `finish_reason`. The plugin already maps both to the same `max-tokens` stop reason.

Responses differs in four field names, which the plugin projects on its own, so users don't need to care: tool declarations are flat (no `function` wrapper), image parts are `{type:'input_image', image_url: <string>}`, the system prompt can go in `instructions`, and the output limit field is called `max_output_tokens`.

## Updates

When the settings page finds a new version, it shows an update card with two buttons:

- **One-click update** (main route): goes through the npm registry, using the same Host channel as the desktop plugin manager (`remote.pluginManager.updateBundle`). It checks the version first; on failure, the Host restores the old version itself.
- **Install from GitHub** (fallback): installs from a repository tag (`github:EliteOtaku/dsh-opendesign-go#vX.Y.Z` upstream; in this fork the button targets `github:vitorhubdev/dsh-opendesign-multi-language#vX.Y.Z`). The Host does not allow installing a package name that already exists in a profile, so this route **uninstalls first, then installs**; if installation fails, the plugin restores the original version and reports the result truthfully on the card.

Each button only appears when its source has an update: npm releases and repository tags may not be in sync (tagging first and publishing later is common), so a missing source means a missing button rather than a button with no version to install.

Failure reasons are shown directly on the card; the two most common:

- **Version just published, blocked by pnpm**: `ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION`. pnpm 11 refuses to install recently published versions; try again in a few hours, or have an administrator add the version to the allowlist in `pnpm-workspace.yaml`.
- **The version requires a newer DSH than the one currently running**: the plugin manager UI shows exactly which requirement is missing.

`restart-required` is explicitly worded as "X installed, takes effect after restarting DSH" — files landing on disk and the running host swapping modules are two different things; showing it as "Updated" would make people think they are already on the new version.

Non-desktop profiles (such as `web`) still only have the command line (for the fork, install/update via GitHub; the npm route `dsh plugin --profile web add dsh-opendesign-go@latest` still installs the upstream release):

```bash
dsh plugin --profile web add github:vitorhubdev/dsh-opendesign-multi-language
```

> **Fork note:** the npm package still points to the upstream release (without the pt-BR/English translations); in this fork, use the GitHub route (`github:vitorhubdev/dsh-opendesign-multi-language`, or pin a release with `#v0.2.2`) and remove the upstream copy first, since the package name `dsh-opendesign-go` is the same.

## Models

The model list comes from the gateway's `GET {baseURL}/models`, which returns models according to the account's plan tier: Go gets the 14 Design Plan models, and Plus / Pro / Max get additional models for their tier. Default parameters come from each vendor's docs and can be overridden item by item in the settings page; new models not yet in the plugin use generic defaults and are labeled "parameters not recorded".

| Model | ID | Context | Output limit | Image input |
| --- | --- | --- | --- | --- |
| DeepSeek V4.1 Flash | `deepseek-v4.1-flash` | 1,000,000 | 384,000 | Supported |
| DeepSeek V4.1 Flash Eco | `deepseek-v4.1-flash-eco` | 1,000,000 | 384,000 | Supported |
| DeepSeek V4 Flash | `deepseek-v4-flash` | 1,000,000 | 384,000 | Supported |
| DeepSeek V4 Flash Vision Exp | `deepseek-v4-flash-vision-exp` | 1,000,000 | 384,000 | Supported |
| DeepSeek V4 Pro | `deepseek-v4-pro` | 1,000,000 | 384,000 | — |
| Claude Haiku 5.5 | `claude-haiku-5.5` | 1,000,000 | 128,000 | Supported |
| GPT-6 Luna | `gpt-6-luna` | 1,050,000 | 128,000 | Supported |
| GLM-5.3 Flash | `glm-5.3-flash` | 1,000,000 | 128,000 | Supported |
| GLM-5.3 Flash-X | `glm-5.3-flashx` | 1,000,000 | 128,000 | Supported |
| Kimi K2.7 Code | `kimi-k2.7-code` | 262,144 | 262,144 | Supported |
| MiMo V2.6 Flash | `mimo-v2.6-flash` | 1,000,000 | 128,000 | Supported |
| MiMo V2.6 Pro | `mimo-v2.6-pro` | 1,000,000 | 128,000 | Supported |
| MiniMax M3.1 Flash | `minimax-m3.1-flash` | 1,000,000 | 524,288 | Supported |
| Hunyuan H4 Preview | `hy4-preview` | 1,000,000 | 64,000 | — |

Notes:

- `deepseek-v4-flash` and `deepseek-v4-flash-vision-exp` are retired IDs; the official docs say both are succeeded by DeepSeek-V4.1-Flash, so their parameters and image capability follow V4.1-Flash. `deepseek-v4-pro` is a different model, and the official price list marks its "image understanding" as unsupported.
- `deepseek-v4.1-flash-eco` is a **slow tier** on the OpenDesign side, a low-speed route for the same model; DeepSeek's vendor docs do not list this ID. Its parameters follow V4.1-Flash (window and output limit both confirmed by measurement), and its reasoning levels **lack `ultra`**: it keeps `max` but rejects `ultra`, returning 400 in all five test rounds. It is billed at the same price (input 0.3 / output 1.2 / cache read 0.006 USD per 1M tokens), but deducts from subscription quota at 0.27×, whereas V4.1-Flash is 0.5× — the "cheaper" part is in the quota multiplier, not the unit price. The vendor recommends it for batch processing.
- `minimax-m3.1-flash`'s reasoning-level set is **cut at both ends**: it does not accept `none` (the vendor docs say this ID "requires adaptive thinking"; three out of three tests returned 400), nor `ultra`; selectable levels are `minimal` through `max`. Its 524,288 output limit has no vendor figure and was bounded by measurement — 524,288 returns 200, 524,289 is rejected. The gateway also declares a `video` input, but the host's modality type only supports `text` and `image`, so this item has no place in the plugin.
- Allowed ranges for overrides: context window 1,000–10,000,000, output limit 1–1,000,000. Out-of-range values are rejected with a message, not silently clamped.
- When a request does not explicitly provide `maxTokens`, the plugin uses the output limit from the table above as `max_tokens`, **then clamps it to the actual input of this request** — the gateway requires `input + max_tokens ≤ window`, and without clamping long conversations would be rejected.
- The model row on the settings page also shows "available input", i.e. `window − max(output limit, window/4)`. When changing `max_tokens`, you can immediately see how much input you are trading for how much output.
- Reasoning levels are given per model, taken from the set the gateway actually accepts for each model; see [docs/models.md](docs/models.md). **Eight selectable values do not equal eight strengths**: according to DeepSeek's official mapping table, `minimal`/`low`, `medium`/`high`/`xhigh`, and `max`/`ultra` each collapse to the same tier, and the measured `reasoning_tokens` on the gateway also fall into exactly these three groups. The plugin keeps all eight legal values because shrinking the list would clamp the default `medium` to `low`, silently lowering the default thinking intensity.
- The plugin sends only `reasoning_effort`, not the `thinking` field from the vendor docs. The reason is measurement: this gateway **ignores** `thinking` (sending it has no effect and no error), while `reasoning_effort: none` genuinely turns off thinking — across four rounds for each of the two DeepSeek IDs, `none` gave `reasoning_tokens` of 0 in every case, while all four rounds of `thinking: disabled` were still thinking.
- **The "Image input" column comes from `MODEL_DEFAULTS` in `src/model-params.ts`**; vendor docs are the primary source, with citations listed per item in [docs/models.md](docs/models.md). The only exception is `deepseek-v4.1-flash-eco`, which has no ID in the vendor docs; that row is based on measurements (solid-color and two-color images were all recognized correctly). The chat selector, parameter parsing, and request gating all read this table, so the image capability shown in the list matches whether images can actually be sent. Text models receive placeholder text when given an image; image bytes are not sent to the gateway.

More details in [docs/models.md](docs/models.md).

## Plan structure

The Go tier costs $10/month. The official [quota page](https://open-design.ai/model-credits/) lists dollar prices for its two rolling windows, while what the plugin actually reads is the credit limit:

| Window | Quota limit (`vela` reading) | Official page price |
| --- | --- | --- |
| 5 hours | 50,000 credits | $18 |
| 7 days | 150,000 credits | $55 |

(The plugin converts to USD at 10,000 credits = $1. This rate is measured: `billing summary` reported 10000 directly on 2026-10-19, and dividing the credit delta of DeepSeek calls by the published price cost across five samples gave 10,067–11,880. The page's $18 / $55 differ from it by about 3.7×, but the **ratio** of the two sets of numbers matches (50,000:150,000 = 1:3, $18:$55 ≈ 1:3.06), indicating the page uses a different pricing basis.)

So "monthly total quota $220" is marketing language; the real hard constraints are the 5-hour and 7-day windows. The settings page converts window readings to dollars at 10,000 and uses the official $220 as the denominator, so that percentage is underestimated by about 3.7× — the percentage may be low, but the window readings themselves are accurate.

The plugin does not predict monthly consumption; it only answers an actionable question: "At the current pace, will this window run out before it resets?" The window is a hard cap, and a month is at most the sum of four weekly windows; extrapolating to numbers beyond that would only show quota that doesn't exist. See [docs/quota.md](docs/quota.md) for the detailed derivation.

## Documentation

- [Configuration reference](docs/configuration.md)
- [Models and parameters](docs/models.md)
- [Quota, usage, and plan structure](docs/quota.md)
- [Development and troubleshooting](docs/development.md)
- [Changelog](CHANGELOG.md)

## Credits

- Upstream: [EliteOtaku/dsh-opendesign-go](https://github.com/EliteOtaku/dsh-opendesign-go) (MIT). Copyright (c) 2026 EliteOtaku.
- Fork and translations: [vitorhubdev/dsh-opendesign-multi-language](https://github.com/vitorhubdev/dsh-opendesign-multi-language) (MIT).
- Visual inspiration: [Duskriver/dsh-opencode-go](https://github.com/Duskriver/dsh-opencode-go) (MIT), including the "Liquid Glass" design language (Apple iOS 26).

## License

MIT, see [LICENSE](LICENSE). Copyright (c) 2026 EliteOtaku.

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
