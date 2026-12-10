# Quantumult X iOS 维护说明

配置：

```text
quantumultX/qx-ios.conf
```

## 版本基线

当前模板以 App Store 正式版 Quantumult X 1.8.0 为最低行为基线，同时兼容当前 iOS TestFlight 1.8.1 (950)。

1.8.1 (950) 对 DNS 有一个与本模板直接相关的变化：

- 同一个 domain pattern 可以配置多条 DoH / DoQ；
- 这些加密 DNS 会堆叠并并发查询；
- 如果同 pattern 同时存在明文 DNS 与 DoH/DoQ，加密 DNS 优先。

为兼容正式版 1.8.0，**生产模板对每个 domain pattern 只配置一条 DoH**。域名根节点和子域名分别声明（如 `/qq.com/` 与 `/*.qq.com/`），避免漏匹配。1.8.1 (950)+ 的同 pattern 多 DoH/DoQ 并发能力仅作为注释示例保留，不强制用户升级 Beta。

## 为什么不使用 `{# note #}`

1.8.1 (950) 新增了 filter / rewrite 的 searchable note：

```text
{# note #} host-suffix, example.com, proxy
```

当前模板暂不使用。

原因：

- 该语法目前属于 iOS Beta 新能力；
- 较旧的 QX 版本可能把以 `{# ... #}` 开头的规则视为非法；
- 本仓库仍同时维护 macOS 配置。

待正式版和 macOS 侧都支持后，再考虑统一迁移。

## AI 联合安全节点地区

自 iOS 模板 **2026.11.18.2** 起，`🛡 AI联合安全节点` 的候选地区为 **US / GB / JP / SG / TW**。台湾节点可由 `🇹🇼`、`台湾`、`台灣`、`臺灣`、`台北`、`臺北`、`TW`、`Taiwan`、`Taipei` 等标签识别。

这**只扩大候选范围**。远端 `ai-node-sifter.js`（v0.3.2）仍要求相同节点的 OpenAI、Claude、Gemini 探测均为 `PASS` 且出口地区一致。遇到 HTTP 451、明确地区受限或结果无法确认时，不会自动选中该台湾节点，仍维持联合组的 fail-closed 保护。

更新后刷新节点订阅与远端筛选脚本缓存，手动运行「海外 AI 联合安全节点」检查台湾节点实际可用性。保留 `final, direct` 和原有 DNS、Rewrite、UDP 设置。

## DNS

