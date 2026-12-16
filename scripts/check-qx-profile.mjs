#!/usr/bin/env node
// Zero-dependency Quantumult X profile auditor.
// Checks DNS rule ordering, geo_location_checker syntax, MITM completeness,
// header hygiene, and filter policy references WITHOUT printing any secret values.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const BUILTIN_POLICIES = new Set([
  "direct",
  "proxy",
  "reject",
  "reject-tinygif",
  "reject-200",
  "reject-img",
  "reject-dict",
  "reject-array",
]);

function isCommentOrBlank(trimmed) {
  return !trimmed || trimmed.startsWith("#") || trimmed.startsWith(";");
}

function parseSections(text) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const preHeader = [];
  const sections = new Map();
  let current = null;

  for (let i = 0; i < lines.length; i += 1) {
    const lineNo = i + 1;
    const raw = lines[i];
    const trimmed = raw.trim();
    const headerMatch = trimmed.match(/^\[([a-zA-Z0-9_-]+)\]$/);
    if (headerMatch) {
      current = headerMatch[1].toLowerCase();
      if (!sections.has(current)) sections.set(current, []);
      continue;
    }
    if (current === null) {
      if (!isCommentOrBlank(trimmed)) {
        preHeader.push({ line: lineNo, text: trimmed });
      }
      continue;
    }
    if (!isCommentOrBlank(trimmed)) {
      sections.get(current).push({ line: lineNo, text: trimmed });
    }
  }
  return { preHeader, sections };
}

function dnsPatternMatchesNarrower(broader, candidate) {
  const b = broader.toLowerCase();
  const c = candidate.toLowerCase();
  if (b === c) return false;
  if (!b.startsWith("*.")) return false;
  const suffix = b.slice(1); // ".cn" or ".example.com"
  const cBare = c.startsWith("*.") ? c.slice(2) : c;
  return cBare.endsWith(suffix) && cBare.length > suffix.length;
}

function extractTag(fields, fallback) {
  const tagField = fields.find((f) => /^tag\s*=/i.test(f));
  if (!tagField) return fallback;
  return tagField.slice(tagField.indexOf("=") + 1).trim() || fallback;
}

