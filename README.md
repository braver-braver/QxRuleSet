# QxRuleSet

## Repository

```text
QxRuleSet/
├── docs/
│   ├── homeproxy.md
│   ├── maintenance.md
│   ├── mihomo/
│   │   └── setup.md
│   └── quantumultx/
│       ├── ai-node-sifter.md
│       ├── ai-rules.md
│       ├── configuration.md
│       ├── dependencies.md
│       ├── ios.md
│       ├── macos-routing.md
│       ├── openai.md
│       ├── rules.md
│       ├── rewrites.md
│       ├── setup.md
│       ├── service-rules.md
│       ├── streaming-ui-check.md
│       ├── subscription-normalization.md
│       └── upgrade.md
├── homeproxy/
│   ├── customip.json
│   └── customsite.json
├── mihomo/
│   ├── clash-party-override.js
│   ├── rules/
│   │   ├── claude.yaml
│   │   ├── direct.yaml
│   │   ├── gemini.yaml
│   │   ├── media.yaml
│   │   └── openai.yaml
│   └── tests/
│       └── override.test.mjs
└── quantumultX/
    ├── cn.list
    ├── qx-ios.conf
    ├── qx-macos.conf
    ├── rules/
    │   ├── ai/
    │   │   ├── claude.list
    │   │   ├── gemini.list
    │   │   ├── openai.list
    │   │   └── updates.list
    │   ├── corrections/
    │   │   └── direct.list
    │   └── services/
    │       ├── apple.list
    │       ├── appletv.list
    │       ├── bilibili.list
    │       ├── bing.list
    │       ├── github.list
    │       ├── google.list
    │       ├── media.list
    │       ├── microsoft.list
    │       ├── social.list
    │       ├── spotify.list
    │       ├── wechat.list
    │       └── youtube.list
    ├── rewrites/
    │   ├── apps/
    │   │   ├── amap-splash.conf
    │   │   ├── bilibili-splash.conf
    │   │   └── weibo-ad-preload.conf
    │   ├── common/
    │   │   └── google-redirect.conf
    │   └── tests/
    │       └── rewrite-patterns.test.mjs
    ├── scripts/
    │   ├── ai-node-sifter.js
    │   ├── geo-location-checker.js
    │   ├── geo-query.js
    │   ├── node-reputation.js
    │   ├── traffic-check.js
    │   ├── streaming-ui-check.js
    │   └── tests/
    │       ├── claude-node-sifter.test.mjs
    │       ├── diagnostics.test.mjs
    │       └── streaming-ui-check.test.mjs
    └── templates/
        └── subscription-normalization.conf.example
```

## Documentation

- [Quantumult X 配置](docs/quantumultx/configuration.md)
- [Quantumult X 节点自动故障恢复（第一阶段）](docs/quantumultx/failover.md)
- [Quantumult X iOS 维护](docs/quantumultx/ios.md)
- [iOS Rewrite 资产清单与维护](docs/quantumultx/rewrites.md)
- [从模板到可用配置](docs/quantumultx/setup.md)
- [版本定位与增量升级](docs/quantumultx/upgrade.md)
- [外部依赖策略](docs/quantumultx/dependencies.md)
- [Quantumult X 规则维护](docs/quantumultx/rules.md)
- [AI 分流规则集](docs/quantumultx/ai-rules.md)
- [AI 安全节点筛选](docs/quantumultx/ai-node-sifter.md)
- [通用服务分流规则集](docs/quantumultx/service-rules.md)
- [上游规则定时同步（GitHub Actions）](docs/quantumultx/upstream-sync.md)
- [OpenAI / ChatGPT 分流与更新链路](docs/quantumultx/openai.md)
- [服务解锁检测脚本](docs/quantumultx/streaming-ui-check.md)
- [GEO、节点风险线索与策略流量诊断](docs/quantumultx/diagnostics.md)
- [订阅节点规范化](docs/quantumultx/subscription-normalization.md)
- [Mihomo / Clash Party（Windows）](docs/mihomo/setup.md)
- [Mihomo / FlClash 與 sing-box：同步 macOS 分流，不開 TUN](docs/macos-cross-core.md)
- [HomeProxy](docs/homeproxy.md)
- [维护约定](docs/maintenance.md)
