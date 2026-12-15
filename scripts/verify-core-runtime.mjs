#!/usr/bin/env node
// Runtime usability verifier for booted Mihomo and sing-box instances in CI.
// Checks mixed-proxy TCP listener, Clash API readiness, live proxy groups/defaults,
// metadata node exclusion, and compiled routing table without touching external networks.
import assert from "node:assert/strict";
import net from "node:net";

const [core, apiBase, secret, mixedPortStr] = process.argv.slice(2);
if (!core || !apiBase || !secret || !mixedPortStr) {
  console.error("Usage: node scripts/verify-core-runtime.mjs <mihomo|sing-box> <api-base-url> <secret> <mixed-port>");
  process.exit(2);
}

const mixedPort = Number(mixedPortStr);
assert.ok(Number.isInteger(mixedPort) && mixedPort > 0, `invalid mixed port: ${mixedPortStr}`);

const headers = { Authorization: `Bearer ${secret}` };

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForApi(timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${apiBase}/version`, { headers });
      if (res.ok) return await res.json();
      lastError = new Error(`HTTP ${res.status}`);
    } catch (err) {
      lastError = err;
    }
    await sleep(400);
  }
  throw new Error(`Timed out waiting for ${core} API at ${apiBase}/version: ${lastError?.message}`);
}

function checkTcpPort(host, port, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host, port });
    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error(`TCP connect timeout to ${host}:${port}`));
    }, timeoutMs);
    socket.once("connect", () => {
      clearTimeout(timer);
      socket.end();
      resolve();
    });
    socket.once("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

async function fetchJson(path) {
  const res = await fetch(`${apiBase}${path}`, { headers });
  assert.equal(res.status, 200, `${path} returned HTTP ${res.status}`);
  return await res.json();
}

async function verifyMihomo() {
  const version = await waitForApi();
  console.log("Mihomo API ready:", JSON.stringify(version));
  await checkTcpPort("127.0.0.1", mixedPort);
  console.log(`Mihomo mixed-port 127.0.0.1:${mixedPort} accepting TCP connections`);

  const { proxies } = await fetchJson("/proxies");
  const requiredGroups = [
    "🚀 默认代理",
    "⚡ 自动选择",
    "Antigravity",
    "🤖 OpenAI",
    "🧠 Claude",
    "✨ Gemini",
    "Grok",
    "🔎 Google",
    "Homebrew",
    "🐙 GitHub",
    "BiliBili 视频",
    "🌐 全部节点",
  ];
  for (const name of requiredGroups) {
    assert.ok(proxies[name], `missing live Mihomo group: ${name}`);
    assert.ok(Array.isArray(proxies[name].all) && proxies[name].all.length > 0, `empty Mihomo group: ${name}`);
  }
  assert.equal(proxies["Antigravity"].now, "🇹🇼 台湾", "Antigravity default should be TW");
  assert.equal(proxies["🔎 Google"].now, "🇹🇼 台湾", "Google default should be TW");
  assert.ok(!proxies["🌐 全部节点"].all.some((n) => n.includes("剩余流量")), "metadata node leaked into 🌐 全部节点");
  assert.ok(!proxies["🌐 全部节点"].all.some((n) => n.includes("官网地址")), "metadata node leaked into 🌐 全部节点");

  const { rules } = await fetchJson("/rules");
  assert.ok(Array.isArray(rules) && rules.length > 100, `expected >100 compiled Mihomo rules, got ${rules?.length}`);
  assert.ok(
    rules.some((r) => r.payload === "daily-cloudcode-pa.googleapis.com" && r.proxy === "Antigravity"),
    "missing Antigravity rule in live Mihomo engine",
  );
  assert.ok(
    rules.some((r) => r.payload === "cursor.com" && r.proxy === "🇺🇸 美国"),
    "missing Cursor US rule in live Mihomo engine",
  );
  assert.ok(
    rules.some((r) => r.type === "Match" && r.proxy === "🚀 默认代理"),
    "missing final MATCH rule in live Mihomo engine",
  );
  console.log(`Mihomo live runtime check passed (${Object.keys(proxies).length} proxies/groups, ${rules.length} rules).`);
}

async function verifySingBox() {
  const version = await waitForApi();
  console.log("sing-box API ready:", JSON.stringify(version));
  await checkTcpPort("127.0.0.1", mixedPort);
  console.log(`sing-box mixed inbound 127.0.0.1:${mixedPort} accepting TCP connections`);

  const { proxies } = await fetchJson("/proxies");
  const requiredOutbounds = [
    "qxr-global",
    "qxr-direct",
    "qxr-auto",
    "qxr-antigravity",
    "qxr-google",
    "qxr-openai",
    "qxr-claude",
    "qxr-gemini",
    "qxr-grok",
    "qxr-homebrew",
    "qxr-tw",
    "qxr-sg",
    "qxr-jp",
    "qxr-us",
    "qxr-hk",
    "qxr-kr",
    "qxr-gb",
  ];
  for (const tag of requiredOutbounds) {
    assert.ok(proxies[tag], `missing live sing-box outbound/group: ${tag}`);
  }
  assert.equal(proxies["qxr-antigravity"].now, "qxr-tw", "qxr-antigravity default should be qxr-tw");
  assert.equal(proxies["qxr-google"].now, "qxr-tw", "qxr-google default should be qxr-tw");
  assert.ok(
    !proxies["qxr-auto"].all.some((n) => n.includes("剩余流量") || n.includes("官网地址")),
    "metadata node leaked into qxr-auto",
  );
  console.log(`sing-box live runtime check passed (${Object.keys(proxies).length} outbounds/groups).`);
}

if (core === "mihomo") {
  await verifyMihomo();
} else if (core === "sing-box") {
  await verifySingBox();
} else {
  throw new Error(`Unsupported core: ${core}`);
}
