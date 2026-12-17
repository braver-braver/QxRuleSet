#!/usr/bin/env node
// Apply Mini Color img-url icons to Quantumult X profiles without touching routing or secrets.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..");
export const MAP = JSON.parse(readFileSync(join(ROOT, "map.json"), "utf8"));
export const BASE_URL = "https://raw.githubusercontent.com/braver-braver/QxRuleSet/main/quantumultX/icons/mini-color/png";

const POLICY_KINDS = new Set(["static", "available", "url-latency-benchmark", "round-robin", "dest-hash"]);
const IMG_OPT = /,\s*img-url\s*=\s*[^,\r\n]*/g;
const TAG_RE = /,\s*tag\s*=\s*([^,\r\n]+)/;

export function applyMiniColor(source, baseUrl = BASE_URL) {
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  const lines = source.split(/\r?\n/);
  let section = "";
  let replaced = 0;

  const out = lines.map((line) => {
    const trimmed = line.trim();
    if (/^\[[^\]]+\]$/.test(trimmed)) {
      section = trimmed.slice(1, -1).trim();
      return line;
    }
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith(";")) return line;

    let iconId = null;
    if (section === "policy" && trimmed.includes("=")) {
      const idx = trimmed.indexOf("=");
      const kind = trimmed.slice(0, idx).trim();
      if (POLICY_KINDS.has(kind)) {
        const name = trimmed.slice(idx + 1).split(",")[0].trim();
        iconId = MAP.policy[name] || null;
      }
    } else if (section === "filter_remote" && /^https?:\/\//.test(trimmed)) {
      const m = TAG_RE.exec(trimmed);
      if (m) iconId = MAP.filter_remote[m[1].trim()] || null;
    } else if (section === "task_local") {
      const m = TAG_RE.exec(trimmed);
      if (m) iconId = MAP.task_local[m[1].trim()] || null;
    }

    if (!iconId) return line;
    const url = `${baseUrl}/${iconId}.png`;
    replaced += 1;
    if (IMG_OPT.test(line)) {
      IMG_OPT.lastIndex = 0;
      return line.replace(IMG_OPT, `, img-url=${url}`);
    }
    return `${line.trimEnd()}, img-url=${url}`;
  });

  return { content: out.join(eol), replaced };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = process.argv.slice(2);
  if (!files.length) {
    console.error("Usage: node apply.mjs <profile1.conf> [profile2.conf ...]");
    process.exit(1);
  }
  for (const file of files) {
    const raw = readFileSync(file, "utf8");
    const { content, replaced } = applyMiniColor(raw);
    writeFileSync(file, content, "utf8");
    console.log(`${file}: applied ${replaced} Mini Color icons`);
  }
}
