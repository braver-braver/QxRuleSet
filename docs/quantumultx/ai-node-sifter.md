# AI 安全节点筛选与可用性检测（v0.4.0）

核心脚本：
- 节点筛选与自动选路：[`quantumultX/scripts/ai-node-sifter.js`](../../quantumultX/scripts/ai-node-sifter.js)（`v0.4.0`）
- 人工综合诊断面板：[`quantumultX/scripts/streaming-ui-check.js`](../../quantumultX/scripts/streaming-ui-check.js)（`v3.6.0`）

## 目标

普通的 `available` 或 `url-latency-benchmark` 只能判断节点是否可联网、延迟是否合适，不能判断该出口是否真正被 OpenAI (ChatGPT)、Claude (Anthropic) 或 Gemini (Google) 接受。

AI 安全节点筛选脚本提供服务级可用性验证与 fail-closed 保护：
- **三家主流 AI 独立策略与安全池**（macOS 与 iOS 均已拆分，互不牵连）。
- **默认 fail-closed（`reject`）**：验证不通过、地区受限或结果不确定时，不回退到全球代理或直连。
- **稳定性优先**：当前节点仍验证通过时保持不切换，不会因轻微延迟波动频繁更换出口 IP。

> 该机制用于降低误走不受支持出口的风险，不构成任何账号安全或封禁保证。

## 策略结构

macOS 与 iOS 均采用三家独立 AI 出口 + 独立人机验证策略：

```text
openai.list          → OpenAi服务   → 🤖 OpenAI安全节点
claude.list          → ClaudeAi服务 → 🧠 Claude安全节点
gemini.list          → Gemini       → ✨ Gemini安全节点（iOS 同时承接 antigravity.list）
challenges.cloudflare.com → AI人机验证 → 与当前主力 AI 安全节点对齐
```

三个候选池均通过 `server-tag-regex` 仅预筛 **US / GB / JP / SG / TW**（严格排除香港、中国大陆、俄罗斯及套餐/官网等非节点标签），首项固定为 `reject`。

- **iOS**：ChatGPT (`OpenAI`) 为主力，启用每日两次（`03:15`、`15:15`）自动复核；`OpenAI / Gemini / Claude` 均提供手动 `event-interaction` 筛选按钮。
- **macOS**：保持固定出口优先，仅提供 `Claude / OpenAI / Gemini` 三个纯手动 `event-interaction` 筛选按钮，不设定时或网络事件自动切点。

## 2026 三家 AI 节点可用性检测方式

所有探测均通过 `opts: { policy: node }` 指定待测节点直接发起，不依赖当前分流状态，也**不使用真实 API Key**。

### 1. 真实出口地区校验（所有服务前置步骤）

只信任真实出口观测，不轻信节点名称；仅允许 `US / GB / JP / SG / TW`：
- **OpenAI**：`https://chatgpt.com/cdn-cgi/trace` → 备选 `api.openai.com/cdn-cgi/trace`、`cp.cloudflare.com/cdn-cgi/trace`
- **Claude**：`https://claude.ai/cdn-cgi/trace` → 备选 `cp.cloudflare.com/cdn-cgi/trace`
- **Gemini**：`https://cp.cloudflare.com/cdn-cgi/trace` → 备选 `cloudflare.com/cdn-cgi/trace`、`www.cloudflare.com/cdn-cgi/trace`、`ipwho.is`、`ipapi.co`

### 2. ChatGPT / OpenAI（Web + Mobile App + API）

1. **Web 探测**：`GET https://chatgpt.com`（`redirection: false`）
   - HTTP `451` 或显式地区受限文案 → `FAIL`
   - 若遇到 Cloudflare Managed Challenge（`cf-mitigated: challenge` 或验证页 `<title>`），不直接误判失败，转入 **ChatGPT App 状态探测**：
     - `GET https://ios.chat.openai.com/public-api/mobile/server_status/v1`
     - 返回 `451` / 地区受限 → `FAIL`；返回 `200` 且具备合法 JSON `status` 字段 → 继续 API 探测；否则 `UNCERTAIN`
   - 非挑战的普通 `403` 或不可信第三方跳转 → `UNCERTAIN`
