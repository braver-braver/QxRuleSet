// Cross-core config usability & structural integrity tests for Mihomo and sing-box.
// Runs offline in milliseconds and guards against dangling references, group cycles,
// broken DNS bootstraps, malformed local YAML rule-providers, and cross-core routing drift.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { isIP } from "node:net";
import { runInNewContext } from "node:vm";
import { buildConfig } from "../../sing-box/build-config.mjs";
import { readMacos, policyId } from "../../scripts/qx-macos-portable.mjs";

const mihomoSource = readFileSync(new URL("../clash-party-override.js", import.meta.url), "utf8");
const mihomoMain = runInNewContext(mihomoSource + "\nmain", {});
const plain = (value) => JSON.parse(JSON.stringify(value));

const ALLOWED_MIHOMO_RULE_TYPES = new Set([
  "DOMAIN",
  "DOMAIN-SUFFIX",
  "DOMAIN-KEYWORD",
  "IP-CIDR",
  "IP-CIDR6",
  "PROCESS-NAME",
]);

function ssNode(name) {
  return {
    name,
    type: "ss",
    server: "127.0.0.1",
    port: 8388,
    cipher: "aes-128-gcm",
    password: "fixture-password",
  };
}

function singBoxNode(tag) {
  return {
    type: "shadowsocks",
    tag,
    server: "127.0.0.1",
    server_port: 8388,
    method: "aes-128-gcm",
    password: "fixture-password",
  };
}

function assertNoGraphCycles(adjacency, label) {
  const state = new Map(); // 0=unvisited, 1=visiting, 2=done
  function dfs(node, trail) {
    state.set(node, 1);
    for (const next of adjacency.get(node) || []) {
      if (!adjacency.has(next)) continue;
      if (state.get(next) === 1) {
        assert.fail(`${label} cycle detected: ${[...trail, next].join(" -> ")}`);
      }
      if (!state.get(next)) dfs(next, [...trail, next]);
    }
    state.set(node, 2);
  }
  for (const node of adjacency.keys()) {
    if (!state.get(node)) dfs(node, [node]);
  }
}

