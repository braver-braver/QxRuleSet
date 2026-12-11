// Run after changing qx-macos.conf or a ruleset it imports.
import { readFileSync, writeFileSync } from "node:fs";
import { readMacos, policyId } from "./qx-macos-portable.mjs";

const path = new URL("../mihomo/clash-party-override.js", import.meta.url);
const start = "// BEGIN generated QX macOS rules";
const end = "// END generated QX macOS rules";
const data = readMacos();
data.routes = data.routes.map(([kind, value, policy]) => [kind, value, policyId(policy)]);
const field = (key, rows) => `${JSON.stringify(key)}:[\n${rows.map((row) => "  " + JSON.stringify(row)).join(",\n")}\n]`;
const payload = [
  `"version":${JSON.stringify(data.version)}`,
  `"antigravity":${JSON.stringify(data.antigravity)}`,
  field("routes", data.routes),
  field("dns", data.dns),
  `"defaultDns":${JSON.stringify(data.defaultDns)}`,
].join(",\n");
const script = readFileSync(path, "utf8");
const first = script.indexOf(start);
const last = script.indexOf(end);
if (first < 0 || last <= first) throw Error("Missing generated block markers");
const rendered = script.slice(0, first) + `${start}\nconst MACOS = {\n${payload}\n};\n${end}` + script.slice(last + end.length);
if (process.argv.includes("--check")) {
  if (rendered !== script) throw Error("Stale Mihomo rules: run node scripts/sync-qx-macos-cores.mjs");
} else {
  writeFileSync(path, rendered);
}