2. **API 结构化探测**：`GET https://api.openai.com/v1/models`（携带无效测试 Bearer Key）
   - 必须返回 OpenAI 官方结构化 `401`（`error.code === "invalid_api_key"`）或合法 `200` 模型列表才判定 `PASS`；普通网关 401/403/429 均为 `UNCERTAIN`。

### 3. Claude / Anthropic（Web + 官方地区重定向 + API）

1. **Web 探测**：`GET https://claude.ai`（`redirection: false`）
   - HTTP `451`、`<title>App unavailable in region...</title>`、或重定向到 `/app-unavailable-in-region`（含 `claude.ai` / `claude.com` / `anthropic.com`）→ 直接判定 `FAIL`
   - 仅允许第一方 HTTPS 跳转（`claude.ai`、`claude.com`、`anthropic.com`、`clau.de`、`anthropic.auth0.com`），并排除挑战与地区不可用路径
   - 若命中 Cloudflare Managed Challenge，落入下方严格 Anthropic API 探测（避免在干净家宽节点上产生误杀）
2. **API 结构化探测**：只读 `GET https://api.anthropic.com/v1/models`（携带 `anthropic-version: 2023-06-01` 与无效测试 `x-api-key`）
   - 仅接受 Anthropic 官方 `{ type: "error", error: { type: "authentication_error" | "invalid_request_error" } }` 封包（`401`/`400`）作为可达证据
   - 显式地区拒绝或 `451` → `FAIL`；裸 `403`、`429`、`529` 或非结构化响应 → `UNCERTAIN`

### 4. Gemini / Google AI（Web `45631641` 标志 + `/faq` 检测 + API）

1. **Web 探测**：`GET https://gemini.google.com/app`（`redirection: false`）
   - HTTP `451`、地区受限文案、或重定向到 `gemini.google.com/faq` / `/unsupported` → `FAIL`
   - 解析 Google `WIZ_global_data` 中的官方地区可用标志 **`45631641`**：
     - `"45631641":false`（或转义 `\"45631641\":false`）→ `FAIL`（即便 HTTP 状态为 200 也识别出 Google 侧地区不支持）
     - `"45631641":true` → 确认 Web 地区可用
   - HTTP 200 人机验证页标题（`Just a moment...` 等）或不可信跳转 → `UNCERTAIN`
2. **API 结构化探测**：`GET https://generativelanguage.googleapis.com/v1beta/models?key=AIzaTest...`
   - `FAILED_PRECONDITION`（`User location is not supported for the API use`）或 `451` → `FAIL`
   - 仅接受 Google 官方 `google.rpc.ErrorInfo`（`reason: "API_KEY_INVALID"`, `domain: "googleapis.com"`, `service: "generativelanguage.googleapis.com"`）或合法 `models[]` 列表判定 `PASS`。

## 性能与容错机制

- **延迟预排序与扫描上限**：在测试其余候选节点前先调用一次 Quantumult X 原生 `url_latency_benchmark` 按延迟升序排列，优先探测活跃低延迟节点，并将单服务扫描上限设为 `12`（历史 `provider=all` 联合扫描上限为 `9`），避免大机场节点过多触发脚本超时。
- **Sticky Routing**：优先复测当前选中节点；只要仍为 `PASS` 即保持不变，不扫描其余节点。
- **Legacy 兼容**：脚本仍完整保留 `provider=all` 与 `mode=sticky` 以兼容历史私有配置。

## 与 `streaming-ui-check.js` 的分工

| 维度 | `ai-node-sifter.js`（`v0.4.0`） | `streaming-ui-check.js`（`v3.6.0`） |
|---|---|---|
| 用途 | 策略组选点、验证并写回安全节点 | 对当前选定节点/策略做只读诊断展示 |
| 覆盖范围 | 按 `provider=openai / claude / gemini / all` 逐候选检测 | 一次展示 Claude / ChatGPT / Gemini（Web+API）+ Google 送中 + 流媒体 |
| 策略变更 | 仅通过严格 `PASS` 时写回，失败时 fail-closed 到 `reject` | 绝不修改任何策略组 |
