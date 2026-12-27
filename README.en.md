# dsh-prompt-studio

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](./LICENSE)
![DeepSeek Harness plugin](https://img.shields.io/badge/DeepSeek%20Harness-plugin-4f46e5)

**Prompt Studio — prompt rewriting and smart composer enhancements for the [DeepSeek Harness](https://github.com/deepseek-ai) web GUI, in one plugin.**

English | [简体中文](./README.md)

This repository builds on [rongxingda/dsh-prompt-enhance](https://github.com/rongxingda/dsh-prompt-enhance) and integrates the composer enhancement suite extracted from `dsh-codex-ui` as **Prompt Studio**. One package (`dsh-prompt-studio`), two groups of capabilities:

- **Prompt enhancement** — turn a rough draft into a structured prompt, compare before/after, then apply, copy, or undo.
- **Composer enhancements** — inline input prediction, input history recall, and resizable composer width handles.

> **Installation note:** This enhanced edition is distributed only from this GitHub repository and its GitHub Releases under the package name `dsh-prompt-studio`. The npm package named `dsh-prompt-enhance` is the upstream original and does not include these composer enhancements; the npm name `dsh-prompt-studio` belongs to a different, unrelated project and must not be installed from npm.

For compatibility with existing profiles, the internal plugin id, settings namespace, and API routes remain `prompt-enhance`.

---

## Features

| Capability | What you get |
|---|---|
| **Prompt enhancement** | ✨ button beside the send button or `Ctrl+Alt+E`; streaming preview; side-by-side original and rewritten text; apply back, copy, cancel, retry, and one-click undo. |
| **Fidelity guard & draft protection** | Before applying, local deterministic rules verify that code, URLs, placeholders, quoted text, paths, identifiers, and numbers/versions survive verbatim; missing or altered literals are listed and Apply is disabled. If the draft changes while enhancing, the result is review-only and never overwrites newer input. |
| **Slash command** | `/enhance <text>` rewrites text from the command plane; the result is copyable and never enters conversation history. |
| **Inline prediction** | Grey ghost suggestions while typing after a pause or on an empty composer. `Tab` accepts, `Alt+↓` cycles candidates, `Esc` dismisses. Modes: Off, Continuation only, Prediction & continuation. |
| **Prediction model** | Follow the current session by default, or choose a dedicated lightweight model (and reasoning effort) just for prediction. |
| **Input history recall** | `↑` / `↓` inside the composer browses previously submitted inputs, scoped to the current session (default) or shared across sessions in the current workspace (same cwd). |
| **Width handles** | Drag either side of the new-session composer to resize it; the width preference persists. Available even when prediction is off. |
| **Live settings** | Model routes, budgets, prompt strategy, shortcut, prediction tuning, and history scope are editable in the plugin settings page and take effect on the next request or status check without a restart. |
| **Safe by default** | Draft is never modified on failure; over-length input is rejected instead of silently truncated; credentials come from the harness LLM service. |

![The prompt enhancement preview panel: original and enhanced prompt side by side with model info, apply and copy actions](./docs/evidence-prompt-enhance-panel.png)

## Requirements

- **DeepSeek Harness**: `engines.dsh` declares `>=0.1.1-rc.2 <0.5.0-0`.
- **Integrated edition baseline**: development and tests run against DSH `0.4.0-rc.1` packages, Cordis `4.3`, and React 19.3.
- **Node.js** (building from source only): `^22.19.0 || >=24.0.0`.
- No separate API key is configured here: model calls use the providers and credentials already configured in DeepSeek Harness.

The built host and client bundles are committed under `lib/`, so installing from GitHub does not require a local build.

## Install

### From GitHub (recommended)

```bash
dsh plugin --profile web add github:kid941005/dsh-prompt-studio
# Restart dsh web (or the desktop app).
```

Replace `web` with your profile name, for example `desktop`. To pin this release, use `github:kid941005/dsh-prompt-studio#v0.4.1`, or download `dsh-prompt-studio-0.4.1.tgz` from the [latest GitHub Release](https://github.com/kid941005/dsh-prompt-studio/releases/latest) and install it locally.

### From a local checkout

```bash
git clone https://github.com/kid941005/dsh-prompt-studio.git
cd dsh-prompt-studio
npm install
npm run build
dsh plugin --profile web add link:<absolute-path-to-checkout>
# Restart dsh web.
```

### Uninstall

```bash
dsh plugin --profile web remove dsh-prompt-studio
# Restart dsh web.
```

If your DSH version leaves a stale entry behind, check the profile's `package.json` → `dsh.profile.bundles` and remove the `dsh-prompt-studio` row. Profiles installed from the pre-rename edition may still list `dsh-prompt-enhance`; remove that old row instead.

## Usage

### Prompt enhancement

1. Type a draft and click the ✨ button or press `Ctrl+Alt+E`. You can also run `/enhance <text>` from the slash menu.
2. Local guards run first: empty drafts, images-only drafts, drafts with file-reference chips, and over-length drafts are rejected with a clear message. Over-length input is never auto-truncated. A leading command chip such as `/plan` is supported: only the text after it is rewritten and the chip is restored on apply and undo.
3. The preview panel opens with a cancellable spinner. The draft stays untouched until you apply a result.
4. The result phase shows the original and enhanced prompt side by side, with model name and elapsed time. Choose **Apply** to fill it back, **Copy** to put it on the clipboard, or **Cancel** / `Esc` to discard.
5. After applying, the undo bar above the composer restores the original with one click. Undo entries live only in the current page's memory (up to 3 per session) and clear on reload/restart or when that session's composer unmounts. If you keep typing after applying, the undo entry retires so stale text cannot overwrite newer edits.
6. `/enhance <text>` renders a copyable result in the command plane and does not enter the model's context. Use the button or shortcut to enhance the composer draft itself.

**Fidelity guard and draft protection:**

- Before applying, the host extracts literals that must survive verbatim using deterministic rules (no model call): fenced code blocks, inline code (including its backticks), URLs, template/printf placeholders, quoted content (compared by inner text, so quote style may change), paths and filenames, code identifiers/CLI flags, and numbers/versions. Repeated literals are compared as a multiset.
- Missing or altered literals are listed in the panel by kind, with expected/found counts where relevant, and **Apply is disabled**. Even bypassing the disabled button cannot write the draft or push an undo entry. Copy remains available for manual review; close the panel and retry instead.
- If the draft changes while enhancing or while the preview is open (more typing, whole replacement, clearing, etc.), the panel shows a warning and blocks Apply as well; the latest draft stays untouched. Close the panel and enhance again.
- This is heuristic literal protection, not a semantic faithfulness judge, and it does not prevent the model from adding wording or new literals. Ordinary prose without protected literals passes directly. An older host that omits the report is still accepted by the client, but this check cannot run.
- A fidelity failure is returned to the panel as a reviewable result (HTTP stays 200 with the report attached) and does not count toward the upstream failure breaker. `/enhance <text>` reports it as an error with the mismatch list instead of returning a success result.

**Rewrite model routing:** explicit `provider` + `model` pair → the model recorded by the current session → the harness default model (`agent-default-model`). If none resolves a route, the panel reports an actionable error instead of guessing.

### Composer enhancements

Open the plugin settings section **Input Enhancements** (Settings → Plugins → **Prompt Studio** → Input Enhancements in the web GUI).

#### Inline prediction

- **Off** — no prediction requests are sent.
- **Continuation only** — after a typing pause, suggest how to continue at the caret.
- **Prediction & continuation** (default) — also speculate the next input on an empty composer.
- Press `Tab` to accept the ghost suggestion, `Alt+↓` to cycle candidates, and `Esc` to dismiss.
- Prediction reads bounded recent context from the current session and makes a billable LLM call. The limits are `composerMaxMessages`, `composerMaxChars`, and `composerMaxToolNotes`. Turn prediction off when you do not want that context sent to the prediction model.

#### Prediction model

Choose a route in the prediction model picker inside the Input Enhancements card. The picker is stored per browser and sent with each prediction request; its route takes precedence over the host config. The default option follows the current session.

Prediction route precedence: **per-browser picker route → `composerProvider` / `composerModel` → current session model → harness default model**.

#### Input history recall

- Press `↑` / `↓` inside the composer to browse previously submitted inputs.
- **Current session** (default) recalls only this session's inputs.
- **Current workspace** also recalls inputs from other sessions with the same working directory (cwd).
- History is stored in this browser's `localStorage` (falling back to page memory if storage is unavailable); it is not uploaded to the plugin server or saved in the Profile.

#### Width handles

The new-session composer exposes draggable handles on both sides. Width initializes to a minimum default of 640px and preserves an existing valid preference. Handles stay active while the plugin is enabled, even when prediction is off.

## Configuration

All fields live in the `prompt-enhance` settings namespace and are edited from the web GUI's plugin configuration page. Values are re-read on each request/status check, so changes apply without restarting. `enabled: false` is the master switch: it hides/disables prompt enhancement and also tears down composer enhancements, including prediction, history recall, and width handles.

### Prompt enhancement settings

| Field | Default | Description |
|---|---|---|
| `enabled` | `true` | Master switch for the whole plugin. `false` disables prompt enhancement and all composer enhancements. |
| `provider` + `model` | empty | Explicit rewrite route override. Fill both as a pair, or leave both empty to follow the current session model. |
| `temperature` | `0.3` | Rewrite sampling temperature, `0`–`1`. Low keeps the rewrite faithful. |
| `reasoningEffort` | `off` | Reasoning budget for rewrite calls: `off` / `low` / `high` / `inherit` (`inherit` omits the field and follows the model default). If a model rejects an explicit effort with `UNSUPPORTED_REASONING_EFFORT`, the call is retried once without the field. |
| `maxOutputTokens` | `8192` | Output token budget for one rewrite call. |
| `maxInputChars` | `12000` | Input cap in Unicode code points. Over-limit drafts are rejected with exact counts, never truncated. |
| `timeoutMs` | `60000` | End-to-end deadline for one rewrite call, in milliseconds. |
| `promptStyle` | `structured` | Built-in rewrite preset: `structured` (role, context, steps, format, acceptance criteria, boundaries) or `concise` (goal + deliverable + acceptance criteria required; other sections added only when needed). |
| `systemPrompt` | empty (built-in strategy) | Custom strategy text. How it combines with the built-in strategy is controlled by `strategyMode`. |
| `strategyMode` | `replace-default` | `replace-default` replaces the built-in strategy entirely. `extend-default` appends your text after the built-in strategy, keeping its hard rules. |
| `shortcut` | `Ctrl+Alt+E` | Global shortcut for prompt enhancement. Requires at least one modifier plus an alphanumeric/function key; empty disables it. |
| `maxConcurrent` | `2` | In-flight rewrite cap per host process (`1`–`16`). Extra requests answer `429` (`concurrency-limit`). |
| `rateLimitPerMinute` | `10` | Successful rewrite calls allowed per minute per host process (`1`–`600`). Extra requests answer `429` (`rate-limit`) with `Retry-After`; failed calls do not consume the window. |
| `streaming` | `true` | Stream model output into the preview. Display-only: the final applied text is still the normalized full result. Falls back to the one-shot JSON route when SSE is unavailable. |
| `contextAware` | `true` | Send bounded recent conversation history with the draft so the rewrite can resolve pronouns and constraints. Turn off for sensitive conversations. |
| `contextMaxMessages` | `8` | Number of recent `user`/`assistant` messages that may ground a rewrite (`0`–`50`). `0` sends none. |
| `contextMaxChars` | `4000` | Character budget of the history snippet (`0`–`100000`), spent newest-first. `0` sends none. |
| `trustedHosts` | `[]` | Legacy-host opt-in (`dsh <= 0.2.2`) for reverse-proxy or LAN authorities. Leave empty on `dsh >= 0.2.3`, where the host webserver authenticates routes itself. |

**Built-in rewrite strategy:** the default prompt asks for role and goal, context and constraints, executable steps, output format, acceptance criteria, and boundary conditions. Hard rules preserve intent, forbid fabrication (unknowns become explicit placeholders), require body-only output, mirror the input language, and stay within roughly 1–3× the original length. With `strategyMode: replace-default`, a custom `systemPrompt` replaces these rules entirely; use `extend-default` to keep them.

### Composer enhancement settings

| Field | Default | Description |
|---|---|---|
| `composerPrediction` | `auto` | Profile-level prediction policy: `auto` yields to a detected external prediction plugin, `on` forces the built-in predictor, `off` disables the prediction engine (history recall and width handles keep working). |
| `composerProvider` + `composerModel` | empty | Host-side dedicated route for prediction calls. Fill both as a pair, or leave both empty to follow the current session. Independent of the rewrite `provider` / `model`. |
| `composerReasoningEffort` | `inherit` | Reasoning budget for prediction: `inherit` (follow model default) / `off` / `low` / `high` / `max`. Lower effort reduces latency. |
| `composerMaxOutputTokens` | `1024` | Output token budget for one prediction call, `16`–`4096`. |
| `composerTimeoutMs` | `20000` | End-to-end deadline for one prediction call, `1000`–`120000` ms. |
| `composerMaxMessages` | `10` | Recent current-session messages prediction may read, `2`–`40`. |
| `composerMaxChars` | `8000` | Character budget of session context sent with a prediction, `500`–`40000`. |
| `composerMaxSuggestions` | `3` | Number of prediction candidates, `1`–`5`. Cycle with `Alt+↓`. |
| `composerMaxToolNotes` | `6` | Maximum tool-call notes attached to prediction context, `0`–`20`. `0` sends none. |

## Coexistence with other composer plugins

`composerPrediction` controls the built-in predictor at Profile level:

| Value | Behavior |
|---|---|
| `auto` (default) | If an active external prediction plugin is detected in the Profile — `@michengai/dsh-codex-ui` (`codex-ui-composer`) or `dsh-composer-predictions` — built-in prediction yields automatically to avoid duplicate calls and `Tab` conflicts. The settings card shows the conflicting plugin and why prediction is locked. |
| `on` | Force the built-in predictor on even when another prediction plugin is present. |
| `off` | Disable the built-in prediction engine completely. History recall and width handles continue to work. |

> **Important:** `auto` only yields the **prediction** feature. History recall and width handles still mount. If the old `@michengai/dsh-codex-ui` composer sub-plugin remains enabled, its copies of those features can render alongside this plugin's and cause duplicate hints or handles. To avoid duplicates, disable the old composer sub-plugin (or the old plugin) and keep one provider. Setting `composerPrediction: on` only forces prediction takeover; it does not prevent duplicate history/width UI.

## Privacy and security

- **Prompt rewrite data flow:** browser → your DSH host → harness LLM service → the configured provider. Nothing is sent anywhere else by the plugin. With `contextAware: true`, a bounded recent history snippet is sent alongside the draft; turn it off when the conversation contains secrets or sensitive data.
- **Prediction data flow:** when prediction is enabled and active, the browser sends the draft/caret mode plus bounded recent session context (messages and tool notes) to the selected prediction model. This can include earlier sensitive content from the conversation. Choose the prediction model deliberately and switch prediction off when that sharing is not desired. With prediction off, no prediction requests are sent.
- **History:** input history is saved in this browser's `localStorage` for that origin, not in Profile or plugin-server storage; clear site data to remove it. `Current workspace` shares entries across sessions with the same cwd in this browser.
- **Credentials:** API keys stay in the harness credential store; this plugin does not store or ask for them.
- **Route protection:** on `dsh >= 0.2.3` the host webserver authenticates registered routes. On older hosts the rewrite route is loopback-fenced by default; `trustedHosts` is an explicit legacy opt-in for reverse proxies or LAN access and should only be used behind authenticated infrastructure. Request body caps, per-process concurrency/rate limits, and origin/host checks remain in force.
- **Prompt boundaries:** rewrite drafts are framed as data and literal framing tags are neutralized. This is best-effort mitigation, not a hard security boundary.
- **Failure breaker:** three consecutive failed rewrites (timeout or upstream error) pause rewrite calls for 30 seconds with `429 cooldown`; caller cancellations do not count, and any success resets the streak. Rate-limit windows count successful calls only.

## Architecture

```text
src/
├── index.ts                  host apply(): settings schema, rewrite route/command, composer mount
├── config.ts                 prompt-enhance config schema, defaults, validation
├── prompts.ts / enhancer.ts  rewrite strategy, ctx.llm call, normalization, errors
├── enhance-routes.ts         POST /prompt-enhance/enhance and /enhance-stream
├── enhance-command.ts        /enhance slash command
├── orchestrate.ts / context.ts / loopback.ts / http.ts / sse.ts
├── shared/                   protocol, normalization, validation; fidelity.ts is the deterministic guard
├── composer/                 composer enhancement host half
│   ├── host.ts               status/models routes + prediction engine lifecycle
│   ├── config.ts             composer* config mapping and conflict-yield decision
│   ├── composer-prediction.ts prediction/stream endpoints, context assembly, model calls
│   ├── composer-models.ts    prediction model catalog
│   ├── composer-prediction-format.ts / business-api.ts
│   └── host-services.ts / profile-resolver.ts
└── client/                   browser half
    ├── index.tsx             prompt-enhance slots, settings mirror, shortcut; optional composer mount
    ├── EnhanceButton.tsx / ResultPanel.tsx / UndoBar.tsx / ui-state.ts
    ├── enhance-client.ts / undo-stack.ts / settings.ts / shortcut.ts / locales.ts / styles.ts
    └── input-enhance/        composer enhancement browser half (own locale namespace)
        ├── InputEnhanceSettingsSection.tsx / locales.ts / host-icons.ts / section-card-styles.ts
        └── composer/         optional mount entry, prediction overlay/state, model picker,
                              settings card, history dock/scope/keyboard, width handles/styles
```

**One entry, optional mounts.** Host `inject` stays `['llm']`; composer routes attach through `ctx.inject(['webServer'])` and never make webserver a hard dependency. Client `inject` stays `[]`; composer features attach through optional `ctx.inject([...])` and own locale namespace `dsh-input-enhance`, while prompt enhancement keeps `prompt-enhance`. Missing optional services degrade with a warning instead of breaking the other half.

**Endpoints:** `POST /prompt-enhance/enhance`, `POST /prompt-enhance/enhance-stream`, `/enhance`, and under `/api/dsh-input-enhance`: `GET /composer`, `GET /composer/models`, `POST /composer/prediction`, `POST /composer/prediction/stream`.

**Build outputs:** `lib/index.js` (host, ESM, package imports kept external), `lib/index.js.map`, and `lib/client.js` (browser bundle in the `window.__ModuleLoader__.load({ id, factory })` envelope expected by DSH web). Built artifacts are committed so GitHub installs need no build step.

## Development

```bash
npm install
npm run typecheck     # tsc --noEmit
npm test              # vitest: unit, HTTP route, React component, integration suites
npm run build         # typecheck + host and client bundles
npm run watch         # esbuild watch for both halves
npm run smoke         # after build: load lib/ and smoke host routes/config switching + client slots
```

`npm run watch` rebuilds `lib/`; reload the web GUI for client changes. Host-half changes require restarting `dsh web` / the desktop app. For linked development installs, use `dsh plugin --profile <name> add link:<checkout>`.

**Current verification:** `npm run typecheck` passes; `npm test` passes 28 test files / 340 cases; `npm run build` succeeds; `npm run smoke` prints `HOST_SMOKE_OK` and `CLIENT_SMOKE_OK` after mounting all six expected slots. The integration suite covers `composer*` defaults/mapping/validation, status and model endpoints, `auto`/`on`/`off` conflict yielding, live switching, master-switch shutdown, invalid live config recovery, and missing-webserver tolerance. This README does not claim real-desktop verification of the integrated edition; use the checklist below in your Profile.

## Troubleshooting

| Symptom | What to check |
|---|---|
| Enhance button missing or shortcut dead | Is the plugin installed and DSH restarted? Is `enabled` true? Check the browser console for apply errors. |
| `No model resolved` for rewrite | Fill `provider` + `model` as a pair, send a message in the current session first, or configure the harness default model. |
| No prediction suggestions | Check that `enabled` is true, the card's prediction mode is not Off, and the plugin is not yielding under `composerPrediction: auto`. Set `on` to take over, or disable the competing plugin. |
| History hints or width handles appear twice | The old `dsh-codex-ui` composer sub-plugin is likely still active. `auto` only yields prediction; disable the old composer sub-plugin or old plugin. |
| Authentication or provider errors | The panel's detail line carries the upstream message. Check the provider API key and model route in the harness settings. |
| `429 cooldown` | Three consecutive failed rewrites triggered a 30-second breaker. Fix the route/key, then retry after the advertised wait. |
| `429 rate-limit` without failures | The per-minute successful-call cap was reached, or multiple processes/profiles mount the plugin and each counts independently. Raise `rateLimitPerMinute` or wait for the window. |
| Poor rewrites with a custom prompt | `strategyMode: replace-default` replaces the built-in hard rules. Include them in your prompt or switch to `extend-default`. |

## Manual smoke checklist

After installing and restarting DSH:

1. Plugin configuration shows the **Prompt Studio** settings section with all `composer*` fields.
2. The ✨ button sits beside the send button; `Ctrl+Alt+E` triggers the same flow.
3. Empty input shows a refusal panel; a valid draft shows a streaming preview with model info; Apply fills back; Undo restores; Copy works.
4. `/enhance <text>` renders a copyable result without touching conversation history.
5. Settings → Plugins → **Prompt Studio** → Input Enhancements shows prediction modes, the prediction model picker, and history scope.
6. A typing pause shows a ghost suggestion; `Tab` accepts, `Alt+↓` cycles, `Esc` dismisses; switching to Off stops suggestions.
7. `↑` / `↓` recalls this session's history; after switching to Current workspace, inputs from other sessions with the same cwd are recalled too.
8. Both sides of the new-session composer expose width handles; dragging resizes the input area and the preference persists.
9. With an old prediction plugin still enabled, default `composerPrediction: auto` yields prediction and the card explains the conflict; `on` forces this plugin's prediction.
10. With the old `dsh-codex-ui` composer still enabled, check for duplicate history/width UI; disable the old composer sub-plugin if present.
11. Enhance a draft containing a version, path, or inline code: if the result alters those literals, the panel lists the differences and Apply is disabled. Editing the draft while the preview is open blocks Apply too, leaving the latest draft untouched.

## Credits and license

This project is based on [`rongxingda/dsh-prompt-enhance`](https://github.com/rongxingda/dsh-prompt-enhance). The composer enhancements were extracted from `dsh-codex-ui` and integrated into the same `prompt-enhance` entry. Plugin structure and the loopback/settings patterns follow the DSH plugin conventions acknowledged by upstream, including [`@linxin666/dsh-tool-describe-image`](https://www.npmjs.com/package/@linxin666/dsh-tool-describe-image).

Licensed under [Apache-2.0](./LICENSE).
