// Build multi-scenario synthetic sing-box configs for CI schema and runtime smoke tests.
// Usage: node sing-box/tests/build-smoke-configs.mjs <output-dir> [--srs-dir <dir>]
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildConfig } from "../build-config.mjs";

const args = process.argv.slice(2);
const outArg = args[0];
if (!outArg) throw new Error("Usage: node sing-box/tests/build-smoke-configs.mjs <output-dir> [--srs-dir <dir>]");
const outDir = resolve(outArg);
mkdirSync(outDir, { recursive: true });

const srsFlagIndex = args.indexOf("--srs-dir");
const srsDir = srsFlagIndex >= 0 ? resolve(args[srsFlagIndex + 1]) : null;

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "../..");
const examplePath = join(here, "outbounds.example.json");
const exampleOutbounds = JSON.parse(readFileSync(examplePath, "utf8"));

function ss(tag) {
  return {
    type: "shadowsocks",
    tag,
    server: "127.0.0.1",
    server_port: 8388,
    method: "aes-128-gcm",
    password: "fixture-not-a-real-proxy",
  };
}

const fullRegionOutbounds = [
  ss("🇹🇼 TW-smoke"),
  ss("🇸🇬 SG-smoke"),
  ss("🇯🇵 JP-smoke"),
  ss("🇺🇸 US-smoke"),
  ss("🇭🇰 HK-smoke"),
  ss("🇰🇷 KR-smoke"),
  ss("🇬🇧 GB-smoke"),
  ss("剩余流量：100GB"),
  ss("官网地址：example.invalid"),
];

const unlabeledOutbounds = [ss("unlabeled-01")];

// 1. Default documented CLI path WITHOUT QXR_API_SECRET
const defaultNoApiPath = join(outDir, "default-no-api.json");
execFileSync(
  process.execPath,
  [join(repoRoot, "sing-box/build-config.mjs"), examplePath, defaultNoApiPath],
  {
    stdio: "inherit",
    env: { ...process.env, QXR_API_SECRET: "" },
  },
);
console.log("Fixture ready:", defaultNoApiPath);

// 2. Default documented CLI path WITH QXR_API_SECRET
const defaultWithApiPath = join(outDir, "default-with-api.json");
execFileSync(
  process.execPath,
  [join(repoRoot, "sing-box/build-config.mjs"), examplePath, defaultWithApiPath],
  {
    stdio: "inherit",
    env: { ...process.env, QXR_API_SECRET: "synthetic-ci-secret" },
  },
);
console.log("Fixture ready:", defaultWithApiPath);

// 3. Full 7-region + non-node metadata fixture
const fullRegionsPath = join(outDir, "full-regions.json");
writeFileSync(
  fullRegionsPath,
  JSON.stringify(buildConfig(fullRegionOutbounds, { secret: "synthetic-ci-secret" }), null, 2) + "\n",
);
console.log("Fixture ready:", fullRegionsPath);

// 4. Unlabeled single-node fixture (verifies missing AI regions compile as action: "reject")
const unlabeledPath = join(outDir, "unlabeled-fail-closed.json");
writeFileSync(
  unlabeledPath,
  JSON.stringify(buildConfig(unlabeledOutbounds), null, 2) + "\n",
);
console.log("Fixture ready:", unlabeledPath);

// 5. Optional loopback runtime fixture using pre-downloaded real .srs rule-sets
if (srsDir) {
  const runtimeCfg = buildConfig(fullRegionOutbounds, { secret: "synthetic-ci-secret" });
  runtimeCfg.route.rule_set = runtimeCfg.route.rule_set.map((rs) => {
    const localFile = join(srsDir, `${rs.tag}.srs`);
    if (!existsSync(localFile)) {
      throw new Error(`Missing pre-downloaded SRS file for runtime fixture: ${localFile}`);
    }
    return {
      type: "local",
      tag: rs.tag,
      format: rs.format,
      path: localFile,
    };
  });
  runtimeCfg.experimental.cache_file.path = join(outDir, "qxr-cache.db");
  const runtimePath = join(outDir, "runtime.json");
  writeFileSync(runtimePath, JSON.stringify(runtimeCfg, null, 2) + "\n");
  console.log("Fixture ready:", runtimePath);
}