模板 **2026.11.18.1** 起采用“国内域名使用国内 DNS、其他域名使用境外 DNS”的保守分流。参考 [Deep Router 公共 DNS 选择指南](https://deeprouter.org/article/dns-servers-guide) 和 [Quantumult X 官方示例](https://github.com/crossutility/Quantumult-X/blob/master/sample.conf)。

默认 DoH：

```ini
# 非国内域名及未单独列出的域名：两台境外 DoH 并发
doh-server = https://dns.google/dns-query, https://dns.quad9.net/dns-query

# 中国大陆顶级域名
doh-server = /*.cn/https://dns.alidns.com/dns-query
```

其余域名级映射保留根域与子域两条独立指令（例如 `/qq.com/`、`/*.qq.com/`）；腾讯/微信、京东、哔哩哔哩、网易、美团/大众点评、小米、小红书、抖音/字节、拼多多、豆瓣、iCloud 中国及国内金融出行等服务使用 DNSPod，阿里/淘宝/天猫/阿里云/支付宝/高德/友盟/百度及部分本地生活公共服务使用 AliDNS。域名级 DoH 每个 pattern 仅配置一个上游，避免依赖旧版 QX 不支持的同 pattern 多服务器堆叠。

**重要限制：**

- 多个全局 DoH 是**并发查询**，不保证 Google 优先、Quad9 其次，也不能用无域名约束的 `server = 223.5.5.5` 实现第三层国内 DNS 自动回退。
- `*.cn` 和列出的国内 `.com` 服务不是完整的中国域名数据库；遗漏的国内 `.com` 也会使用 Google / Quad9。发现具体遗漏时再补精确的两条域名级规则，不把所有 `.com` 交给国内 DNS。
- `geoip, cn, direct` 与 IP-CIDR 控制**连接路由**，不能在 DNS 查询前根据尚未得到的目标 IP 选择 DNS。代理连接的实际目标解析也可能由代理远端完成。
- 在某些中国大陆网络，Google / Quad9 DoH 可能无法从 QX 隧道稳定到达。首次更新前备份 Profile，测试移动数据与 Wi-Fi；境外 DoH 不通时请恢复旧版 DNS 配置，不要在全局 DoH 列表混入 AliDNS 冒充有序回退。

原有 `no-ipv6`、`no-system`、`prefer-doh3` 保持。更新 DNS 后可以重连 Quantumult X Tunnel，使 DoH/HTTP3 设置重新生效。

## 2026.12.10.1 实测日志驱动优化

基于 iPhone 实测访问日志，iOS 模板同步做以下精简与补漏：

- 扩展国内高频 `.com` / `.net` 服务的根域+子域 DoH 绑定（不修改全局 Google + Quad9 默认配置）；
- 新增 `quantumultX/rules/ai/grok.list`（`force-policy=海外AI`）覆盖 `grok.com` / `x.ai`；
- 新增 `quantumultX/rules/services/steam.list`（`force-policy=全球策略`）覆盖 Steam 商店与社区域名（不包含大型游戏下载 CDN）；
- 从 `qx-ios.conf` 移除面向 macOS（`final, proxy`）的 `cn.list` 远端白名单，减少 iOS 冗余规则并消除 `linux.do` 规则冲突。

## UDP

iPhone 模板默认不配置：

```text
udp_whitelist
udp_drop_list
```

因此不主动阻断高位 UDP、QUIC 或 STUN，避免影响：

- FaceTime
- WebRTC
- Telegram / WhatsApp / Discord Voice
- 游戏
- HTTP/3

如果有明确的企业网络或安全需求，再单独启用严格 UDP 控制。

## MITM / Rewrite

基础分流不需要 MITM。

原有 iPhone 配置中的个人 Rewrite 已按安全边界审计：16 项列于 [iOS Rewrite 清单与渐进恢复](rewrites.md)，**不会直接从用户上传配置迁移任何证书、私钥或第三方增强脚本**。

模板增加了仅用于 `google.cn` / `www.google.cn` 的自维护可选重定向：

```text
quantumultX/rewrites/common/google-redirect.conf
```

当前关闭，HTTPS 启用时需为这两个域名单独配置可信 MITM。

模板中的 HTTPS Rewrite 都默认：

```text
enabled=false
```

### 自维护实验性 App Rewrite

iOS 模板已预留三个默认关闭的开屏/广告预加载模块：BiliBili、微博、高德。它们只匹配各自的一类广告端点，不执行第三方 JS。**尚未确认在你当前的 App 版本生效**。

详细 URL、需要 MITM 的主机名和逐项 A/B 验证方式见 [Rewrite 资产清单](rewrites.md)。

### Adblock4limbo Rewrite

作为可选网页/HTTPS Rewrite 层保留。

### iRingo WeatherKit

**最低 iOS 18**（上游要求）。不满足条件时不要启用该资源。

iOS 模板额外提供：

```text
https://github.com/NSRingo/WeatherKit/releases/latest/download/iRingo.WeatherKit.snippet
```

默认关闭。

启用前请先确认 iOS 18 或更新版本。满足版本要求后：

1. 在 Quantumult X 生成/安装 MITM CA；
2. 在 iOS 中信任该 CA；
3. 确保 `weatherkit.apple.com` 可以被 MITM；
4. 再启用 WeatherKit remote resource。

WeatherKit 插件会修改 Apple WeatherKit 请求/响应，并可能根据配置调用第三方天气数据源。使用彩云天气、和风天气等 provider 时，应注意天气查询包含位置相关信息。

## Spotify Rewrite

目前没有把 Spotify Premium Rewrite 放进默认 iOS 模板。

原因：

- 依赖 MITM；
- 对 Spotify 客户端版本和服务端行为敏感；
- 功能属于部分 Premium 模拟，不是稳定的基础网络能力。

如确实需要，建议作为用户自己的 optional rewrite 单独添加，而不是进入仓库默认模板。

## iOS 与 macOS 的差异

iOS：

- 不加载桌面 AI application update rules；
- App 更新由 App Store / Apple 服务处理；
- 提供 WeatherKit 可选 Rewrite；
- 在 1.8.1 (950) TestFlight 可自行实验同 pattern 多 DoH；生产模板默认不启用。

macOS：

- 加载 ChatGPT / Codex / Claude Desktop 更新相关策略；
- 暂不依赖 iOS Beta 专属语法；
- 不默认提供 WeatherKit Rewrite。

## 测试清单

每次修改 iOS 配置后至少确认：

1. 节点订阅可以正常更新；
2. `generate_204` 节点测速正常；
3. 国内站点 DNS 没有明显变慢或解析失败；
4. OpenAI / Claude / Gemini 安全节点任务正常；
5. App Store / Apple / iCloud 正常；
6. 微信、支付宝等国内应用正常；
7. QUIC / VoIP / 视频通话没有被 UDP 设置误伤；
8. 未配置 MITM 时，所有基础分流仍可正常使用。
