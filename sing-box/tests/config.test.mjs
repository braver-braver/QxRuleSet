import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildConfig } from "../build-config.mjs";
import { readMacos } from "../../scripts/qx-macos-portable.mjs";

const fixture = JSON.parse(readFileSync(new URL("./outbounds.example.json", import.meta.url)));
const find = (config, tag) => config.outbounds.find((o) => o.tag === tag);
const suffix = (name, root) => name === root || name.endsWith("." + root);
const matches = (rule, host) => rule.domain?.includes(host) ||
  rule.domain_suffix?.some((root) => suffix(host, root)) ||
  rule.domain_regex?.some((pattern) => new RegExp(pattern).test(host));
const dns = (cfg, host) => (cfg.dns.rules.find((r) => matches(r, host))?.server || cfg.dns.final).slice(4);
const route = (cfg, host) => cfg.route.rules.find((r) => matches(r, host)) || { outbound: cfg.route.final };

test("no-TUN profile and independent Antigravity selector", () => {
  const conf = buildConfig(fixture);
  assert.deepEqual(conf.inbounds.map((i) => [i.type, i.listen]), [["mixed", "127.0.0.1"]]);
  assert.deepEqual(find(conf, "qxr-antigravity").outbounds, ["qxr-tw", "qxr-sg", "qxr-jp", "qxr-us"]);
  assert.equal(find(conf, "qxr-antigravity").default, "qxr-tw");
  assert.equal(find(conf, "qxr-google").default, "qxr-tw");
  assert.equal(conf.experimental.clash_api, undefined, "no API without explicit credentials");
  assert.equal(buildConfig(fixture, { secret: "test-secret" }).experimental.clash_api.external_controller, "127.0.0.1:9098");
});

test("scoped rules beat their broad provider categories", () => {
  const conf = buildConfig(fixture);
  for (const [host, expected] of Object.entries({
    "daily-cloudcode-pa.googleapis.com": "antigravity",
    "antigravity.google": "antigravity",
    "oauth2.googleapis.com": "google",
    "www.googleapis.com": "google",
    "gemini.google.com": "gemini",
    "x.ai": "grok",
    "cursor.com": "us",
    "opencode.ai": "sg",
    "formulae.brew.sh": "homebrew",
    "ghcr.io": "github",
    "demo.github.io": "github",
    "builds.dotnet.microsoft.com": "microsoft",
    "store.steampowered.com": "global",
    "cm.steampowered.com": "direct",
    "download.steamcontent.com": "direct",
    "foo.bilivideo.com": "bilibili-video",
    "google.cn": "direct",
    "foo.google.cn": "direct",
  })) assert.equal(route(conf, host).outbound, "qxr-" + expected, host);
  const steamCdnRule = conf.route.rules.find((r) => r.domain_suffix?.includes("steamcontent.com"));
  assert.equal(steamCdnRule?.outbound, "qxr-direct",
    "Steam download CDN must route directly via steam-cn.list, not global proxy");
});

test("all exact and wildcard DNS bindings from the macOS source stay effective", () => {
  const conf = buildConfig(fixture);
  for (const [pattern, url] of readMacos().dns) {
    const example = pattern.startsWith("*.") ? "qx-test." + pattern.slice(2) : pattern;
    assert.equal(dns(conf, example), new URL(url).hostname, pattern);
  }
  assert.equal(dns(conf, "unknown.example"), "dns.google");
});

test("a missing AI region never selects direct or an opaque proxy", () => {
  const conf = buildConfig([{ ...fixture[0], tag: "unlabeled-01" }]);
  assert.equal(route(conf, "antigravity.google").action, "reject");
  assert.equal(route(conf, "chatgpt.com").action, "reject");
  assert.equal(find(conf, "qxr-google").default, "qxr-global");
  const sg = buildConfig([fixture[1]]);
  assert.equal(find(sg, "qxr-antigravity").default, "qxr-sg");
  assert.throws(() => buildConfig([]), /non-empty/);
  assert.throws(() => buildConfig([{ ...fixture[0], tag: "qxr-tw" }]), /must not start/);
});