export function auditProfile(text) {
  const errors = [];
  const warnings = [];
  const info = [];

  const { preHeader, sections } = parseSections(text);

  // 1. Stray non-comment text before the first [section]
  for (const item of preHeader) {
    errors.push({
      code: "STRAY_HEADER_LINE",
      severity: "error",
      line: item.line,
      message: `第 ${item.line} 行在首个 [section] 之前出现非注释文本，可能导致 Quantumult X 语法错误。`,
    });
  }

  // 2. [general] geo_location_checker URL scheme check
  for (const item of sections.get("general") || []) {
    const geoMatch = item.text.match(/^geo_location_checker\s*=\s*(.+)$/i);
    if (!geoMatch) continue;
    const firstUrl = geoMatch[1].split(",")[0].trim();
    if (/^https:\/\//i.test(firstUrl)) {
      errors.push({
        code: "GEO_CHECKER_HTTPS",
        severity: "error",
        line: item.line,
        message: `第 ${item.line} 行 geo_location_checker 首个查询 URL 使用了 https://；Quantumult X 要求首个 URL 使用 http://（例如 http://ipwho.is/），否则会报语法错误。`,
      });
    }
  }

  // 3. [dns] ordering checks (specific rules before *.cn and before global fallback)
  const dnsItems = sections.get("dns") || [];
  let firstGlobalLine = null;
  let wildcardCnLine = null;
  let warnedScopedDohPub = false;
  const seenWildcards = [];

  for (const item of dnsItems) {
    const dnsMatch = item.text.match(/^(doh-server|server)\s*=\s*(.+)$/i);
    if (!dnsMatch) continue;
    const directive = dnsMatch[1].toLowerCase();
    const rhs = dnsMatch[2].trim();

    const scoped = rhs.match(/^\/([^/]+)\/(.+)$/);
    if (!scoped) {
      if (directive === "doh-server") {
        if (firstGlobalLine === null) firstGlobalLine = item.line;
        const overseasDirect = rhs.match(
          /\b(?:dns\.google|dns\.quad9\.net|cloudflare-dns\.com|8\.8\.8\.8|8\.8\.4\.4|9\.9\.9\.9|1\.1\.1\.1)\b/i
        );
        if (overseasDirect) {
          warnings.push({
            code: "DNS_OVERSEAS_DIRECT_DOH",
            severity: "warning",
            line: item.line,
            message: `第 ${item.line} 行全局 doh-server 包含海外直连 DoH (${overseasDirect[0]})；Quantumult X 的 [dns] 直接走本地物理网卡、不走代理，大陆网络下会持续超时并导致大量 DNS 异常，建议改用加密国内 IP-DoH（如 https://223.5.5.5/dns-query, https://1.12.12.12/dns-query）。`,
          });
        }
      }
      continue;
    }

    const pattern = scoped[1].trim().toLowerCase();
    const targetUrl = scoped[2].trim();
    if (
      directive === "doh-server" &&
      !warnedScopedDohPub &&
      /^https:\/\/(?:doh\.pub|1\.12\.12\.12|120\.53\.53\.53)\//i.test(targetUrl)
    ) {
      warnedScopedDohPub = true;
      warnings.push({
        code: "DNS_SCOPED_SINGLE_DOHPUB",
        severity: "warning",
        line: item.line,
        message: `第 ${item.line} 行定向 DNS 规则 (/${pattern}/) 单点绑定了 DNSPod DoH (${targetUrl})；Quantumult X 定向规则无备用上游，实测 DNSPod 在突发查询下易返回 HTTP 429 导致解析直接失败，建议移除单点绑定并统一走全局双厂商并发 IP-DoH。`,
      });
    }
    if (firstGlobalLine !== null) {
      warnings.push({
        code: "DNS_GLOBAL_BEFORE_SCOPED",
        severity: "warning",
        line: item.line,
        message: `第 ${item.line} 行定向 DNS 规则 (/${pattern}/) 位于第 ${firstGlobalLine} 行全局默认 DoH 之后；建议将机场专有 DNS 与具体域名规则置于最前、全局默认 DoH 置于末尾。`,
      });
      // Only warn once for global-before-scoped to avoid noisy output
      firstGlobalLine = -1;
    }

    if (pattern === "*.cn") {
      if (wildcardCnLine === null) wildcardCnLine = item.line;
      seenWildcards.push({ pattern, line: item.line });
      continue;
    }

    if (wildcardCnLine !== null && dnsPatternMatchesNarrower("*.cn", pattern)) {
      errors.push({
        code: "DNS_CN_SHADOWED",
        severity: "error",
        line: item.line,
        message: `第 ${item.line} 行具体 .cn DNS 规则 (/${pattern}/) 位于第 ${wildcardCnLine} 行 /*.cn/ 之后，会被 /*.cn/ 截胡（机场节点专有 .cn DNS 若放于此会导致节点 IP 无法解析）。`,
      });
    } else {
      const broader = seenWildcards.find(
        (w) => w.pattern !== "*.cn" && dnsPatternMatchesNarrower(w.pattern, pattern)
      );
      if (broader) {
        warnings.push({
          code: "DNS_SPECIFIC_SHADOWED",
          severity: "warning",
          line: item.line,
          message: `第 ${item.line} 行更具体的 DNS 规则 (/${pattern}/) 位于第 ${broader.line} 行 /${broader.pattern}/ 之后，可能被宽泛规则优先匹配。`,
        });
      }
    }

    if (pattern.startsWith("*.")) {
      seenWildcards.push({ pattern, line: item.line });
    }
  }

  // 4. [mitm] completeness & active HTTPS rewrite check (never echo secret values!)
  const activeRemoteRewrites = [];
  for (const item of sections.get("rewrite_remote") || []) {
    const parts = item.text.split(",").map((p) => p.trim());
    const disabled = parts.some((p) => /^enabled\s*=\s*false$/i.test(p));
    if (!disabled) {
      activeRemoteRewrites.push({
        line: item.line,
        tag: extractTag(parts.slice(1), `rewrite_remote#${activeRemoteRewrites.length + 1}`),
      });
    }
  }
  const activeLocalRewrites = (sections.get("rewrite_local") || []).length;
  const totalActiveRewrites = activeRemoteRewrites.length + activeLocalRewrites;

  const hasMitmSection = sections.has("mitm");
  const mitmItems = sections.get("mitm") || [];
  const mitmKeys = new Set();
  for (const item of mitmItems) {
    const kv = item.text.match(/^([a-zA-Z0-9_-]+)\s*=\s*(.*)$/);
    if (kv && kv[2].trim().length > 0) {
      mitmKeys.add(kv[1].toLowerCase());
    }
  }

  const requiredMitmKeys = ["passphrase", "p12", "hostname"];
  const missingMitmKeys = requiredMitmKeys.filter((k) => !mitmKeys.has(k));

  if (!hasMitmSection || mitmKeys.size === 0) {
    if (totalActiveRewrites > 0) {
      const tagSummary = activeRemoteRewrites.length
        ? `（已启用远程重写：${activeRemoteRewrites.map((r) => r.tag).join("、")}）`
        : "";
      warnings.push({
        code: "MITM_MISSING_WITH_ACTIVE_REWRITE",
        severity: "high-warning",
        line: null,
        message: `[mitm] 信息缺失（未配置 passphrase / p12 / hostname），但当前启用了 ${totalActiveRewrites} 条重写规则${tagSummary}；HTTPS 重写将无法生效。请在 Quantumult X 中补齐并信任 MITM 证书，或关闭对应 HTTPS 重写。`,
      });
    } else {
      warnings.push({
        code: "MITM_EMPTY",
        severity: "warning",
        line: null,
        message: `[mitm] 未配置有效条目（缺少 passphrase / p12 / hostname）。纯分流不受影响，但所有需要 HTTPS 解密的重写/脚本均无法工作。`,
      });
    }
  } else if (missingMitmKeys.length > 0) {
    const isHigh = totalActiveRewrites > 0;
    warnings.push({
      code: "MITM_INCOMPLETE",
      severity: isHigh ? "high-warning" : "warning",
      line: null,
      message: `[mitm] 配置不完整，缺少关键项：${missingMitmKeys.join(", ")}。${isHigh ? `当前存在 ${totalActiveRewrites} 条已启用的重写规则，HTTPS 解密可能失效。` : "如需 HTTPS MITM，请补齐缺失项。"}`,
    });
  } else {
    info.push({
      code: "MITM_CONFIGURED",
      severity: "info",
      line: null,
      message: `[mitm] 已检测到 passphrase、p12 与 hostname 配置（出于隐私安全，不输出具体内容）。`,
    });
  }

  // 5. [policy] reference integrity for [filter_local] and [filter_remote]
  const declaredPolicies = new Set(BUILTIN_POLICIES);
  for (const item of sections.get("policy") || []) {
    const m = item.text.match(/^[a-zA-Z0-9_-]+\s*=\s*([^,]+)/);
    if (m) declaredPolicies.add(m[1].trim());
  }

  for (const item of sections.get("filter_local") || []) {
    const parts = item.text.split(",").map((p) => p.trim());
    if (parts.length < 2) continue;
    const ruleType = parts[0].toLowerCase();
    // Quantumult X grammar:
    //   final, <policy>[, options...]
    //   <type>, <pattern>, <policy>[, no-resolve][, via-interface=...]
    const policy = ruleType === "final" ? parts[1] : parts[2];
    if (!policy) continue;
    if (!declaredPolicies.has(policy) && !declaredPolicies.has(policy.toLowerCase())) {
      errors.push({
        code: "UNKNOWN_POLICY",
        severity: "error",
        line: item.line,
        message: `第 ${item.line} 行 [filter_local] 引用了未定义的策略组 "${policy}"。`,
      });
    }
  }

  for (const item of sections.get("filter_remote") || []) {
    const parts = item.text.split(",").map((p) => p.trim());
    if (parts.some((p) => /^enabled\s*=\s*false$/i.test(p))) continue;
    const fp = parts.find((p) => /^force-policy\s*=/i.test(p));
    if (!fp) continue;
    const policy = fp.slice(fp.indexOf("=") + 1).trim();
    if (!declaredPolicies.has(policy) && !declaredPolicies.has(policy.toLowerCase())) {
      errors.push({
        code: "UNKNOWN_POLICY",
        severity: "error",
        line: item.line,
        message: `第 ${item.line} 行 [filter_remote] 的 force-policy 引用了未定义的策略组 "${policy}"。`,
      });
    }
  }

  return { errors, warnings, info };
}

