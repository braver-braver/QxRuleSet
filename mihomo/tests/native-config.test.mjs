import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { tmpdir } from "node:os";
import { join } from "node:path";

test("native FlClash profile is loopback only, keeps nodes and never overwrites an existing file", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "qxr-native-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const input = join(dir, "input.json");
  const output = join(dir, "output.yaml");
  const base = { proxies: [{ name: "TW-1", type: "ss" }], "allow-lan": true,
    tun: { enable: true }, "external-controller": "0.0.0.0:9090",
    listeners: [{ type: "mixed", listen: "0.0.0.0", port: 9876 }] };
  writeFileSync(input, "\uFEFF" + JSON.stringify(base));
  const args = [new URL("../build-config.mjs", import.meta.url), input, output];
  const result = spawnSync(process.execPath, [fileURLToPath(args[0]), ...args.slice(1)], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  const config = JSON.parse(readFileSync(output, "utf8"));
  assert.equal(config["mixed-port"], 7890);
  assert.equal(config["allow-lan"], false);
  assert.equal(config.tun.enable, false);
  assert.equal(config.listeners, undefined);
  assert.equal(config["external-controller"], undefined);
  assert.deepEqual(config.proxies, base.proxies);
  const again = spawnSync(process.execPath, [fileURLToPath(args[0]), ...args.slice(1)], { encoding: "utf8" });
  assert.notEqual(again.status, 0);
  assert.match(again.stderr, /EEXIST/);
});
