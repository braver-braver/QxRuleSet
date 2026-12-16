// Tests for scripts/check-qx-profile.mjs and structural hygiene of both QX templates.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { auditProfile } from "../../scripts/check-qx-profile.mjs";

test("public qx-macos.conf and qx-ios.conf templates pass with zero errors and only MITM_EMPTY warning", () => {
  for (const rel of ["../qx-macos.conf", "../qx-ios.conf"]) {
    const content = readFileSync(new URL(rel, import.meta.url), "utf8");
    const result = auditProfile(content);
    assert.deepEqual(result.errors, [], `${rel} unexpected errors: ${JSON.stringify(result.errors)}`);
    assert.deepEqual(
      result.warnings.map((w) => w.code),
      ["MITM_EMPTY"],
      `${rel} expected only MITM_EMPTY warning`
    );
  }
});

test("flags https:// in geo_location_checker first URL", () => {
  const sample = `
[general]
geo_location_checker=https://ipwho.is/, https://example.com/geo.js
[dns]
doh-server = https://dns.google/dns-query
[mitm]
passphrase = secret-pass
p12 = secret-p12
hostname = example.com
`;
  const result = auditProfile(sample);
  assert.ok(result.errors.some((e) => e.code === "GEO_CHECKER_HTTPS"));
});

test("flags specific .cn DNS rules (such as airport *.huaweidns.cn) placed after /*.cn/", () => {
  const sample = `
[general]
geo_location_checker=http://ipwho.is/, https://example.com/geo.js
[dns]
doh-server = /*.cn/https://dns.alidns.com/dns-query
doh-server = /*.huaweidns.cn/https://sh.14dns.com:44443/dns-query
doh-server = https://dns.google/dns-query
[mitm]
passphrase = secret-pass
p12 = secret-p12
hostname = example.com
`;
  const result = auditProfile(sample);
  assert.ok(result.errors.some((e) => e.code === "DNS_CN_SHADOWED"));
});

test("allows airport-specific .cn DNS before /*.cn/ and domestic IP-DoH last", () => {
  const sample = `
[general]
geo_location_checker=http://ipwho.is/, https://example.com/geo.js
[dns]
doh-server = /*.huaweidns.cn/https://sh.14dns.com:44443/dns-query
doh-server = /icloud.com.cn/https://dns.alidns.com/dns-query
doh-server = /*.cn/https://dns.alidns.com/dns-query
doh-server = https://223.5.5.5/dns-query, https://1.12.12.12/dns-query
[mitm]
passphrase = secret-pass
p12 = secret-p12
hostname = example.com
`;
  const result = auditProfile(sample);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
});

test("warns when global doh-server uses overseas direct DoH unreachable on mainland China NICs", () => {
  const sample = `
[dns]
doh-server = /*.cn/https://dns.alidns.com/dns-query
doh-server = https://dns.google/dns-query, https://dns.quad9.net/dns-query
[mitm]
passphrase = p
p12 = b
hostname = h
`;
  const result = auditProfile(sample);
  assert.ok(result.warnings.some((w) => w.code === "DNS_OVERSEAS_DIRECT_DOH"));
});

test("warns when a scoped doh-server single-binds DNSPod (doh.pub) without concurrent fallback", () => {
  const sample = `
[dns]
doh-server = /jd.com/https://doh.pub/dns-query
doh-server = /meituan.com/https://doh.pub/dns-query
doh-server = https://223.5.5.5/dns-query, https://1.12.12.12/dns-query
[mitm]
passphrase = p
p12 = b
hostname = h
`;
  const result = auditProfile(sample);
  const dohPubWarnings = result.warnings.filter((w) => w.code === "DNS_SCOPED_SINGLE_DOHPUB");
  assert.equal(dohPubWarnings.length, 1, "should warn once for single-point scoped doh.pub");
});

test("warns when global DoH appears before scoped DNS rules", () => {
  const sample = `
[dns]
doh-server = https://dns.google/dns-query
doh-server = /*.cn/https://dns.alidns.com/dns-query
[mitm]
passphrase = secret-pass
p12 = secret-p12
hostname = example.com
`;
  const result = auditProfile(sample);
  assert.ok(result.warnings.some((w) => w.code === "DNS_GLOBAL_BEFORE_SCOPED"));
});

test("escalates missing [mitm] to high-warning when HTTPS rewrite_remote is enabled", () => {
  const sample = `
[rewrite_remote]
https://example.com/adblock.conf, tag=Adblock4limbo Rewrite, enabled=true
[mitm]
`;
  const result = auditProfile(sample);
  const warn = result.warnings.find((w) => w.code === "MITM_MISSING_WITH_ACTIVE_REWRITE");
  assert.ok(warn, "expected MITM_MISSING_WITH_ACTIVE_REWRITE warning");
  assert.equal(warn.severity, "high-warning");
  assert.match(warn.message, /Adblock4limbo Rewrite/);
});

test("reports incomplete [mitm] keys without leaking secret values", () => {
  const secretPass = "SUPER_SECRET_PASSPHRASE_999";
  const secretP12 = "BASE64_PRIVATE_KEY_BLOB_XYZ";
  const sample = `
[mitm]
passphrase = ${secretPass}
p12 = ${secretP12}
`;
  const result = auditProfile(sample);
  const warn = result.warnings.find((w) => w.code === "MITM_INCOMPLETE");
  assert.ok(warn, "expected MITM_INCOMPLETE warning");
  assert.match(warn.message, /hostname/);
  const serialized = JSON.stringify(result);
  assert.ok(!serialized.includes(secretPass), "passphrase must never appear in audit output");
  assert.ok(!serialized.includes(secretP12), "p12 must never appear in audit output");
});

test("flags stray pre-section text and unknown policy references", () => {
  const sample = `
stray garbage line
[policy]
static=ValidPolicy, direct, proxy
[filter_local]
host-suffix, example.com, MissingPolicy
final, direct
[mitm]
passphrase = p
p12 = b
hostname = h
`;
  const result = auditProfile(sample);
  assert.ok(result.errors.some((e) => e.code === "STRAY_HEADER_LINE"));
  assert.ok(result.errors.some((e) => e.code === "UNKNOWN_POLICY"));
});

test("accepts four-field IP rules with trailing options such as no-resolve and via-interface", () => {
  const sample = `
[policy]
static=ValidPolicy, direct, proxy
[filter_local]
IP-CIDR, 101.32.104.4/32, direct, no-resolve
ip6-cidr, fe80::/10, ValidPolicy, no-resolve, via-interface=en0
final, direct
[mitm]
passphrase = p
p12 = b
hostname = h
`;
  const result = auditProfile(sample);
  assert.deepEqual(result.errors, []);
});