test("all Mihomo custom rule-provider YAML files exist and contain valid classical payloads", () => {
  const cfg = plain(mihomoMain({ proxies: [ssNode("TW-1")] }));
  const providers = Object.entries(cfg["rule-providers"] || {});
  assert.ok(providers.length >= 5, "expected at least 5 QxRuleSet rule-providers");

  for (const [name, provider] of providers) {
    assert.equal(provider.behavior, "classical", `${name} must use classical behavior`);
    assert.match(provider.url, /\/mihomo\/rules\/([a-z0-9-]+\.yaml)$/, `${name} unexpected URL`);
    const filename = provider.url.split("/mihomo/rules/")[1];
    const fileUrl = new URL(`../rules/${filename}`, import.meta.url);
    assert.ok(existsSync(fileUrl), `missing local rule file for ${name}: mihomo/rules/${filename}`);

    const lines = readFileSync(fileUrl, "utf8")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("#"));
    assert.equal(lines[0], "payload:", `${filename} must start with payload:`);
    const items = lines.slice(1);
    assert.ok(items.length > 0, `${filename} payload must not be empty`);
    for (const item of items) {
      assert.ok(item.startsWith("- "), `${filename} invalid YAML list entry: ${item}`);
      const rule = item.slice(2).trim().replace(/^['"]|['"]$/g, "");
      const [type, value] = rule.split(",").map((s) => s.trim());
      assert.ok(
        ALLOWED_MIHOMO_RULE_TYPES.has(type),
        `${filename} contains unsupported Mihomo rule type "${type}" in "${rule}"`,
      );
      assert.ok(value && value.length > 0, `${filename} empty rule target in "${rule}"`);
    }
  }
});

test("Mihomo generated configs have acyclic proxy groups, valid DNS references, and no bootstrap loops", () => {
  const scenarios = [
    { name: "full-regions", input: { proxies: ["🇹🇼 TW", "🇸🇬 SG", "🇯🇵 JP", "🇺🇸 US", "🇭🇰 HK", "🇰🇷 KR", "🇬🇧 GB"].map(ssNode) } },
    { name: "unlabeled", input: { proxies: [ssNode("Premium-001")] } },
    {
      name: "colliding-airport",
      input: {
        proxies: [ssNode("🇺🇸 US-1"), ssNode("⚡ 自动选择")],
        "proxy-groups": [
          { name: "🚀 默认代理", type: "select", proxies: ["DIRECT"] },
          { name: "__QXR_BOOTSTRAP__", type: "select", proxies: ["DIRECT"] },
        ],
        "rule-providers": { qxr_openai: { type: "file", path: "./custom.yaml" } },
      },
    },
  ];

  for (const { name, input } of scenarios) {
    const cfg = plain(mihomoMain(input));
    const groupMap = new Map(cfg["proxy-groups"].map((g) => [g.name, g]));
    const proxyNames = new Set((cfg.proxies || []).map((p) => p.name));
    const builtIns = new Set(["DIRECT", "REJECT", "COMPATIBLE", "PASS"]);

    const adj = new Map();
    for (const group of cfg["proxy-groups"]) {
      const members = group.proxies || [];
      if (!group["include-all"] && !group["include-all-proxies"] && !group["include-all-providers"]) {
        assert.ok(members.length > 0, `${name}: group "${group.name}" has no proxies and no include-all`);
      }
      adj.set(group.name, members);
      for (const member of members) {
        assert.ok(
          builtIns.has(member) || groupMap.has(member) || proxyNames.has(member),
          `${name}: group "${group.name}" references unknown member "${member}"`,
        );
      }
    }
    assertNoGraphCycles(adj, `Mihomo (${name})`);

    // DNS bootstrap & reference integrity
    assert.ok(
      cfg.dns["default-nameserver"].every((ip) => isIP(ip) !== 0),
      `${name}: default-nameserver must contain plain IPs to resolve DoH hostnames`,
    );
    assert.ok(
      cfg.dns["proxy-server-nameserver"].every((u) => !u.includes("#")),
      `${name}: proxy-server-nameserver must stay direct (no #group proxy loop)`,
    );
    for (const server of [
      ...cfg.dns.nameserver,
      ...Object.values(cfg.dns["nameserver-policy"]).flat(),
    ]) {
      const hashIdx = server.indexOf("#");
      if (hashIdx >= 0) {
        const detour = server.slice(hashIdx + 1);
        assert.ok(
          builtIns.has(detour) || groupMap.has(detour),
          `${name}: DNS server "${server}" references unknown detour "${detour}"`,
        );
      }
    }
    assert.deepEqual(cfg.dns["nameserver-policy"]["icloud.com.cn"], ["https://doh.pub/dns-query"]);
    assert.deepEqual(cfg.dns["nameserver-policy"]["+.icloud.com.cn"], ["https://doh.pub/dns-query"]);
  }
});

test("sing-box generated configs have acyclic outbounds, valid DNS/route references, and loopback-only inbounds", () => {
  const fullNodes = ["🇹🇼 TW", "🇸🇬 SG", "🇯🇵 JP", "🇺🇸 US", "🇭🇰 HK", "🇰🇷 KR", "🇬🇧 GB", "剩余流量"].map(singBoxNode);
  const scenarios = [
    { name: "full-with-secret", cfg: buildConfig(fullNodes, { secret: "ci-secret" }) },
    { name: "full-no-secret", cfg: buildConfig(fullNodes) },
    { name: "unlabeled", cfg: buildConfig([singBoxNode("unlabeled-01")]) },
    { name: "single-sg", cfg: buildConfig([singBoxNode("🇸🇬 SG-1")]) },
  ];

  for (const { name, cfg } of scenarios) {
    const outbounds = new Map(cfg.outbounds.map((o) => [o.tag, o]));
    const dnsServers = new Set(cfg.dns.servers.map((s) => s.tag));
    const ruleSets = new Set(cfg.route.rule_set.map((r) => r.tag));

    // Loopback-only, no TUN
    assert.ok(cfg.inbounds.length > 0, `${name}: missing inbounds`);
    for (const inbound of cfg.inbounds) {
      assert.notEqual(inbound.type, "tun", `${name}: sing-box profile must not enable TUN`);
      assert.equal(inbound.listen, "127.0.0.1", `${name}: inbound must listen on 127.0.0.1 only`);
    }

    // Outbound graph references & cycles
    const adj = new Map();
    for (const ob of cfg.outbounds) {
      if (ob.type === "selector" || ob.type === "urltest") {
        assert.ok(Array.isArray(ob.outbounds) && ob.outbounds.length > 0, `${name}: empty outbound group ${ob.tag}`);
        adj.set(ob.tag, ob.outbounds);
        for (const member of ob.outbounds) {
          assert.ok(outbounds.has(member), `${name}: group ${ob.tag} references missing outbound ${member}`);
        }
        if (ob.type === "selector" && ob.default) {
          assert.ok(ob.outbounds.includes(ob.default), `${name}: selector ${ob.tag} default not in outbounds`);
        }
      }
    }
    assertNoGraphCycles(adj, `sing-box (${name})`);

    // DNS references & deadlock prevention
    assert.ok(dnsServers.has(cfg.dns.final), `${name}: dns.final missing`);
    assert.ok(dnsServers.has(cfg.route.default_domain_resolver), `${name}: default_domain_resolver missing`);
    for (const server of cfg.dns.servers) {
      if (server.detour) {
        assert.ok(outbounds.has(server.detour), `${name}: DNS server ${server.tag} detour ${server.detour} missing`);
      }
      if (server.domain_resolver) {
        assert.ok(dnsServers.has(server.domain_resolver), `${name}: DNS server ${server.tag} domain_resolver missing`);
      }
    }
    for (const rule of cfg.dns.rules) {
      assert.ok(dnsServers.has(rule.server), `${name}: DNS rule server ${rule.server} missing`);
    }

    // Route rule & rule_set references
    assert.ok(outbounds.has(cfg.route.final), `${name}: route.final missing`);
    for (const rs of cfg.route.rule_set) {
      if (rs.http_client?.detour) {
        assert.ok(outbounds.has(rs.http_client.detour), `${name}: rule_set ${rs.tag} detour missing`);
      }
    }
    for (const rule of cfg.route.rules) {
      if (rule.outbound) {
        assert.ok(outbounds.has(rule.outbound), `${name}: route rule outbound ${rule.outbound} missing`);
      }
      for (const rsTag of rule.rule_set || []) {
        assert.ok(ruleSets.has(rsTag), `${name}: route rule references unknown rule_set ${rsTag}`);
      }
    }
  }
});

test("cross-core routing parity: QX macOS, Mihomo, and sing-box agree on key domains", () => {
  const qx = readMacos();
  const mihomo = plain(mihomoMain({ proxies: ["🇹🇼 TW", "🇸🇬 SG", "🇯🇵 JP", "🇺🇸 US"].map(ssNode) }));
  const sb = buildConfig(["🇹🇼 TW", "🇸🇬 SG", "🇯🇵 JP", "🇺🇸 US"].map(singBoxNode));

  const suffix = (host, root) => host === root || host.endsWith("." + root);
  function qxPolicy(host) {
    for (const [kind, value, policy] of qx.routes) {
      if (kind === "host" && host === value) return policyId(policy);
      if (kind === "host-suffix" && suffix(host, value)) return policyId(policy);
    }
    return "global";
  }

  const mihomoToId = {
    DIRECT: "direct",
    Antigravity: "antigravity",
    "🤖 OpenAI": "openai",
    "🧠 Claude": "claude",
    "✨ Gemini": "gemini",
    Grok: "grok",
    "🛡 AI 人机验证": "ai-challenge",
    "🇺🇸 美国": "us",
    "🇸🇬 新加坡": "sg",
    Homebrew: "homebrew",
    "🚀 默认代理": "global",
    "🔎 Google": "google",
  };
  function mihomoPolicy(host) {
    for (const rule of mihomo.rules) {
      const [type, val, policy] = rule.split(",");
      if (type === "DOMAIN" && host === val) return mihomoToId[policy] || policy;
      if (type === "DOMAIN-SUFFIX" && suffix(host, val)) return mihomoToId[policy] || policy;
    }
    return "global";
  }

  function singBoxPolicy(host) {
    for (const rule of sb.route.rules) {
      if (rule.domain?.includes(host) || rule.domain_suffix?.some((r) => suffix(host, r))) {
        return rule.outbound?.replace(/^qxr-/, "") || rule.action;
      }
    }
    return sb.route.final.replace(/^qxr-/, "");
  }

  for (const [host, expected] of Object.entries({
    "daily-cloudcode-pa.googleapis.com": "antigravity",
    "antigravity.google": "antigravity",
    "chatgpt.com": "openai",
    "claude.ai": "claude",
    "challenges.cloudflare.com": "ai-challenge",
    "gemini.google.com": "gemini",
    "grok.com": "grok",
    "x.ai": "grok",
    "cursor.com": "us",
    "opencode.ai": "sg",
    "formulae.brew.sh": "homebrew",
    "download.steamcontent.com": "direct",
    "store.steampowered.com": "global",
    "google.cn": "direct",
    "icloud.com.cn": "direct",
  })) {
    assert.equal(qxPolicy(host), expected, `QX mismatch for ${host}`);
    assert.equal(mihomoPolicy(host), expected, `Mihomo mismatch for ${host}`);
    assert.equal(singBoxPolicy(host), expected, `sing-box mismatch for ${host}`);
  }
});
