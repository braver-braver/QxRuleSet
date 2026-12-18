# macOS QxRuleSet：独立固定 AI 出口与 Homebrew 分流

适用模板：`quantumultX/qx-macos.conf` **2026.12.15.1**。仓库模板不会自动修改已经导入的私人 Profile。

## 默认分流

macOS 保留 `final, proxy`，区别于 iOS 的 `final, direct`。继续保留国内 GEOIP/远端直连规则，以及 Google、Bing、Apple/iCloud 的大陆域名直连例外。

`formulae.brew.sh` 使用 `Homebrew服务`，默认 `direct`，可手动选择新加坡、美国健康组或 `proxy`。直连失败不自动重放请求；`ghcr.io` 仍使用 GitHub 分流。

## 2026.12.15.1 Google OAuth 对齐与上游轻量同步

- **谷歌服务避开默认香港节点**：`谷歌服务` 首选由包含香港节点的 `🏕 地区优选·延迟` 调整为 `🇨🇳 台湾顺选·健康`（保留 `🌍 跨区顺选·健康` 为第二候补），与 `Antigravity`、`Gemini.app` 的 Google OAuth / 附件出口保持同区，避免跨区登录异常。
- **精简上游自动同步**：通过 GitHub Actions 定期从 `Centralmatrix3/Matrix-io` 仅同步高价值轻量清单：`SteamCN`（`direct`，位于 `Steam` 之前防下载绕路）、`Steam`、`Vercel`、`Docker`、`Claude`，并对 `Unbreak` 做仅审计跟踪；不同步 MB 级巨量合集。
- **金融排除与规则补全**：`dns_exclusion_list` 新增 `*.cmbchina.com`；`gemini.list` 补充 `bard.google.com`；`direct.list` / `social.list` / `apple.list` 补齐实测高频小缺口。

## 2026.12.10.1 DNS 与规则对齐优化

- **分流 DNS 对齐**：默认全局 DoH 调整为 Google + Quad9 并发，避免 `final, proxy` 下未命中规则的新海外域名被默认国内 DNS 污染后误判进 `geoip, cn, direct`；`/*.cn/` 走 AliDNS，并对齐 iOS 的 53 组高频国内域名（根域+子域成对）加密 DoH，移除旧的明文 UDP `server =` 与不对称 `/hdslb.com/` 规则。
- **AI 与服务补齐**：`Antigravity`（含 `antigravity.static.usercontent.goog`、`aicode.clients6.google.com` 等完整端点）及新增 `Grok服务`（`grok.list`，候选区排除 HK）、`Steam服务`（`steam.list` → `全球策略`）已启用；AI 安全池与台湾地区正则同步支持 `臺灣` / `台北` / `臺北` / `Taipei` 与小写英文标签。
- **出口稳定性与规则去重**：`cursor.com` 由 5 分钟延迟测速改为粘性故障切换 `🇺🇸 美国顺选·健康`；`tabbit.ai` 指向具名策略 `全球策略`；清理 `quantumultX/cn.list` 中与本地策略冲突的 `linux.do` 以及重复的 `codexcn.com` / `HOST,vben.pro`。

## AI：三个独立出口，人工选择

```text
openai.list → OpenAi服务   → 🤖 OpenAI安全节点 → 手动指定节点
claude.list → ClaudeAi服务 → 🧠 Claude安全节点 → 手动指定节点
gemini.list → Gemini      → ✨ Gemini安全节点 → 手动指定节点
```

各候选池使用 `server-tag-regex` 匹配 US / GB / JP / SG / TW（美国、英国、日本、新加坡、台湾），仅按节点标签预筛，不代表实际地区或账号权限已通过验证。首次导入可能默认选到 `reject`，需要手动选择真实节点；以后不会由定时或网络变化事件改写 AI 节点。三个服务可选不同出口；服务异常时由用户手动切换。普通服务的 `available` 健康故障切换机制不受影响。

`[task_local]` 保留地理位置检测、节点纯净度查询、策略流量查询、服务解锁查询，以及按需手动点击的 `Claude / OpenAI / Gemini 安全节点筛选` `event-interaction`（不设自动定时或网络变化切换，确保固定 AI 出口不会漂移）。共享 Cloudflare Turnstile（`challenges.cloudflare.com`）已脱离 `openai.list`，通过独立 `AI人机验证` 策略组与当前主力 AI 出口对齐；独立 `AI应用更新` 不跟随账号出口。

## 更新与验收

1. 备份私人 Profile；将新版模板作为独立测试配置，勿提交私人节点、订阅 Token 或 MITM 凭据。
2. 同步三组 AI 服务父策略、三组候选池、对应三条 `force-policy`，以及四条手动诊断任务；删除 macOS 旧 AI 自动任务和联合安全组。确保无悬空策略引用。
3. 刷新远程规则，手动给三个 AI 池选择实际节点。检查 `chatgpt.com`、`claude.ai`、`gemini.google.com` 分别命中对应策略；确认休眠重连不触发自动 AI 筛选。
4. 验证 `formulae.brew.sh` 的请求命中 `Homebrew服务`。如直连失败，手动切换到新加坡或美国后重试；`brew update` 的其他下载域名可能走其他规则。
5. 确认大陆域名直连、GitHub 故障切换、未知海外站点 `final, proxy` 正常。出现问题可切回备份 Profile。

CI 仅验证配置文本、策略引用与模拟行为，不能代替真实 Quantumult X macOS 的网络/节点测试。