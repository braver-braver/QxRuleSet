// Build non-secret synthetic configs for validating generated profiles with Mihomo.
// Usage: node mihomo/tests/build-smoke-config.mjs <output-dir>
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

const destination = process.argv[2];
if (!destination) throw new Error("expected output directory");
const outDir = resolve(destination);
mkdirSync(outDir, { recursive: true });

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "../..");
const script = readFileSync(new URL("../clash-party-override.js", import.meta.url), "utf8");
const main = runInNewContext(script + "\nmain", {});

function node(name) {
  return {
    name,
    type: "ss",
    server: "127.0.0.1",
    port: 8388,
    cipher: "aes-128-gcm",
    password: "dummy-test-only-not-a-real-subscription",
  };
}

const fullRegionNodes = [
  node("🇹🇼 TW-smoke"),
  node("🇸🇬 SG-smoke"),
  node("🇯🇵 JP-smoke"),
  node("🇺🇸 US-smoke"),
  node("🇭🇰 HK-smoke"),
  node("🇰🇷 KR-smoke"),
  node("🇬🇧 GB-smoke"),
  node("剩余流量：100GB"),
  node("官网地址：example.invalid"),
];

const fixtures = [
  [
    "inline",
    {
      proxies: fullRegionNodes,
      "proxy-groups": [],
    },
  ],
  [
    "provider",
    {
      "proxy-providers": {
        Airport: {
          type: "inline",
          payload: [node("🇹🇼 TW-provider"), node("🇯🇵 JP-provider"), node("🇺🇸 US-provider")],
        },
      },
      "proxy-groups": [
        { name: "🚀 默认代理", type: "select", proxies: ["DIRECT"] },
        { name: "🤖 OpenAI", type: "select", proxies: ["DIRECT"] },
        { name: "__QXR_BOOTSTRAP__", type: "select", proxies: ["DIRECT"] },
      ],
      "rule-providers": {
        qxr_openai: {
          type: "inline",
          behavior: "classical",
          payload: ["DOMAIN,custom.airport.invalid"],
        },
      },
    },
  ],
  [
    "unlabeled",
    {
      proxies: [node("Premium-001")],
      "proxy-groups": [],
    },
  ],
];

for (const [name, source] of fixtures) {
  // JSON is a YAML-compatible format and deliberately needs no npm dependency.
  const generated = main(source);
  const filename = join(outDir, name + ".yaml");
  writeFileSync(filename, JSON.stringify(generated, null, 2) + "\n");
  console.log("Fixture ready:", filename);
}

// Also validate the documented native FlClash CLI builder (mihomo/build-config.mjs).
const nativeInput = join(outDir, "native-input.json");
const nativeOutput = join(outDir, "native-flclash.yaml");
writeFileSync(
  nativeInput,
  JSON.stringify(
    {
      proxies: fullRegionNodes,
      "proxy-groups": [],
      "allow-lan": true,
      "external-controller": "0.0.0.0:9090",
      tun: { enable: true },
    },
    null,
    2,
  ) + "\n",
);
execFileSync(
  process.execPath,
  [join(repoRoot, "mihomo/build-config.mjs"), nativeInput, nativeOutput],
  { stdio: "inherit" },
);
console.log("Fixture ready:", nativeOutput);

// Loopback-only runtime smoke profile:
// Uses local file rule-providers pointing at the repo's mihomo/rules/*.yaml so
// Mihomo actually parses the checked-in PR rule files on boot without needing
// to route GitHub fetches through dummy 127.0.0.1:8388 proxy nodes.
const runtime = main({
  proxies: fullRegionNodes,
  "proxy-groups": [],
});
runtime["mixed-port"] = 17890;
runtime["allow-lan"] = false;
runtime["external-controller"] = "127.0.0.1:19090";
runtime.secret = "synthetic-ci-secret";
runtime.tun = Object.assign({}, runtime.tun || {}, { enable: false });
runtime.dns.listen = "127.0.0.1:11053";
for (const [providerName, provider] of Object.entries(runtime["rule-providers"] || {})) {
  if (typeof provider.url === "string" && provider.url.includes("/mihomo/rules/")) {
    const file = provider.url.split("/mihomo/rules/")[1];
    runtime["rule-providers"][providerName] = {
      type: "file",
      behavior: provider.behavior,
      format: provider.format || "yaml",
      path: join(repoRoot, "mihomo/rules", file),
    };
  }
}
const runtimeOutput = join(outDir, "runtime.yaml");
writeFileSync(runtimeOutput, JSON.stringify(runtime, null, 2) + "\n");
console.log("Fixture ready:", runtimeOutput);
