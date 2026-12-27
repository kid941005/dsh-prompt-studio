# dsh-prompt-studio

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](./LICENSE)
![DeepSeek Harness plugin](https://img.shields.io/badge/DeepSeek%20Harness-plugin-4f46e5)

**Prompt Studio（提示词工作台）——面向 [DeepSeek Harness](https://github.com/deepseek-ai) Web GUI 的提示词增强与智能输入框增强插件，一个包全部搞定。**

简体中文 | [English](./README.en.md)

本仓库基于 [rongxingda/dsh-prompt-enhance](https://github.com/rongxingda/dsh-prompt-enhance)，并把从 `dsh-codex-ui` 抽取的输入框增强套件整合进来，命名为 **Prompt Studio（提示词工作台）**。仍然只有一个包（`dsh-prompt-studio`），提供两类能力：

- **提示词增强**：把粗糙草稿重写为结构化提示词，先对比原文与结果，再回填、复制或撤销。
- **输入框增强**：智能输入预测、输入历史召回，以及可拖动的输入框宽度手柄。

> **安装说明：** 本增强版只从当前 GitHub 仓库及其 GitHub Release 分发，包名为 `dsh-prompt-studio`。npm 上名为 `dsh-prompt-enhance` 的包是上游原版，不包含这些输入框增强功能；npm 上的 `dsh-prompt-studio` 则属于另一个无关项目，请勿从 npm 安装。

为兼容已有 Profile，内部插件 id、设置命名空间和 API 路由仍保留为 `prompt-enhance`。

---

## 功能一览

| 能力 | 说明 |
|---|---|
| **提示词增强** | 发送按钮旁的 ✨ 按钮或 `Ctrl+Alt+E` 触发；流式预览；原文与增强结果并排对比；支持回填、复制、取消、重试和一键撤销。 |
| **保真校验与草稿保护** | 回填前用本地确定性规则核对代码、链接、占位符、引号内容、路径、标识符和数字/版本是否逐字保留；缺失或改动时列出差异并禁用回填。增强期间草稿若有改动，结果只供查看，绝不覆盖最新输入。 |
| **斜杠命令** | `/enhance <文本>` 在命令面板中重写文本，结果可复制，不会写入对话历史。 |
| **智能输入预测** | 打字停顿后在光标处显示灰色续写建议，空输入框也能推测下一段输入。`Tab` 采纳，`Alt+↓` 切换候选，`Esc` 忽略。模式：关闭、仅续写、推测+续写。 |
| **预测调用模型** | 默认跟随当前会话，也可以只为预测选择专属的轻量模型和推理档位。 |
| **输入历史召回** | 在输入框内按 `↑` / `↓` 翻阅历史输入。范围可选当前会话（默认），或与同一工作区（相同 cwd）的会话共享。 |
| **输入框宽度手柄** | 拖动新会话输入框两侧的手柄调整宽度，偏好会被记住；即使关闭预测也仍然可用。 |
| **实时设置** | 模型路由、预算、改写策略、快捷键、预测参数、历史范围都可以在插件设置页修改，下一次请求/状态检查即生效，无需重启。 |
| **默认更安全** | 失败不会改动草稿；超长输入直接拒绝而不是悄悄截断；凭据全部来自 Harness 的 LLM 服务。 |

![提示词增强预览面板：原文与增强结果并排对比，显示模型信息与回填、复制操作](./docs/evidence-prompt-enhance-panel.png)

## 环境要求

- **DeepSeek Harness**：`engines.dsh` 声明为 `>=0.1.1-rc.2 <0.5.0-0`。
- **集成版验证基线**：开发与测试基于 DSH `0.4.0-rc.1` 系列包、Cordis `4.3` 和 React 19.3。
- **Node.js**（仅源码构建需要）：`^22.19.0 || >=24.0.0`。
- 不需要在这里额外填写 API Key：模型调用使用 DeepSeek Harness 中已经配置好的 provider 与凭据。

Host 与 Client 的构建产物已提交在 `lib/` 中，因此从 GitHub 安装无需本地构建。

## 安装

### 从 GitHub 安装（推荐）

```bash
dsh plugin --profile web add github:kid941005/dsh-prompt-studio
# 重启 dsh web（或桌面应用）
```

把 `web` 换成你的 Profile 名称，例如 `desktop`。需要固定到本次发布时，可改用 `github:kid941005/dsh-prompt-studio#v0.4.1`，或从 [GitHub Release](https://github.com/kid941005/dsh-prompt-studio/releases/latest) 下载 `dsh-prompt-studio-0.4.1.tgz` 后本地安装。

### 从本地检出安装

```bash
git clone https://github.com/kid941005/dsh-prompt-studio.git
cd dsh-prompt-studio
npm install
npm run build
dsh plugin --profile web add link:<本地仓库绝对路径>
# 重启 dsh web
```

### 卸载

```bash
dsh plugin --profile web remove dsh-prompt-studio
# 重启 dsh web
```

如果你的 DSH 版本卸载后仍有残留条目，请检查 Profile 的 `package.json` → `dsh.profile.bundles`，删除其中的 `dsh-prompt-studio` 行。从改名前的增强版安装的 Profile 可能仍列着 `dsh-prompt-enhance`，此时删除旧行即可。

## 使用方法

### 提示词增强

1. 输入草稿，点击 ✨ 按钮或按 `Ctrl+Alt+E`；也可以在斜杠菜单运行 `/enhance <文本>`。
2. 先执行本地检查：空输入、只有附件、包含文件引用 chip、超过长度上限的草稿都会收到明确提示。超长内容绝不会自动截断。开头的命令 chip（例如 `/plan`）受支持：只重写命令后面的正文，回填和撤销时会还原该 chip。
3. 预览面板打开并显示可取消的加载状态。在你点击回填之前，草稿始终保持不变。
4. 结果阶段并排显示原文与增强结果，以及模型名和耗时。可选择 **回填到输入框**、**复制结果**，或 **取消** / `Esc` 放弃。
5. 回填后，输入框上方的撤销栏可一键恢复原文。撤销记录只保存在当前页面内存中（每个会话最多 3 条），刷新、重启或该会话的输入区卸载后清空。回填后如果继续输入，旧撤销记录会失效，避免过期文本覆盖新编辑。
6. `/enhance <文本>` 在命令面板中显示可复制的结果，不会进入模型上下文。要增强输入框里的草稿本身，请使用按钮或快捷键。

**保真校验与草稿保护：**

- 回填前，宿主用确定性规则（不调用模型）从原稿提取需要逐字保留的字面量：围栏代码块、行内代码（含反引号）、链接、模板/printf 占位符、引号内容（比较引号内文，允许更换引号样式）、路径与文件名、代码标识符/CLI 参数、数字与版本。同一字面量按出现次数比较。
- 增强结果中缺失或被改动的项会在面板中按类型列出，并标出应有/实有次数；**回填按钮被禁用**，即使绕过禁用点击也不会写入草稿或产生撤销记录。仍可复制结果自行核对，或关闭面板后重试。
- 若增强期间或预览打开后草稿发生变化（继续输入、整段替换、清空等），面板会显示警告并同样禁止回填，当前草稿保持不变。请关闭面板后重新增强。
- 这是启发式字面量保护，不判断语义是否忠实，也不阻止模型新增文字或字面量；普通自然语言草稿没有受保护字面量时直接放行。旧的宿主若未返回保真报告，客户端仍兼容但无法执行这项检查。
- 保真失败只作为可审阅的结果返回给面板（HTTP 仍为 200 并附带报告），不计入上游失败熔断；`/enhance <文本>` 则把它显示为错误和差异清单，不当作成功结果返回。

**改写模型路由顺序：** 显式配置的 `provider` + `model` → 当前会话记录的模型 → Harness 默认模型（`agent-default-model`）。如果三者都无法确定路由，面板会给出可操作的错误提示，而不是猜测模型。

### 输入框增强

在插件设置中打开 **输入框增强**（Web GUI：设置 → 插件配置 → **提示词工作台** → 输入框增强）。

#### 智能输入预测

- **关闭**：不发送任何预测请求。
- **仅续写**：打字停顿后，在光标处提示如何继续输入。
- **推测+续写**（默认）：同时在空输入框上推测下一段输入。
- 按 `Tab` 采纳灰色建议，`Alt+↓` 切换候选，`Esc` 忽略。
- 预测会读取当前会话中有限范围的近期上下文，并产生一次计费的 LLM 调用。范围由 `composerMaxMessages`、`composerMaxChars` 和 `composerMaxToolNotes` 限制。不希望对预测模型发送会话上下文时，请关闭预测。

#### 预测调用模型

在「输入框增强」卡片的预测模型选择器中选择路由。选择结果按浏览器保存在本地，并在每次预测请求中携带；它的优先级高于 Host 配置。默认选项是「跟随当前会话」。

预测路由优先级：**浏览器选择器路由 → `composerProvider` / `composerModel` → 当前会话模型 → Harness 默认模型**。

#### 历史召回范围

- 在输入框内按 `↑` / `↓` 翻阅之前提交过的输入。
- **当前会话**（默认）：只召回当前会话的历史输入。
- **当前工作区**：同时召回同一工作目录（cwd）下其他会话的历史输入。
- 历史记录保存在当前浏览器的 `localStorage` 中（存储不可用时回退到页面内存），不会上传到插件服务端，也不写入 Profile 配置。

#### 输入框宽度手柄

新会话输入框两侧提供可拖动的手柄。宽度初始最小默认值为 640px，已有的有效偏好不会被重置。只要插件处于启用状态，即使关闭预测，手柄也保持可用。

## 配置

所有字段都属于 `prompt-enhance` 设置命名空间，在 Web GUI 的插件配置页编辑。每次请求/状态检查都会重新读取配置，因此修改后无需重启。`enabled: false` 是总开关：它隐藏并停用提示词增强，同时卸载全部输入框增强，包括预测、历史召回和宽度手柄。

### 提示词增强配置

| 字段 | 默认值 | 说明 |
|---|---|---|
| `enabled` | `true` | 整个插件的总开关。设为 `false` 会同时停用提示词增强与全部输入框增强。 |
| `provider` + `model` | 空 | 显式指定改写路由。必须成对填写；两项都留空则跟随当前会话模型。 |
| `temperature` | `0.3` | 改写采样温度，`0`–`1`。较低值让改写更忠实于原文。 |
| `reasoningEffort` | `off` | 改写调用的推理预算：`off` / `low` / `high` / `inherit`（`inherit` 不发送该字段，跟随模型默认值）。如果模型以 `UNSUPPORTED_REASONING_EFFORT` 拒绝显式档位，会自动去掉该字段重试一次。 |
| `maxOutputTokens` | `8192` | 单次改写调用的输出 token 上限。 |
| `maxInputChars` | `12000` | 输入字符上限，按 Unicode 码点计数。超长草稿会带着实际字符数与上限被拒绝，绝不自动截断。 |
| `timeoutMs` | `60000` | 单次改写调用的端到端超时，单位毫秒。 |
| `promptStyle` | `structured` | 内置改写预设：`structured`（角色、背景、步骤、输出格式、验收标准、边界条件）或 `concise`（必含目标与交付物、验收标准，其余部分按需添加）。 |
| `systemPrompt` | 空（使用内置策略） | 自定义策略文本，与内置策略如何组合由 `strategyMode` 决定。 |
| `strategyMode` | `replace-default` | `replace-default` 完全替换内置策略；`extend-default` 把自定义文本追加在内置策略之后，保留内置硬性规则。 |
| `shortcut` | `Ctrl+Alt+E` | 提示词增强的全局快捷键。至少需要一个修饰键加一个字母数字/功能键；留空则禁用。 |
| `maxConcurrent` | `2` | 单个 Host 进程内允许的并发改写数（`1`–`16`）。超出返回 `429`（`concurrency-limit`）。 |
| `rateLimitPerMinute` | `10` | 单个 Host 进程每分钟允许的成功改写次数（`1`–`600`）。超出返回 `429`（`rate-limit`）并带 `Retry-After`；失败调用不占用窗口。 |
| `streaming` | `true` | 把模型输出流式显示在预览面板中。仅用于显示：最终回填的仍是归一化后的完整结果。环境不支持 SSE 时自动回退到一次性 JSON 路由。 |
| `contextAware` | `true` | 把有限范围的近期对话历史与草稿一起发送，帮助改写解析代词和补充约束。敏感会话请关闭。 |
| `contextMaxMessages` | `8` | 可用于改写的近期 `user`/`assistant` 消息条数（`0`–`50`）。`0` 表示不发送历史。 |
| `contextMaxChars` | `4000` | 历史片段的字符预算（`0`–`100000`），按由新到旧填充。`0` 表示不发送历史。 |
| `trustedHosts` | `[]` | 旧版 Host（`dsh <= 0.2.2`）的显式反代/局域网主机白名单。`dsh >= 0.2.3` 请保持为空，由 Host Web 服务器统一鉴权。 |

**内置改写策略：** 默认提示词要求模型按需补齐角色与目标、背景与约束、可执行步骤、输出格式、验收标准和边界条件。硬性规则要求保留原意、禁止编造（未知信息写成明确占位符）、只输出正文、沿用输入语言，并把长度控制在原文约 1–3 倍以内。使用 `strategyMode: replace-default` 时，自定义 `systemPrompt` 会完全替换这些规则；想保留它们请改用 `extend-default`。

### 输入框增强配置

| 字段 | 默认值 | 说明 |
|---|---|---|
| `composerPrediction` | `auto` | Profile 级预测策略：`auto` 在检测到外部预测插件时自动避让；`on` 强制启用内置预测；`off` 关闭预测引擎（历史召回与宽度手柄继续工作）。 |
| `composerProvider` + `composerModel` | 空 | Host 侧为预测调用准备的专属路由。必须成对填写；都留空则跟随当前会话。与改写用的 `provider` / `model` 相互独立。 |
| `composerReasoningEffort` | `inherit` | 预测调用的推理预算：`inherit`（跟随模型默认）/ `off` / `low` / `high` / `max`。档位越低延迟通常越低。 |
| `composerMaxOutputTokens` | `1024` | 单次预测调用的输出 token 上限，`16`–`4096`。 |
| `composerTimeoutMs` | `20000` | 单次预测调用的端到端超时，`1000`–`120000` 毫秒。 |
| `composerMaxMessages` | `10` | 预测可读取的当前会话近期消息条数，`2`–`40`。 |
| `composerMaxChars` | `8000` | 随预测请求发送的会话上下文字符预算，`500`–`40000`。 |
| `composerMaxSuggestions` | `3` | 预测候选数量，`1`–`5`，可用 `Alt+↓` 循环切换。 |
| `composerMaxToolNotes` | `6` | 附加到预测上下文的工具调用记录数量上限，`0`–`20`；`0` 表示不发送。 |

## 与其他输入框插件共存

`composerPrediction` 在 Profile 级别控制内置预测器：

| 取值 | 行为 |
|---|---|
| `auto`（默认） | 如果检测到 Profile 中启用了外部预测插件——`@michengai/dsh-codex-ui`（`codex-ui-composer`）或 `dsh-composer-predictions`——内置预测会自动避让，避免重复调用和 `Tab` 冲突。设置卡片会显示冲突插件及预测被锁定的原因。 |
| `on` | 即使存在其他预测插件，也强制启用本插件的预测器。 |
| `off` | 完全关闭内置预测引擎。历史召回与宽度手柄继续工作。 |

> **注意：** `auto` 只避让 **预测** 功能，历史召回和宽度手柄仍会挂载。如果旧的 `@michengai/dsh-codex-ui` composer 子插件仍处于启用状态，它的同类功能会与本插件同时渲染，可能出现重复的历史提示或宽度手柄。要避免重复，请停用旧的 composer 子插件（或整个旧插件），只保留一个提供方。设置 `composerPrediction: on` 只会强制接管预测，并不会消除重复的历史/宽度界面。

## 隐私与安全

- **提示词改写数据流：** 浏览器 → 你自己的 DSH Host → Harness LLM 服务 → 已配置的模型提供方，插件不会把数据发往其他位置。`contextAware: true` 时，有限范围的近期历史会随草稿一起发送；对话含密钥或敏感信息时请关闭。
- **预测数据流：** 预测启用且生效时，浏览器会把草稿/光标模式以及有限范围的近期会话上下文（消息与工具记录）发送给选定的预测模型。其中可能包含此前对话里的敏感内容。请谨慎选择预测模型，不希望共享时关闭预测。预测关闭后不会发送任何预测请求。
- **历史记录：** 输入历史保存在当前浏览器的 `localStorage`（按站点源隔离），不写入 Profile 或插件服务端存储；清除站点数据即可删除。「当前工作区」在同一浏览器的相同 cwd 会话间共享这些记录。
- **凭据：** API Key 始终保存在 Harness 凭据库中，本插件不存储也不索要密钥。
- **路由保护：** `dsh >= 0.2.3` 由 Host Web 服务器对注册路由统一鉴权。旧版 Host 的改写路由默认只允许回环地址；`trustedHosts` 是面向反向代理或局域网访问的旧版显式开关，只应部署在带鉴权的基础设施后面。请求体上限、单进程并发/速率限制、Origin/Host 检查仍然生效。
- **提示词边界：** 改写草稿会被框定在数据标签内，字面标签会被中和。这是尽力而为的缓解措施，不是强安全边界。
- **失败熔断：** 连续 3 次改写失败（超时或上游错误）会暂停改写调用 30 秒并返回 `429 cooldown`；调用方主动取消不计入，任何一次成功都会清零。每分钟速率窗口只统计成功调用。

## 架构

```text
src/
├── index.ts                  Host 入口：设置 schema、改写路由/命令、挂载输入框增强
├── config.ts                 prompt-enhance 配置 schema、默认值、校验
├── prompts.ts / enhancer.ts  改写策略、ctx.llm 调用、归一化与错误映射
├── enhance-routes.ts         POST /prompt-enhance/enhance 与 /enhance-stream
├── enhance-command.ts        /enhance 斜杠命令
├── orchestrate.ts / context.ts / loopback.ts / http.ts / sse.ts
├── shared/                   协议、归一化、校验；fidelity.ts 为确定性保真校验
├── composer/                 输入框增强 Host 半区
│   ├── host.ts               状态/模型路由 + 预测引擎生命周期
│   ├── config.ts             composer* 配置映射与冲突避让决策
│   ├── composer-prediction.ts 预测/流式端点、上下文组装、模型调用
│   ├── composer-models.ts    预测模型目录
│   ├── composer-prediction-format.ts / business-api.ts
│   └── host-services.ts / profile-resolver.ts
└── client/                   浏览器半区
    ├── index.tsx             prompt-enhance 插槽、设置镜像、快捷键；可选挂载输入框增强
    ├── EnhanceButton.tsx / ResultPanel.tsx / UndoBar.tsx / ui-state.ts
    ├── enhance-client.ts / undo-stack.ts / settings.ts / shortcut.ts / locales.ts / styles.ts
    └── input-enhance/        输入框增强浏览器半区（独立语言命名空间）
        ├── InputEnhanceSettingsSection.tsx / locales.ts / host-icons.ts / section-card-styles.ts
        └── composer/         可选挂载入口、预测浮层与状态、模型选择器、设置卡片、
                              历史停靠栏/范围/键盘、宽度手柄与样式
```

**一个入口，可选挂载。** Host 的 `inject` 仍为 `['llm']`；输入框增强路由通过 `ctx.inject(['webServer'])` 挂载，不会让 webserver 变成硬依赖。客户端 `inject` 仍为 `[]`；输入框增强通过可选 `ctx.inject([...])` 挂载，使用自己的语言命名空间 `dsh-input-enhance`，提示词增强继续使用 `prompt-enhance`。缺少可选服务时只记录警告并降级，不会破坏另一部分功能。

**端点：** `POST /prompt-enhance/enhance`、`POST /prompt-enhance/enhance-stream`、`/enhance`；以及 `/api/dsh-input-enhance` 下的 `GET /composer`、`GET /composer/models`、`POST /composer/prediction`、`POST /composer/prediction/stream`。

**构建产物：** `lib/index.js`（Host，ESM，依赖保持 external）、`lib/index.js.map`、`lib/client.js`（浏览器半区，打包为 DSH Web 期望的 `window.__ModuleLoader__.load({ id, factory })` 外壳）。产物随仓库提交，因此从 GitHub 安装不需要构建。

## 开发

```bash
npm install
npm run typecheck     # tsc --noEmit
npm test              # vitest：单元、HTTP 路由、React 组件与集成测试
npm run build         # 类型检查 + 构建 Host 与 Client
npm run watch         # esbuild 同时监听两端构建
npm run smoke         # 构建后加载 lib/，冒烟 Host 路由/配置切换与客户端插槽挂载
```

`npm run watch` 会重建 `lib/`；客户端改动需重新加载 Web GUI，Host 改动需重启 `dsh web` / 桌面应用。本地 link 开发安装可使用 `dsh plugin --profile <名称> add link:<仓库路径>`。

**当前验证结果：** `npm run typecheck` 通过；`npm test` 通过 28 个测试文件 / 340 个用例；`npm run build` 成功；`npm run smoke` 在挂载全部 6 个预期插槽后输出 `HOST_SMOKE_OK` 与 `CLIENT_SMOKE_OK`。集成测试覆盖 `composer*` 默认值/映射/校验、状态与模型端点、`auto`/`on`/`off` 冲突避让、热切换、总开关停机、无效实时配置恢复以及缺少 webserver 时的容错。本 README 不声称集成版已在真实桌面完成运行验证，请在您的 Profile 中按下面的清单手工冒烟。

## 故障排查

| 现象 | 检查项 |
|---|---|
| 没有增强按钮或快捷键无效 | 插件是否已安装并重启 DSH？`enabled` 是否为 `true`？查看浏览器控制台是否有挂载错误。 |
| 改写提示 `No model resolved` | 成对填写 `provider` + `model`，先在当前会话发一条消息，或配置 Harness 默认模型。 |
| 没有预测建议 | 检查 `enabled` 是否为 `true`、设置卡片中的预测模式是否被设为关闭、以及插件是否在 `composerPrediction: auto` 下自动避让。可改为 `on` 接管，或停用冲突插件。 |
| 历史提示或宽度手柄出现两份 | 多半是旧的 `dsh-codex-ui` composer 子插件仍启用。`auto` 只避让预测；请停用旧 composer 子插件或整个旧插件。 |
| 鉴权或模型提供方报错 | 面板的详情行会显示上游原始信息。检查 Harness 设置里的 provider API Key 与模型路由。 |
| `429 cooldown` | 连续 3 次改写失败触发了 30 秒熔断。修正路由/密钥后按提示等待再重试。 |
| 没有失败却遇到 `429 rate-limit` | 达到了每分钟成功调用上限，或多个进程/Profile 各自挂载并独立计数。调高 `rateLimitPerMinute` 或等待窗口重置。 |
| 自定义提示词后改写质量变差 | `strategyMode: replace-default` 会替换内置硬性规则。把规则写进自定义提示词，或改用 `extend-default`。 |

## 安装后手工冒烟清单

安装并重启 DSH 后：

1. 插件配置中出现 **提示词工作台** 设置区，并显示全部 `composer*` 字段。
2. ✨ 按钮位于发送按钮旁；`Ctrl+Alt+E` 触发相同流程。
3. 空输入显示拒绝提示；有效草稿显示流式预览与模型信息；回填生效；撤销可恢复原文；复制可用。
4. `/enhance <文本>` 返回可复制结果，且不写入对话历史。
5. 设置 → 插件配置 → **提示词工作台** → 输入框增强 显示预测三档、预测模型选择器和历史召回范围。
6. 打字停顿后出现灰色建议；`Tab` 采纳、`Alt+↓` 切换、`Esc` 忽略；切到关闭后不再请求建议。
7. 输入框内 `↑` / `↓` 可召回当前会话历史；切到「当前工作区」后，同 cwd 的其他会话输入也能召回。
8. 新会话输入框两侧显示宽度手柄；拖动可调整宽度且偏好会保留。
9. 旧预测插件仍启用时，默认 `composerPrediction: auto` 会避让预测，设置卡片说明冲突原因；设为 `on` 可强制启用本插件预测。
10. 旧 `dsh-codex-ui` composer 仍启用时，检查是否存在重复的历史/宽度界面；如有请停用旧 composer 子插件。
11. 用含版本号、路径或行内代码的草稿增强：若结果改动了这些字面量，面板列出差异且回填被禁用；预览打开后继续编辑草稿，回填同样被阻止且最新草稿保持不变。

## 致谢与许可

本项目基于 [`rongxingda/dsh-prompt-enhance`](https://github.com/rongxingda/dsh-prompt-enhance)。输入框增强抽取自 `dsh-codex-ui`，并整合进同一个 `prompt-enhance` 入口。插件结构与回环/设置模式沿用上游致谢的 DSH 插件约定，包括 [`@linxin666/dsh-tool-describe-image`](https://www.npmjs.com/package/@linxin666/dsh-tool-describe-image)。

基于 [Apache-2.0](./LICENSE) 许可发布。