function formatResult(filePath, result) {
  const lines = [`=== Quantumult X Profile Check: ${filePath} ===`];
  for (const e of result.errors) {
    lines.push(`[ERROR] [${e.code}] ${e.message}`);
  }
  for (const w of result.warnings) {
    const tag = w.severity === "high-warning" ? "[WARN][HIGH]" : "[WARN]";
    lines.push(`${tag} [${w.code}] ${w.message}`);
  }
  for (const i of result.info) {
    lines.push(`[INFO] [${i.code}] ${i.message}`);
  }
  lines.push(
    `Summary: ${result.errors.length} error(s), ${result.warnings.length} warning(s)`
  );
  return lines.join("\n");
}

function main() {
  const args = process.argv.slice(2);
  const strict = args.includes("--strict");
  const files = args.filter((a) => !a.startsWith("--"));
  if (files.length === 0) {
    console.error("Usage: node scripts/check-qx-profile.mjs [--strict] <profile.conf> [...]");
    process.exit(2);
  }

  let hasErrors = false;
  let hasWarnings = false;
  for (const file of files) {
    const abs = resolve(file);
    const content = readFileSync(abs, "utf8");
    const result = auditProfile(content);
    console.log(formatResult(file, result));
    if (result.errors.length > 0) hasErrors = true;
    if (result.warnings.length > 0) hasWarnings = true;
  }

  if (hasErrors || (strict && hasWarnings)) {
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main();
}
